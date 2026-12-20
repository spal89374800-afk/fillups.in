import fs from 'fs';
import path from 'path';
import { PortalItem } from '../../frontend/jobsPortal/src/types';
import {
  extractOfficialPdfDetails,
  PdfMatchContext,
  selectMatchingPdfFromHtml
} from './officialPdfExtractor';

export interface ResolvedNoticeEntry {
  itemId: string;
  url: string;
  kind: 'direct_pdf' | 'notice_page';
  verifiedAt: string;
  httpCode?: number;
  matchReason?: string;
  pdfFields?: {
    lastDate?: string;
    advertisementNo?: string;
    totalPosts?: number;
  };
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.join(DATA_DIR, 'resolved-notices.json');

const noticeCache = new Map<string, ResolvedNoticeEntry>();
let loaded = false;

const COMMON_NOTICE_PATHS = [
  '/notifications',
  '/notification',
  '/notices',
  '/recruitment',
  '/recruitments',
  '/careers',
  '/career',
  '/advertisements',
  '/advertisement',
  '/current-openings',
  '/jobs',
  '/vacancy',
  '/vacancies',
  '/whats-new',
  '/circulars'
];

const SOFT_404_RE =
  /(page not found|404\s*error|not found|resource cannot be found|service unavailable|access denied|file not found|no longer available)/i;

export function loadResolvedNotices(): Map<string, ResolvedNoticeEntry> {
  if (loaded) return noticeCache;
  loaded = true;
  try {
    if (fs.existsSync(STORE_PATH)) {
      const raw = JSON.parse(fs.readFileSync(STORE_PATH, 'utf8'));
      if (raw && typeof raw === 'object' && Array.isArray(raw.entries)) {
        for (const e of raw.entries) {
          if (e && typeof e.itemId === 'string' && typeof e.url === 'string') {
            noticeCache.set(e.itemId, e as ResolvedNoticeEntry);
          }
        }
      }
    }
  } catch {
    // Clean start if corrupt/missing
  }
  return noticeCache;
}

export function saveResolvedNotices(): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const entries = Array.from(noticeCache.values());
    fs.writeFileSync(
      STORE_PATH,
      JSON.stringify({ updatedAt: new Date().toISOString(), count: entries.length, entries }, null, 2),
      'utf8'
    );
  } catch {
    // Ignore write failure in read-only env
  }
}

export function getResolvedNotice(itemId: string): ResolvedNoticeEntry | undefined {
  loadResolvedNotices();
  return noticeCache.get(itemId);
}

export function getResolvedNoticeStats(): { total: number; directPdf: number; noticePage: number } {
  loadResolvedNotices();
  let directPdf = 0;
  let noticePage = 0;
  for (const e of noticeCache.values()) {
    if (e.kind === 'direct_pdf') directPdf += 1;
    else noticePage += 1;
  }
  return { total: noticeCache.size, directPdf, noticePage };
}

export function applyResolvedNoticeToItem(item: PortalItem): PortalItem {
  loadResolvedNotices();
  const resolved = noticeCache.get(item.id);
  if (!resolved) return item;
  return {
    ...item,
    notificationPdfUrl: resolved.url,
    ...(resolved.pdfFields?.advertisementNo && !item.advertisementNo
      ? { advertisementNo: resolved.pdfFields.advertisementNo }
      : {})
  };
}

function isBareHome(urlStr: string): boolean {
  try {
    const p = new URL(urlStr);
    return p.pathname === '/' || p.pathname === '';
  } catch {
    return false;
  }
}

function looksLikeNoticePath(urlStr: string): boolean {
  try {
    const p = new URL(urlStr).pathname.toLowerCase();
    return /(notif|notice|recruit|career|advt|advertis|opening|vacanc|job|circular|download|whats.?new|bullet|admit|result|answer)/i.test(
      p
    );
  } catch {
    return false;
  }
}

async function fetchHtmlQuick(
  urlStr: string,
  timeoutMs = 6000
): Promise<{ ok: boolean; status: number; finalUrl: string; contentType: string; html: string }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(urlStr, {
      signal: controller.signal,
      redirect: 'follow',
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; fillupo.in-notice-finder/1.0)',
        Accept: 'text/html,application/xhtml+xml,application/pdf;q=0.9,*/*;q=0.8'
      }
    });
    const finalUrl = res.url || urlStr;
    const contentType = (res.headers.get('content-type') || '').toLowerCase();
    if (!res.ok) {
      await res.body?.cancel().catch(() => {});
      return { ok: false, status: res.status, finalUrl, contentType, html: '' };
    }
    if (contentType.includes('application/pdf')) {
      await res.body?.cancel().catch(() => {});
      return { ok: true, status: res.status, finalUrl, contentType, html: '' };
    }
    const text = await res.text();
    const html = text.slice(0, 600_000);
    return { ok: true, status: res.status, finalUrl, contentType, html };
  } catch {
    return { ok: false, status: 0, finalUrl: urlStr, contentType: '', html: '' };
  } finally {
    clearTimeout(timer);
  }
}

function isGoodNoticeHtml(html: string, finalUrl: string): boolean {
  if (!html || html.length < 400) return false;
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const titleText = (titleMatch?.[1] || '').replace(/<[^>]+>/g, '').trim();
  if (SOFT_404_RE.test(titleText)) return false;
  if (titleText.length < 3 && /not found|error/i.test(html.slice(0, 1200))) return false;
  if (/(login|sign\s*in).*(password|captcha)/i.test(titleText)) return false;
  return !isBareHome(finalUrl);
}

/**
 * Extracts promising notice/recruitment sub-page links from a portal homepage HTML.
 */
function discoverNoticeSubPages(
  html: string,
  baseUrl: string,
  allowFn: (u: string) => boolean,
  category?: string
): string[] {
  let base: URL;
  try {
    base = new URL(baseUrl);
  } catch {
    return [];
  }
  const host = base.hostname.toLowerCase().replace(/^www\./, '');
  const isExamReleaseCat =
    category === 'admit-card' ||
    category === 'samvida-admit-card' ||
    category === 'answer-key' ||
    category === 'result';
  const linkRe = /<a\b[^>]*href\s*=\s*["']([^"'#]+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  const scored = new Map<string, number>();

  let m: RegExpExecArray | null;
  while ((m = linkRe.exec(html)) !== null) {
    const rawHref = m[1].trim();
    if (!rawHref || /^(javascript:|mailto:|tel:)/i.test(rawHref)) continue;
    if (/\.pdf(?:$|\?)/i.test(rawHref)) continue;
    let abs: string;
    let parsed: URL;
    try {
      parsed = new URL(rawHref, base);
      abs = parsed.toString();
    } catch {
      continue;
    }
    const targetHost = parsed.hostname.toLowerCase().replace(/^www\./, '');
    if (targetHost !== host && !targetHost.endsWith(`.${host}`)) continue;
    if (!allowFn(abs)) continue;
    if (isBareHome(abs)) continue;

    const text = m[2].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase();
    const pathLower = parsed.pathname.toLowerCase();
    const fullLower = `${text} ${pathLower}`;

    if (
      /(litigation|kept[-_ ]?on[-_ ]?hold|pending[-_ ]?litigation|court[-_ ]?case|debar|blacklisted|cancelled|rejected|status[-_ ]?of[-_ ]?(?:lateral[-_ ]?)?recruitment|applicants[-_ ]?list|archives?|history)/i.test(
        fullLower
      )
    ) {
      continue;
    }
    if (isExamReleaseCat && /\/careers?\/?$/i.test(pathLower)) {
      continue;
    }

    let score = 0;
    if (/(active[-_ ]?exam|directrecruitment|latest\s*notifications?|advertisements?|public\s*notices?|what'?s\s*new|information[-_ ]?bulletin)/i.test(fullLower)) {
      score += 8;
    }
    if (/(notifications?|advt|latest\s*news|recruitments?|vacanc|current\s*openings?|careers?|circulars?)/i.test(text)) {
      score += 5;
    }
    if (/(notif|notice|advt|advertis|recruit|vacanc|opening|circular|download|bulletin)/i.test(pathLower)) {
      score += 5;
    }
    if (isExamReleaseCat && /(admit\s*card|hall\s*ticket|answer\s*key|result|call\s*letter)/i.test(text)) {
      score += 6;
    }
    if (/(tender|rti|gallery|contact|about|privacy|sitemap|login|register|forgot|book\s*test|checkup|lab\s*report)/i.test(text)) {
      score -= 10;
    }
    if (score >= 5) {
      const prev = scored.get(abs) ?? -999;
      if (score > prev) scored.set(abs, score);
    }
  }

  return Array.from(scored.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([u]) => u);
}

/**
 * Search-assisted exact PDF discovery restricted strictly to the item's own official host
 * via DuckDuckGo HTML lite (no API key needed; silently skipped if unreachable/blocked).
 */
async function searchExactPdfOnOfficialHost(
  host: string,
  matchContext: PdfMatchContext
): Promise<string[]> {
  const cleanHost = host.toLowerCase().replace(/^www\./, '');
  const parts: string[] = [];
  if (matchContext.advertisementNo) parts.push(`"${matchContext.advertisementNo}"`);
  if (matchContext.jobTitle) {
    parts.push(
      matchContext.jobTitle
        .replace(/[—–|()]+/g, ' ')
        .split(/\s+/)
        .slice(0, 6)
        .join(' ')
    );
  }
  const query = `site:${cleanHost} filetype:pdf ${parts.join(' ')}`.trim();
  const ddgUrl = `https://html.duckduckgo.com/html/?q=${encodeURIComponent(query)}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(ddgUrl, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36'
      }
    });
    if (!res.ok) return [];
    const html = await res.text();
    const out = new Set<string>();
    const uddgRe = /uddg=([^&"']+)/gi;
    let m: RegExpExecArray | null;
    while ((m = uddgRe.exec(html)) !== null) {
      try {
        const decoded = decodeURIComponent(m[1]);
        const u = new URL(decoded);
        const h = u.hostname.toLowerCase().replace(/^www\./, '');
        if ((h === cleanHost || h.endsWith(`.${cleanHost}`)) && /\.pdf(?:$|\?)/i.test(decoded)) {
          out.add(decoded);
        }
      } catch {
        continue;
      }
    }
    return Array.from(out).slice(0, 3);
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

export interface ResolveNoticeResult {
  found: boolean;
  kind: 'direct_pdf' | 'notice_page' | 'none';
  url?: string;
  matchReason?: string;
  reason?: string;
  entry?: ResolvedNoticeEntry;
}

/**
 * Multi-strategy exact official notice resolver for a single PortalItem.
 * Never saves a mismatched PDF or soft-404 notice page.
 */
export async function resolveExactNoticeForItem(
  item: PortalItem,
  allowFn: (u: string) => boolean,
  options: { useSearch?: boolean; save?: boolean } = {}
): Promise<ResolveNoticeResult> {
  loadResolvedNotices();
  const startUrl = item.notificationPdfUrl || item.officialUrl;
  if (!startUrl || !allowFn(startUrl)) {
    return { found: false, kind: 'none', reason: 'domain_not_allowed' };
  }

  let startHost = '';
  try {
    startHost = new URL(startUrl).hostname;
  } catch {
    return { found: false, kind: 'none', reason: 'invalid_url' };
  }

  const matchContext: PdfMatchContext = {
    jobTitle: item.title.en,
    advertisementNo: item.advertisementNo,
    category: item.category,
    noticeYear: item.noticeYear
  };

  const nowIso = new Date().toISOString();

  // Strategy 1: If startUrl itself is a real PDF, verify it matches the exact job
  if (/\.pdf(?:$|\?|#)/i.test(startUrl)) {
    const check = await extractOfficialPdfDetails(startUrl, allowFn, matchContext);
    if (check.ok && check.verifiedMatch !== false && check.pdfUrl) {
      const entry: ResolvedNoticeEntry = {
        itemId: item.id,
        url: check.pdfUrl,
        kind: 'direct_pdf',
        verifiedAt: nowIso,
        matchReason: check.matchReason,
        pdfFields: {
          lastDate: check.data.lastDate,
          advertisementNo: check.data.advertisementNo,
          totalPosts: check.data.totalPosts
        }
      };
      noticeCache.set(item.id, entry);
      if (options.save !== false) saveResolvedNotices();
      return { found: true, kind: 'direct_pdf', url: entry.url, matchReason: entry.matchReason, entry };
    }
    return { found: false, kind: 'none', reason: check.reason || 'job_mismatch' };
  }

  // Strategy 2: Fetch startUrl HTML, look for exact job PDF, and discover official notice sub-pages
  const candidatesToScan: string[] = [];
  let bestNoticeSubPage: { url: string; status: number } | null = null;

  const page1 = await fetchHtmlQuick(startUrl, 6000);
  if (page1.ok && allowFn(page1.finalUrl)) {
    if (page1.contentType.includes('application/pdf')) {
      const check = await extractOfficialPdfDetails(page1.finalUrl, allowFn, matchContext);
      if (check.ok && check.verifiedMatch !== false && check.pdfUrl) {
        const entry: ResolvedNoticeEntry = {
          itemId: item.id,
          url: check.pdfUrl,
          kind: 'direct_pdf',
          verifiedAt: nowIso,
          httpCode: page1.status,
          matchReason: check.matchReason
        };
        noticeCache.set(item.id, entry);
        if (options.save !== false) saveResolvedNotices();
        return { found: true, kind: 'direct_pdf', url: entry.url, matchReason: entry.matchReason, entry };
      }
    } else if (page1.html) {
      // Check if start page already lists the exact PDF for this job
      const directMatch = selectMatchingPdfFromHtml(page1.html, page1.finalUrl, allowFn, matchContext);
      if (directMatch) {
        const check = await extractOfficialPdfDetails(directMatch, allowFn, matchContext);
        if (check.ok && check.verifiedMatch !== false && check.pdfUrl) {
          const entry: ResolvedNoticeEntry = {
            itemId: item.id,
            url: check.pdfUrl,
            kind: 'direct_pdf',
            verifiedAt: nowIso,
            matchReason: check.matchReason,
            pdfFields: {
              lastDate: check.data.lastDate,
              advertisementNo: check.data.advertisementNo,
              totalPosts: check.data.totalPosts
            }
          };
          noticeCache.set(item.id, entry);
          if (options.save !== false) saveResolvedNotices();
          return { found: true, kind: 'direct_pdf', url: entry.url, matchReason: entry.matchReason, entry };
        }
      }

      if (isGoodNoticeHtml(page1.html, page1.finalUrl) && looksLikeNoticePath(page1.finalUrl)) {
        bestNoticeSubPage = { url: page1.finalUrl, status: page1.status };
      }

      // Queue discovered notice/recruitment sub-pages
      const discoveredSubs = discoverNoticeSubPages(page1.html, page1.finalUrl, allowFn, item.category);
      candidatesToScan.push(...discoveredSubs);
    }
  }

  // If homepage yielded no obvious notice links, probe a few common sub-paths on the same host
  if (isBareHome(startUrl) && candidatesToScan.length === 0) {
    try {
      const origin = new URL(startUrl).origin;
      for (const p of COMMON_NOTICE_PATHS.slice(0, 6)) {
        candidatesToScan.push(`${origin}${p}`);
      }
    } catch {
      // ignore
    }
  }

  // Scan top candidate notice sub-pages (max 3 per item to stay polite and fast)
  const uniqueSubs = Array.from(new Set(candidatesToScan)).slice(0, 3);
  for (const subUrl of uniqueSubs) {
    if (!allowFn(subUrl)) continue;
    const sub = await fetchHtmlQuick(subUrl, 5000);
    if (!sub.ok || !sub.html || !allowFn(sub.finalUrl)) continue;
    if (!isGoodNoticeHtml(sub.html, sub.finalUrl)) continue;

    if (!bestNoticeSubPage && looksLikeNoticePath(sub.finalUrl)) {
      bestNoticeSubPage = { url: sub.finalUrl, status: sub.status };
    }

    const pdfHit = selectMatchingPdfFromHtml(sub.html, sub.finalUrl, allowFn, matchContext);
    if (pdfHit) {
      const check = await extractOfficialPdfDetails(pdfHit, allowFn, matchContext);
      if (check.ok && check.verifiedMatch !== false && check.pdfUrl) {
        const entry: ResolvedNoticeEntry = {
          itemId: item.id,
          url: check.pdfUrl,
          kind: 'direct_pdf',
          verifiedAt: nowIso,
          matchReason: check.matchReason,
          pdfFields: {
            lastDate: check.data.lastDate,
            advertisementNo: check.data.advertisementNo,
            totalPosts: check.data.totalPosts
          }
        };
        noticeCache.set(item.id, entry);
        if (options.save !== false) saveResolvedNotices();
        return { found: true, kind: 'direct_pdf', url: entry.url, matchReason: entry.matchReason, entry };
      }
    }
  }

  // Strategy 3: Search-assisted exact PDF lookup strictly on same official host
  if (options.useSearch !== false && startHost) {
    const searchHits = await searchExactPdfOnOfficialHost(startHost, matchContext);
    for (const hit of searchHits) {
      if (!allowFn(hit)) continue;
      const check = await extractOfficialPdfDetails(hit, allowFn, matchContext);
      if (check.ok && check.verifiedMatch !== false && check.pdfUrl) {
        const entry: ResolvedNoticeEntry = {
          itemId: item.id,
          url: check.pdfUrl,
          kind: 'direct_pdf',
          verifiedAt: nowIso,
          matchReason: check.matchReason,
          pdfFields: {
            lastDate: check.data.lastDate,
            advertisementNo: check.data.advertisementNo,
            totalPosts: check.data.totalPosts
          }
        };
        noticeCache.set(item.id, entry);
        if (options.save !== false) saveResolvedNotices();
        return { found: true, kind: 'direct_pdf', url: entry.url, matchReason: entry.matchReason, entry };
      }
    }
  }

  // Strategy 4: Upgrade bare homepage to verified live 200 OK Notices / Recruitment sub-page
  if (bestNoticeSubPage && (isBareHome(startUrl) || bestNoticeSubPage.url !== startUrl)) {
    const entry: ResolvedNoticeEntry = {
      itemId: item.id,
      url: bestNoticeSubPage.url,
      kind: 'notice_page',
      verifiedAt: nowIso,
      httpCode: bestNoticeSubPage.status
    };
    noticeCache.set(item.id, entry);
    if (options.save !== false) saveResolvedNotices();
    return {
      found: true,
      kind: 'notice_page',
      url: entry.url,
      matchReason: 'Upgraded to verified live Notices / Recruitment sub-page',
      entry
    };
  }

  return {
    found: false,
    kind: 'none',
    reason: page1.ok ? 'no_matching_public_pdf_found' : 'portal_blocked_or_timeout'
  };
}
