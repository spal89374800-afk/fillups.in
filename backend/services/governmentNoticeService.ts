import { createHash, randomUUID } from 'node:crypto';
import {
  GovernmentNoticeModel,
  GovernmentNoticeSourceModel
} from '../models/index.ts';
import { isMongoConnected, onMongoReady } from '../config/db.ts';

export const GOVERNMENT_NOTICE_CATEGORIES = ['job', 'exam', 'admission', 'scholarship'] as const;
export type GovernmentNoticeCategory = typeof GOVERNMENT_NOTICE_CATEGORIES[number];

export interface GovernmentNoticePublic {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: GovernmentNoticeCategory;
  state: string;
  sourceName: string;
  sourceUrl: string;
  applyUrl: string;
  syllabusUrl?: string;
  publishedAt?: string;
  lastDate?: string;
  updatedAt?: string;
}

interface FeedItem {
  title: string;
  link: string;
  description: string;
  syllabusUrl?: string;
  publishedAt?: Date;
  lastDate?: Date;
}

const MAX_FEED_BYTES = 1_000_000;
const MAX_FEED_ITEMS = 100;
const SYNC_INTERVAL_MS = 6 * 60 * 60 * 1000;
const EXPIRY_INTERVAL_MS = 60 * 60 * 1000;
const ALLOWED_OFFICIAL_SUFFIXES = ['.gov.in', '.nic.in', '.gov', '.ac.in'];
let schedulerStarted = false;
let syncInFlight: Promise<{ sources: number; notices: number; errors: string[] }> | null = null;

export function isOfficialGovernmentUrl(raw: string): boolean {
  try {
    const url = new URL(raw);
    const host = url.hostname.toLowerCase();
    return url.protocol === 'https:' &&
      !url.username &&
      !url.password &&
      (!url.port || url.port === '443') &&
      ALLOWED_OFFICIAL_SUFFIXES.some(suffix => host.endsWith(suffix));
  } catch {
    return false;
  }
}

function cleanText(value: unknown, maxLength: number): string {
  return String(value ?? '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

function parseDate(value: unknown): Date | undefined {
  const text = cleanText(value, 80);
  if (!text) return undefined;
  const numeric = text.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  const isoDate = text.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (numeric || isoDate) {
    const year = Number(numeric ? numeric[3] : isoDate?.[1]);
    const month = Number(numeric ? numeric[2] : isoDate?.[2]);
    const day = Number(numeric ? numeric[1] : isoDate?.[3]);
    const result = new Date(Date.UTC(year, month - 1, day, 18, 29, 59, 999));
    if (result.getUTCFullYear() === year && result.getUTCMonth() === month - 1 && result.getUTCDate() === day) {
      return result;
    }
    return undefined;
  }
  const parsed = new Date(text);
  return Number.isNaN(parsed.getTime()) ? undefined : parsed;
}

function findLastDate(text: string): Date | undefined {
  const match = text.match(/(?:last\s+date(?:\s+to\s+apply)?|application\s+(?:closing|last)\s+date|closing\s+date|apply\s+before)\s*[:\-]?\s*((?:\d{1,2}[/-]){2}\d{4}|\d{4}-\d{2}-\d{2})/i);
  return match ? parseDate(match[1]) : undefined;
}

function xmlText(entry: string, tag: string): string {
  const match = entry.match(new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tag}>`, 'i'));
  if (!match) return '';
  return cleanText(match[1].replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1'), 5000);
}

function parseXmlFeed(xml: string): FeedItem[] {
  const entries = [...xml.matchAll(/<(item|entry)(?:\s[^>]*)?>([\s\S]*?)<\/\1>/gi)];
  return entries.slice(0, MAX_FEED_ITEMS).flatMap(([, tag, body]) => {
    const title = cleanText(xmlText(body, 'title'), 240);
    const linkTag = body.match(/<link\b([^>]*)\/?>/i)?.[1] || '';
    const link = (xmlText(body, 'link') || linkTag.match(/\bhref=["']([^"']+)["']/i)?.[1] || '').slice(0, 2000);
    const syllabusTag = [...body.matchAll(/<link\b([^>]*)\/?>/gi)]
      .map(([, attributes]) => attributes)
      .find(attributes => /(?:rel|title)=["'][^"']*syllabus[^"']*["']/i.test(attributes));
    const syllabusUrl = syllabusTag?.match(/\bhref=["']([^"']+)["']/i)?.[1]?.slice(0, 2000);
    const description = xmlText(body, 'description') || xmlText(body, 'summary') || xmlText(body, 'content');
    const dateText = xmlText(body, tag.toLowerCase() === 'entry' ? 'updated' : 'pubDate') || xmlText(body, 'published');
    const publishedAt = parseDate(dateText);
    const lastDate = findLastDate(description);
    return title && link
      ? [{ title, link, description: cleanText(description, 1000), syllabusUrl, publishedAt, lastDate }]
      : [];
  });
}

function parseJsonFeed(json: string): FeedItem[] {
  const data = JSON.parse(json) as { items?: unknown[] };
  if (!Array.isArray(data.items)) throw new Error('JSON feed must contain an items array.');
  return data.items.slice(0, MAX_FEED_ITEMS).flatMap(raw => {
    if (!raw || typeof raw !== 'object') return [];
    const item = raw as Record<string, unknown>;
    const title = cleanText(item.title, 240);
    const link = String(item.url || item.external_url || item.link || '').trim().slice(0, 2000);
    const rawSyllabusUrl = item.syllabus_url || item.syllabusUrl;
    const syllabusUrl = typeof rawSyllabusUrl === 'string' ? rawSyllabusUrl.trim() : undefined;
    const description = cleanText(item.content_text || item.summary || item.description || '', 1000);
    const publishedAt = parseDate(item.date_published || item.publishedAt || item.pubDate);
    const lastDate = parseDate(item.lastDate || item.last_date || item.deadline || item.application_end_date) ||
      findLastDate(description);
    return title && link ? [{ title, link, description, syllabusUrl, publishedAt, lastDate }] : [];
  });
}

export function parseGovernmentFeed(body: string, contentType = ''): FeedItem[] {
  return contentType.toLowerCase().includes('json') || body.trimStart().startsWith('{')
    ? parseJsonFeed(body)
    : parseXmlFeed(body);
}

async function readBoundedBody(response: Response): Promise<string> {
  const contentLength = Number(response.headers.get('content-length') || 0);
  if (contentLength > MAX_FEED_BYTES) throw new Error('Feed exceeds the 1 MB size limit.');
  if (!response.body) return '';
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > MAX_FEED_BYTES) {
      await reader.cancel();
      throw new Error('Feed exceeds the 1 MB size limit.');
    }
    chunks.push(value);
  }
  return new TextDecoder().decode(Buffer.concat(chunks));
}

async function fetchOfficialFeed(feedUrl: string): Promise<{ body: string; contentType: string }> {
  let url = feedUrl;
  for (let redirectCount = 0; redirectCount <= 3; redirectCount++) {
    if (!isOfficialGovernmentUrl(url)) throw new Error('Feed URL or redirect is not an allowed official HTTPS domain.');
    const response = await fetch(url, {
      headers: { accept: 'application/atom+xml, application/rss+xml, application/xml, text/xml, application/json' },
      redirect: 'manual',
      signal: AbortSignal.timeout(10_000)
    });
    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get('location');
      if (!location || redirectCount === 3) throw new Error('Official feed redirect limit exceeded.');
      url = new URL(location, url).toString();
      continue;
    }
    if (!response.ok) throw new Error(`Official feed responded with HTTP ${response.status}.`);
    const contentType = response.headers.get('content-type') || '';
    if (!/xml|rss|atom|json|text\/plain/i.test(contentType)) {
      throw new Error('Source did not return an RSS, Atom, or JSON feed.');
    }
    return { body: await readBoundedBody(response), contentType };
  }
  throw new Error('Official feed redirect limit exceeded.');
}

function makeSlug(title: string, sourceKey: string): string {
  const base = title.toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 90) || 'government-notice';
  return `${base}-${sourceKey.slice(0, 8)}`;
}

function publicNotice(notice: any): GovernmentNoticePublic {
  return {
    id: String(notice.id),
    slug: String(notice.slug),
    title: String(notice.title),
    description: String(notice.description || ''),
    category: notice.category,
    state: String(notice.state),
    sourceName: String(notice.sourceName),
    sourceUrl: String(notice.sourceUrl),
    applyUrl: String(notice.applyUrl),
    syllabusUrl: typeof notice.syllabusUrl === 'string' ? notice.syllabusUrl : undefined,
    publishedAt: notice.publishedAt ? new Date(notice.publishedAt).toISOString() : undefined,
    lastDate: notice.lastDate ? new Date(notice.lastDate).toISOString() : undefined,
    updatedAt: notice.updatedAt ? new Date(notice.updatedAt).toISOString() : undefined
  };
}

export async function listGovernmentNotices(options: {
  state?: string;
  category?: string;
  query?: string;
  limit?: number;
} = {}): Promise<{ notices: GovernmentNoticePublic[]; states: string[] }> {
  if (!isMongoConnected()) throw new Error('Government notices require a connected MongoDB database.');
  const now = new Date();
  const filter: Record<string, unknown> = {
    status: 'published',
    $or: [{ lastDate: { $exists: false } }, { lastDate: null }, { lastDate: { $gt: now } }]
  };
  if (options.state) filter.state = options.state;
  if (GOVERNMENT_NOTICE_CATEGORIES.includes(options.category as GovernmentNoticeCategory)) {
    filter.category = options.category;
  }
  if (options.query) {
    const escaped = options.query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').slice(0, 80);
    filter.title = { $regex: escaped, $options: 'i' };
  }
  const [results, stateRows] = await Promise.all([
    GovernmentNoticeModel.find(filter).sort({ publishedAt: -1, createdAt: -1 }).limit(Math.min(Math.max(options.limit || 50, 1), 1000)).lean(),
    GovernmentNoticeModel.distinct('state', {
      status: 'published',
      $or: [{ lastDate: { $exists: false } }, { lastDate: null }, { lastDate: { $gt: now } }]
    })
  ]);
  return {
    notices: results.map(publicNotice),
    states: stateRows.map(String).sort((a: string, b: string) => a.localeCompare(b))
  };
}

export async function getGovernmentNoticeBySlug(slug: string): Promise<{
  notice?: GovernmentNoticePublic;
  expired: boolean;
}> {
  if (!isMongoConnected()) throw new Error('Government notices require a connected MongoDB database.');
  const record = await GovernmentNoticeModel.findOne({ slug }).lean();
  if (!record) return { expired: false };
  const isExpired = record.status === 'expired' ||
    Boolean(record.lastDate && new Date(record.lastDate).getTime() <= Date.now());
  return isExpired ? { expired: true } : { notice: publicNotice(record), expired: false };
}

export async function expireGovernmentNotices(): Promise<number> {
  if (!isMongoConnected()) return 0;
  const result = await GovernmentNoticeModel.updateMany(
    { status: 'published', lastDate: { $lte: new Date() } },
    { $set: { status: 'expired' } }
  );
  return Number(result.modifiedCount || 0);
}

export async function syncGovernmentNoticeSources(): Promise<{
  sources: number;
  notices: number;
  errors: string[];
}> {
  if (!isMongoConnected()) throw new Error('Government notice sync requires a connected MongoDB database.');
  if (syncInFlight) return syncInFlight;
  syncInFlight = (async () => {
    const sources = await GovernmentNoticeSourceModel.find({ active: true }).sort({ createdAt: 1 }).lean();
    const errors: string[] = [];
    let imported = 0;
    for (const source of sources) {
      try {
        const { body, contentType } = await fetchOfficialFeed(String(source.feedUrl));
        const items = parseGovernmentFeed(body, contentType);
        for (const item of items) {
          let applyUrl: string;
          try {
            applyUrl = new URL(item.link, String(source.feedUrl)).toString();
          } catch {
            continue;
          }
          if (!isOfficialGovernmentUrl(applyUrl)) continue;
          let syllabusUrl: string | undefined;
          if (item.syllabusUrl) {
            try {
              const candidate = new URL(item.syllabusUrl, String(source.feedUrl)).toString();
              if (isOfficialGovernmentUrl(candidate)) syllabusUrl = candidate;
            } catch {
              syllabusUrl = undefined;
            }
          }
          const sourceKey = createHash('sha256')
            .update(`${source.feedUrl}\n${applyUrl}`)
            .digest('hex');
          const status = item.lastDate && item.lastDate.getTime() <= Date.now() ? 'expired' : 'published';
          await GovernmentNoticeModel.updateOne(
            { sourceKey },
            {
              $set: {
                slug: makeSlug(item.title, sourceKey),
                title: item.title,
                description: item.description,
                category: source.category,
                state: source.state,
                sourceName: source.name,
                sourceUrl: String(source.feedUrl),
                applyUrl,
                ...(syllabusUrl ? { syllabusUrl } : {}),
                publishedAt: item.publishedAt || new Date(),
                ...(item.lastDate ? { lastDate: item.lastDate } : {}),
                status
              },
              $setOnInsert: { id: randomUUID(), sourceKey }
            },
            { upsert: true }
          );
          imported++;
        }
        await GovernmentNoticeSourceModel.updateOne(
          { id: source.id },
          { $set: { lastSyncedAt: new Date(), lastSyncError: '', lastItemCount: items.length } }
        );
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        errors.push(`${source.name}: ${message}`);
        await GovernmentNoticeSourceModel.updateOne(
          { id: source.id },
          { $set: { lastSyncedAt: new Date(), lastSyncError: message } }
        );
        console.error(`[government-notices] Feed sync failed for ${source.name}:`, message);
      }
    }
    await expireGovernmentNotices();
    return { sources: sources.length, notices: imported, errors };
  })();
  try {
    return await syncInFlight;
  } finally {
    syncInFlight = null;
  }
}

export function startGovernmentNoticeScheduler(): void {
  if (schedulerStarted) return;
  schedulerStarted = true;
  const syncTimer = setInterval(() => {
    void syncGovernmentNoticeSources().catch(error => {
      console.error('[government-notices] Scheduled sync failed:', error);
    });
  }, SYNC_INTERVAL_MS);
  const expiryTimer = setInterval(() => {
    void expireGovernmentNotices().catch(error => {
      console.error('[government-notices] Expiry sweep failed:', error);
    });
  }, EXPIRY_INTERVAL_MS);
  syncTimer.unref();
  expiryTimer.unref();
  onMongoReady(async () => {
    await syncGovernmentNoticeSources();
  });
  void syncGovernmentNoticeSources().catch(error => {
    console.error('[government-notices] Initial sync skipped:', error instanceof Error ? error.message : error);
  });
}
