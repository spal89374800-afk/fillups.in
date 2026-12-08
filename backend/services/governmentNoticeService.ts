import { createHash, randomUUID } from 'node:crypto';
import {
  GovernmentNoticeModel,
  GovernmentNoticeSourceModel
} from '../models/index.ts';
import { isMongoConnected, onMongoReady } from '../config/db.ts';
import {
  extractPdfNoticeFacts,
  isOfficialNoticeUrl,
  NOTICE_FACTS_VERSION
} from '../../shared/noticeFacts.mjs';

export const GOVERNMENT_NOTICE_CATEGORIES = ['job', 'result', 'admit-card', 'exam', 'admission', 'scholarship'] as const;
export type GovernmentNoticeCategory = typeof GOVERNMENT_NOTICE_CATEGORIES[number];

export type GovernmentNoticeSourceFormat = 'feed' | 'nta-notice-board' | 'ssc-notice-board';

export interface BuiltInGovernmentNoticeSource {
  id: string;
  name: string;
  feedUrl: string;
  category: GovernmentNoticeCategory;
  state: string;
  format?: GovernmentNoticeSourceFormat;
  // Human-readable homepage. feedUrl is often a JSON API or notice board, so
  // the "Official website" button must never open that raw feed URL.
  websiteUrl?: string;
}

const NTA_NOTICE_BOARD_URL = 'https://nta.ac.in/NoticeBoardArchive';
const SSC_NOTICE_BOARD_URL = 'https://ssc.gov.in/api/general-website/portal/notice-boards';

export const BUILT_IN_GOVERNMENT_NOTICE_SOURCES: readonly BuiltInGovernmentNoticeSource[] = [
  {
    id: 'nta-notice-board',
    name: 'National Testing Agency (NTA)',
    feedUrl: NTA_NOTICE_BOARD_URL,
    websiteUrl: 'https://nta.ac.in/',
    category: 'exam',
    state: 'All India',
    format: 'nta-notice-board'
  },
  {
    id: 'ssc-notice-board',
    name: 'Staff Selection Commission (SSC)',
    feedUrl: SSC_NOTICE_BOARD_URL,
    websiteUrl: 'https://ssc.gov.in/',
    category: 'exam',
    state: 'All India',
    format: 'ssc-notice-board'
  }
];

// "Samvida" is the commonly used name for contractual/outsourced government
// posts. It is a tag, not a seventh home card, so the home screen keeps its
// six cards while /jobs/samvida can list every contractual notice.
const SAMVIDA_PATTERN = /\b(samvida|sangvida|contractual|contract\s+basis|on\s+contract|outsourc(?:ed|ing)?|guest\s+(?:faculty|teacher)|part[\s-]?time|deputation|walk[\s-]?in|engagement)\b/i;

export function isSamvidaNotice(text: string): boolean {
  return SAMVIDA_PATTERN.test(String(text || ''));
}

// Turns any official feed URL into a safe human homepage:
// https://ssc.gov.in/api/general-website/... -> https://ssc.gov.in/
export function officialHomepageUrl(raw: string): string {
  try {
    const url = new URL(String(raw || ''));
    if (!isOfficialGovernmentUrl(url.toString())) return String(raw || '');
    return `${url.protocol}//${url.hostname}/`;
  } catch {
    return String(raw || '');
  }
}

export interface GovernmentNoticePublic {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: GovernmentNoticeCategory;
  state: string;
  sourceName: string;
  sourceUrl: string;
  websiteUrl: string;
  // Official notice/document link (usually the advertisement PDF).
  applyUrl: string;
  // Only set when the official source publishes a separate application link.
  applicationUrl?: string;
  syllabusUrl?: string;
  vacancyCount?: number;
  qualification?: string;
  ageLimit?: string;
  applicationFee?: string;
  applicationStartDate?: string;
  samvida: boolean;
  publishedAt?: string;
  lastDate?: string;
  updatedAt?: string;
}

interface FeedItem {
  title: string;
  link: string;
  description: string;
  applicationUrl?: string;
  syllabusUrl?: string;
  vacancyCount?: number;
  qualification?: string;
  ageLimit?: string;
  applicationFee?: string;
  applicationStartDate?: Date;
  publishedAt?: Date;
  lastDate?: Date;
}

// True when the official link is itself a PDF/document, so the UI can promise
// "Open Official PDF" instead of sending the user to a homepage.
export function isDirectPdfUrl(raw: string): boolean {
  try {
    const url = new URL(raw);
    return /\.pdf$/i.test(decodeURIComponent(url.pathname));
  } catch {
    return /\.pdf(?:[?#]|$)/i.test(String(raw || ''));
  }
}

const MAX_FEED_BYTES = 1_000_000;
const MAX_HTML_SOURCE_BYTES = 5_000_000;
const MAX_FEED_ITEMS = 100;
const SSC_NOTICE_PAGE_SIZE = 10;
const MAX_SSC_NOTICE_PAGES = MAX_FEED_ITEMS / SSC_NOTICE_PAGE_SIZE;
const SYNC_INTERVAL_MS = 6 * 60 * 60 * 1000;
const EXPIRY_INTERVAL_MS = 60 * 60 * 1000;
// PDF text extraction is intentionally slow and polite: a few documents per
// batch, a short time budget, and no re-download once a PDF has been read.
const PDF_FACTS_INTERVAL_MS = 20 * 60 * 1000;
const PDF_FACTS_BATCH_SIZE = 20;
const PDF_FACTS_CONCURRENCY = 3;
const PDF_FACTS_TIME_BUDGET_MS = 3 * 60 * 1000;
const ALLOWED_OFFICIAL_SUFFIXES = ['.gov.in', '.nic.in', '.gov', '.ac.in'];
let schedulerStarted = false;
let syncInFlight: Promise<{ sources: number; notices: number; errors: string[] }> | null = null;

// Groups an official notice into the right home-screen card from words the
// notice itself uses. Never changes facts — only the display category.
export function categorizeGovernmentNotice(
  text: string,
  fallback: GovernmentNoticeCategory = 'exam'
): GovernmentNoticeCategory {
  const value = String(text || '').toLowerCase();
  if (!value) return fallback;
  if (/\b(result|results|merit list|final answer key|answer key|score ?card|cut ?off|marks)\b/.test(value)) {
    return 'result';
  }
  if (/\b(admit card|admission certificate|hall ticket|exam city|city of examination|intimation slip|exam centre|exam center)\b/.test(value)) {
    return 'admit-card';
  }
  if (/\b(recruitment|recruitments|vacanc(?:y|ies)|bharti|posts?|online application|apply online|engagement|contractual|deputation|outsourc(?:ed|ing)?)\b/.test(value)) {
    return 'job';
  }
  if (/\b(scholarship|scholarships|fellowship)\b/.test(value)) {
    return 'scholarship';
  }
  if (/\b(admission|admissions|counseling|counselling|entrance)\b/.test(value)) {
    return 'admission';
  }
  return fallback;
}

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
    .replace(/&#(x[\da-f]+|\d+);/gi, (_, code: string) => {
      const point = code[0].toLowerCase() === 'x'
        ? Number.parseInt(code.slice(1), 16)
        : Number.parseInt(code, 10);
      return point > 0 && point <= 0x10ffff && !(point >= 0xd800 && point <= 0xdfff)
        ? String.fromCodePoint(point)
        : ' ';
    })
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

// Only reads a count that the official notice itself wrote (for example
// "39481 posts" or "Total vacancies: 120"). Never estimates or invents one.
export function findVacancyCount(text: string): number | undefined {
  const cleaned = cleanText(text, 4000);
  const patterns = [
    /(?:total\s+)?(?:posts?|vacanc(?:y|ies)|vacant\s+seats?)\s*[:\-]?\s*([\d][\d,]{0,8})/i,
    /([\d][\d,]{0,8})\s*(?:posts?|vacanc(?:y|ies)|vacant\s+seats?)/i
  ];
  for (const pattern of patterns) {
    const match = cleaned.match(pattern);
    if (!match) continue;
    const value = Number(match[1].replace(/,/g, ''));
    if (Number.isInteger(value) && value > 0 && value <= 1_000_000) return value;
  }
  return undefined;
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
      ? [{
          title,
          link,
          description: cleanText(description, 1000),
          syllabusUrl,
          vacancyCount: findVacancyCount(`${title} ${description}`),
          publishedAt,
          lastDate
        }]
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
    const readUrl = (value: unknown) => typeof value === 'string' && value.trim() ? value.trim().slice(0, 2000) : undefined;
    const readText = (value: unknown) => {
      const text = cleanText(value, 240);
      return text || undefined;
    };
    const rawSyllabusUrl = item.syllabus_url || item.syllabusUrl;
    const syllabusUrl = readUrl(rawSyllabusUrl);
    const applicationUrl = readUrl(item.applicationUrl || item.application_url || item.apply_online_url);
    const qualification = readText(item.qualification || item.eligibility);
    const ageLimit = readText(item.ageLimit || item.age_limit);
    const applicationFee = readText(item.applicationFee || item.application_fee || item.fee);
    const applicationStartDate = parseDate(
      item.applicationStartDate || item.application_start_date || item.start_date || item.startDate
    );
    const description = cleanText(item.content_text || item.summary || item.description || '', 1000);
    const publishedAt = parseDate(item.date_published || item.publishedAt || item.pubDate);
    const lastDate = parseDate(item.lastDate || item.last_date || item.deadline || item.application_end_date) ||
      findLastDate(description);
    const rawVacancyCount = item.vacancyCount ?? item.vacancy_count ?? item.totalPosts ?? item.total_posts ?? item.posts;
    const parsedVacancyCount = Number(String(rawVacancyCount ?? '').replace(/[^\d]/g, ''));
    const vacancyCount = Number.isInteger(parsedVacancyCount) && parsedVacancyCount > 0
      ? parsedVacancyCount
      : findVacancyCount(`${title} ${description}`);
    return title && link
      ? [{
          title,
          link,
          description,
          applicationUrl,
          syllabusUrl,
          vacancyCount,
          qualification,
          ageLimit,
          applicationFee,
          applicationStartDate,
          publishedAt,
          lastDate
        }]
      : [];
  });
}

export function parseGovernmentFeed(body: string, contentType = ''): FeedItem[] {
  return contentType.toLowerCase().includes('json') || body.trimStart().startsWith('{')
    ? parseJsonFeed(body)
    : parseXmlFeed(body);
}

export function parseNtaNoticeBoardHtml(body: string): FeedItem[] {
  const rows = [...body.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)].slice(1, MAX_FEED_ITEMS + 1);
  const items = rows.flatMap(([, row]) => {
    const cells = [...row.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)];
    if (cells.length < 3) return [];
    const title = cleanText(cells[1][1], 240);
    const href = cells[2][1].match(/<a\b[^>]*href=["']([^"']+)["']/i)?.[1];
    if (!title || !href) return [];
    let link: string;
    try {
      link = new URL(cleanText(href, 2000), NTA_NOTICE_BOARD_URL).toString();
    } catch {
      return [];
    }
    if (!isOfficialGovernmentUrl(link)) return [];
    return [{
      title,
      link,
      description: 'Open the official NTA notice for details, eligibility, and applicable dates.',
      vacancyCount: findVacancyCount(title),
      lastDate: findLastDate(title)
    }];
  });
  if (!items.length) throw new Error('No linked notices were found in the official NTA notice board.');
  return items;
}

export function parseSscNoticeBoardPage(json: string): { items: FeedItem[]; recordCount: number } {
  const response = JSON.parse(json) as { data?: unknown[] };
  if (!Array.isArray(response.data)) {
    throw new Error('SSC notice API response must contain a data array.');
  }
  const items = response.data.slice(0, SSC_NOTICE_PAGE_SIZE).flatMap(raw => {
    if (!raw || typeof raw !== 'object') return [];
    const record = raw as Record<string, unknown>;
    const title = cleanText(record.headline, 240);
    if (!title) return [];

    const redirectUrl = typeof record.redirectUrl === 'string' ? record.redirectUrl.trim() : '';
    const attachments = Array.isArray(record.attachments) ? record.attachments : [];
    const attachmentPath = attachments
      .filter((attachment): attachment is Record<string, unknown> => Boolean(attachment && typeof attachment === 'object'))
      .map(attachment => typeof attachment.path === 'string' ? attachment.path.trim() : '')
      .find(Boolean);
    const candidates = [
      redirectUrl,
      attachmentPath
        ? `/api/attachment/${attachmentPath.replace(/\\/g, '/').replace(/\/+/g, '/').replace(/^\/+/, '')}`
        : ''
    ];
    let link: string | undefined;
    for (const candidate of candidates) {
      if (!candidate) continue;
      try {
        const resolved = new URL(candidate, 'https://ssc.gov.in');
        if (isOfficialGovernmentUrl(resolved.toString())) {
          link = resolved.toString();
          break;
        }
      } catch {
        continue;
      }
    }
    if (!link) return [];

    return [{
      title,
      link,
      description: 'Open the official SSC notice for complete details, eligibility, and applicable dates.',
      vacancyCount: findVacancyCount(title),
      publishedAt: parseDate(record.createdAt),
      lastDate: findLastDate(title)
    }];
  });
  return { items, recordCount: response.data.length };
}

async function readBoundedBody(response: Response, maxBytes: number): Promise<string> {
  const contentLength = Number(response.headers.get('content-length') || 0);
  if (contentLength > maxBytes) throw new Error(`Source exceeds the ${Math.floor(maxBytes / 1_000_000)} MB size limit.`);
  if (!response.body) return '';
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel();
      throw new Error(`Source exceeds the ${Math.floor(maxBytes / 1_000_000)} MB size limit.`);
    }
    chunks.push(value);
  }
  return new TextDecoder().decode(Buffer.concat(chunks));
}

async function fetchOfficialSource(
  feedUrl: string,
  format: GovernmentNoticeSourceFormat,
  sscPage = 1
): Promise<{ body: string; contentType: string }> {
  if (format === 'nta-notice-board' && feedUrl !== NTA_NOTICE_BOARD_URL) {
    throw new Error('The NTA notice-board adapter only supports its verified official listing URL.');
  }
  if (format === 'ssc-notice-board' && feedUrl !== SSC_NOTICE_BOARD_URL) {
    throw new Error('The SSC notice-board adapter only supports its verified official API URL.');
  }
  if (format !== 'feed' && format !== 'nta-notice-board' && format !== 'ssc-notice-board') {
    throw new Error('Unsupported government notice source format.');
  }
  const requestUrl = new URL(feedUrl);
  if (format === 'ssc-notice-board') {
    requestUrl.search = new URLSearchParams({
      page: String(sscPage),
      limit: String(SSC_NOTICE_PAGE_SIZE),
      contentType: 'notice-boards',
      key: 'createdAt',
      order: 'DESC',
      isAttachment: 'true',
      language: 'english',
      attributes: 'id,headline,examId,contentType,redirectUrl,startDate,endDate,language,createdAt'
    }).toString();
  }
  let url = requestUrl.toString();
  for (let redirectCount = 0; redirectCount <= 3; redirectCount++) {
    if (!isOfficialGovernmentUrl(url)) throw new Error('Feed URL or redirect is not an allowed official HTTPS domain.');
    if (format === 'nta-notice-board' && new URL(url).hostname !== 'nta.ac.in') {
      throw new Error('The NTA notice-board adapter cannot follow redirects outside nta.ac.in.');
    }
    if (format === 'ssc-notice-board' && new URL(url).hostname !== 'ssc.gov.in') {
      throw new Error('The SSC notice-board adapter cannot follow redirects outside ssc.gov.in.');
    }
    const response = await fetch(url, {
      headers: {
        accept: format === 'nta-notice-board'
          ? 'text/html, application/atom+xml, application/rss+xml, application/xml, text/xml, application/json'
          : 'application/atom+xml, application/rss+xml, application/xml, text/xml, application/json'
      },
      redirect: 'manual',
      signal: AbortSignal.timeout(10_000)
    });
    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get('location');
      if (!location || redirectCount === 3) throw new Error('Official feed redirect limit exceeded.');
      url = new URL(location, url).toString();
      continue;
    }
    if (!response.ok) throw new Error(`Official source responded with HTTP ${response.status}.`);
    const contentType = response.headers.get('content-type') || '';
    const isHtmlSource = format === 'nta-notice-board' && /text\/html/i.test(contentType);
    if (!isHtmlSource && !/xml|rss|atom|json|text\/plain/i.test(contentType)) {
      throw new Error('Source returned an unsupported content type.');
    }
    const maxBytes = isHtmlSource ? MAX_HTML_SOURCE_BYTES : MAX_FEED_BYTES;
    return { body: await readBoundedBody(response, maxBytes), contentType };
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
    websiteUrl: officialHomepageUrl(
      typeof notice.websiteUrl === 'string' && notice.websiteUrl ? notice.websiteUrl : notice.sourceUrl
    ),
    applyUrl: String(notice.applyUrl),
    applicationUrl: typeof notice.applicationUrl === 'string' && notice.applicationUrl
      ? notice.applicationUrl
      : undefined,
    syllabusUrl: typeof notice.syllabusUrl === 'string' ? notice.syllabusUrl : undefined,
    vacancyCount: Number.isFinite(Number(notice.vacancyCount)) && Number(notice.vacancyCount) > 0
      ? Number(notice.vacancyCount)
      : undefined,
    qualification: typeof notice.qualification === 'string' && notice.qualification
      ? notice.qualification
      : undefined,
    ageLimit: typeof notice.ageLimit === 'string' && notice.ageLimit ? notice.ageLimit : undefined,
    applicationFee: typeof notice.applicationFee === 'string' && notice.applicationFee
      ? notice.applicationFee
      : undefined,
    applicationStartDate: notice.applicationStartDate
      ? new Date(notice.applicationStartDate).toISOString()
      : undefined,
    samvida: Boolean(notice.samvida) || isSamvidaNotice(`${notice.title || ''} ${notice.description || ''}`),
    publishedAt: notice.publishedAt ? new Date(notice.publishedAt).toISOString() : undefined,
    lastDate: notice.lastDate ? new Date(notice.lastDate).toISOString() : undefined,
    updatedAt: notice.updatedAt ? new Date(notice.updatedAt).toISOString() : undefined
  };
}

export async function listGovernmentNotices(options: {
  state?: string;
  category?: string;
  query?: string;
  samvida?: boolean;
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
  let notices = results.map(publicNotice);
  // Derived tag, so older records and newly synced records behave the same.
  if (options.samvida) notices = notices.filter(notice => notice.samvida);
  return {
    notices,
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

export async function ensureBuiltInGovernmentNoticeSources(): Promise<void> {
  if (!isMongoConnected()) throw new Error('Automatic source setup requires a connected MongoDB database.');
  for (const source of BUILT_IN_GOVERNMENT_NOTICE_SOURCES) {
    if (!isOfficialGovernmentUrl(source.feedUrl)) {
      throw new Error(`Built-in source is not an allowed official HTTPS URL: ${source.id}`);
    }
    await GovernmentNoticeSourceModel.updateOne(
      { id: source.id },
      { $set: { ...source, isBuiltIn: true, active: true } },
      { upsert: true }
    );
  }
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
        const format = (source.format || 'feed') as GovernmentNoticeSourceFormat;
        let items: FeedItem[];
        if (format === 'nta-notice-board') {
          const { body } = await fetchOfficialSource(String(source.feedUrl), format);
          items = parseNtaNoticeBoardHtml(body);
        } else if (format === 'ssc-notice-board') {
          items = [];
          for (let page = 1; page <= MAX_SSC_NOTICE_PAGES; page++) {
            const { body } = await fetchOfficialSource(String(source.feedUrl), format, page);
            const result = parseSscNoticeBoardPage(body);
            items.push(...result.items);
            if (result.recordCount < SSC_NOTICE_PAGE_SIZE) break;
          }
        } else {
          const { body, contentType } = await fetchOfficialSource(String(source.feedUrl), format);
          items = parseGovernmentFeed(body, contentType);
        }
        for (const item of items) {
          let applyUrl: string;
          try {
            applyUrl = new URL(item.link, String(source.feedUrl)).toString();
          } catch {
            continue;
          }
          if (!isOfficialGovernmentUrl(applyUrl)) continue;
          const resolveOfficialUrl = (value?: string): string | undefined => {
            if (!value) return undefined;
            try {
              const candidate = new URL(value, String(source.feedUrl)).toString();
              return isOfficialGovernmentUrl(candidate) ? candidate : undefined;
            } catch {
              return undefined;
            }
          };
          const syllabusUrl = resolveOfficialUrl(item.syllabusUrl);
          const applicationUrl = resolveOfficialUrl(item.applicationUrl);
          const sourceKey = createHash('sha256')
            .update(`${source.feedUrl}\n${applyUrl}`)
            .digest('hex');
          const category = (format === 'nta-notice-board' || format === 'ssc-notice-board')
            ? categorizeGovernmentNotice(`${item.title} ${item.description}`, source.category as GovernmentNoticeCategory)
            : source.category as GovernmentNoticeCategory;
          const samvida = Boolean(source.samvida) || isSamvidaNotice(`${item.title} ${item.description}`);
          const websiteUrl = officialHomepageUrl(
            typeof source.websiteUrl === 'string' && source.websiteUrl ? source.websiteUrl : String(source.feedUrl)
          );
          const status = item.lastDate && item.lastDate.getTime() <= Date.now() ? 'expired' : 'published';
          await GovernmentNoticeModel.updateOne(
            { sourceKey },
            {
              $set: {
                slug: makeSlug(item.title, sourceKey),
                title: item.title,
                description: item.description,
                category,
                state: source.state,
                sourceName: source.name,
                sourceUrl: String(source.feedUrl),
                websiteUrl,
                samvida,
                applyUrl,
                ...(applicationUrl ? { applicationUrl } : {}),
                ...(syllabusUrl ? { syllabusUrl } : {}),
                ...(item.vacancyCount ? { vacancyCount: item.vacancyCount } : {}),
                ...(item.qualification ? { qualification: item.qualification } : {}),
                ...(item.ageLimit ? { ageLimit: item.ageLimit } : {}),
                ...(item.applicationFee ? { applicationFee: item.applicationFee } : {}),
                ...(item.applicationStartDate ? { applicationStartDate: item.applicationStartDate } : {}),
                ...(item.publishedAt ? { publishedAt: item.publishedAt } : {}),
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

/**
 * Reads the official advertisement PDF for notices whose structured fields are
 * still empty and fills only the values the document actually states. The
 * English summary keeps showing "Not mentioned in the official notice" for
 * everything the PDF does not clearly write.
 *
 * Runs in small batches so the backend stays responsive and official sites are
 * not hammered. A notice is marked with `factsVersion` only after a successful
 * read; failures are retried in a later batch.
 */
export async function enrichGovernmentNoticesWithPdfFacts(): Promise<{
  attempted: number;
  updated: number;
}> {
  if (!isMongoConnected()) return { attempted: 0, updated: 0 };
  const docs = await GovernmentNoticeModel.find({
    status: 'published',
    applyUrl: /\.pdf(?:[?#]|$)/i,
    $or: [
      { factsVersion: { $exists: false } },
      { factsVersion: { $lt: NOTICE_FACTS_VERSION } }
    ]
  })
    .sort({ publishedAt: -1, createdAt: -1 })
    .limit(PDF_FACTS_BATCH_SIZE)
    .lean();

  const startedAt = Date.now();
  let cursor = 0;
  let attempted = 0;
  let updated = 0;

  const worker = async () => {
    while (Date.now() - startedAt < PDF_FACTS_TIME_BUDGET_MS) {
      const index = cursor++;
      if (index >= docs.length) return;
      const doc = docs[index];
      const pdfUrl = String(doc.applyUrl || '');
      if (!pdfUrl || !isDirectPdfUrl(pdfUrl) || !isOfficialNoticeUrl(pdfUrl)) continue;
      attempted++;
      try {
        const facts = await extractPdfNoticeFacts(pdfUrl);
        const $set: Record<string, unknown> = {
          factsVersion: NOTICE_FACTS_VERSION,
          factsExtractedAt: new Date()
        };
        if (!doc.vacancyCount && facts.vacancyCount) $set.vacancyCount = facts.vacancyCount;
        if (!doc.qualification && facts.qualification) $set.qualification = facts.qualification;
        if (!doc.ageLimit && facts.ageLimit) $set.ageLimit = facts.ageLimit;
        if (!doc.applicationFee && facts.applicationFee) $set.applicationFee = facts.applicationFee;
        if (!doc.applicationStartDate && facts.applicationStartDate) {
          $set.applicationStartDate = new Date(facts.applicationStartDate);
        }
        if (!doc.lastDate && facts.lastDate) $set.lastDate = new Date(facts.lastDate);
        if (!doc.applicationUrl && facts.applicationUrl) $set.applicationUrl = facts.applicationUrl;
        if (!doc.syllabusUrl && facts.syllabusUrl) $set.syllabusUrl = facts.syllabusUrl;
        const result = await GovernmentNoticeModel.updateOne({ id: doc.id }, { $set });
        if (result.modifiedCount) updated++;
      } catch {
        // Unreadable/scanned PDF or a temporary network error: leave the notice
        // unmarked so another batch can retry it.
      }
    }
  };

  await Promise.all(Array.from({ length: PDF_FACTS_CONCURRENCY }, () => worker()));
  return { attempted, updated };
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
  const pdfFactsTimer = setInterval(() => {
    void enrichGovernmentNoticesWithPdfFacts().catch(error => {
      console.error('[government-notices] PDF facts extraction failed:', error);
    });
  }, PDF_FACTS_INTERVAL_MS);
  syncTimer.unref();
  expiryTimer.unref();
  pdfFactsTimer.unref();
  const setupAndSync = async () => {
    await ensureBuiltInGovernmentNoticeSources();
    await syncGovernmentNoticeSources();
    // First pass immediately after the initial sync, so new notices get their
    // vacancy/qualification/age/fee shortly after they appear.
    void enrichGovernmentNoticesWithPdfFacts().catch(error => {
      console.error('[government-notices] Initial PDF facts extraction failed:', error);
    });
  };
  onMongoReady(async () => {
    await setupAndSync();
  });
  void setupAndSync().catch(error => {
    console.error('[government-notices] Initial sync skipped:', error instanceof Error ? error.message : error);
  });
}
