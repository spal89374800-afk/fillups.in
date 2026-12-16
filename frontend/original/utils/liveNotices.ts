import type { JobSector, SamvidaJob } from '../types/job';
import { sanitizeExternalUrl } from './jobHelpers';
import { isBlockedNotice } from '../../../shared/blockedNotices.mjs';
import { isStaleNotice } from '../../../shared/noticeFreshness.mjs';
import { canonicalState } from '../../../shared/states.mjs';
import { resolveNoticeLinks } from '../../../shared/noticeLinks.mjs';

// Live vacancies from the official-source feed that the backend syncs every few
// hours. These are merged into the exported catalog so new notices appear on
// the site automatically, without losing the exported dataset.
export interface LiveNotice {
  id: string;
  slug: string;
  title: string;
  titleHi?: string;
  description?: string;
  state?: string;
  sourceName?: string;
  sourceUrl?: string;
  websiteUrl?: string;
  applyUrl?: string;
  applicationUrl?: string;
  vacancyCount?: number | null;
  qualification?: string | null;
  ageLimit?: string | null;
  applicationFee?: string | null;
  applicationStartDate?: string | null;
  samvida?: boolean;
  publishedAt?: string;
  lastDate?: string;
}

const CACHE_KEY = 'fillupo-live-samvida-jobs-v2';
export const LIVE_REFRESH_INTERVAL_MS = 30 * 60 * 1000;

// The source feed occasionally carries junk (test pages, crawler artefacts) and
// non-English notices. Only clean, English, official, data-backed vacancies are
// allowed into the catalog.
const JUNK_TITLE_PATTERN = /webshell|trav2|\btest\b|\bdemo\b|lorem|dummy|placeholder/i;
const GENERIC_TITLE_PATTERN = /^(important\s+)?(notice|update|information|circular|order)$/i;
const NON_LATIN_SCRIPT =
  /[\u0900-\u097F\u0980-\u09FF\u0A00-\u0A7F\u0A80-\u0AFF\u0B00-\u0B7F\u0B80-\u0BFF\u0C00-\u0C7F\u0C80-\u0CFF\u0D00-\u0D7F]/;

const MISSING_EN = 'Not mentioned in the official notice';

function readEnvOrigin(): string {
  const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env;
  return (env?.VITE_API_ORIGIN || '').trim();
}

function apiOrigin(): string {
  const configured = readEnvOrigin();
  if (configured) return configured.replace(/\/+$/, '');
  if (typeof window === 'undefined') return '';
  const host = window.location.hostname;
  if (host === 'localhost' || host === '127.0.0.1') return 'http://localhost:5000';
  return 'https://fillups-in.onrender.com';
}

function formatDate(value?: string | null): string {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

function isoDate(value?: string | null): string {
  if (!value) return '';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date.toISOString().slice(0, 10);
}

function safeUrl(value?: string | null): string {
  const trimmed = (value || '').trim();
  if (!trimmed) return '';
  return sanitizeExternalUrl(trimmed);
}

const SECTOR_RULES: Array<[JobSector, RegExp]> = [
  ['Anganwadi & ICDS', /anganwadi|icds|\basha\b|mini worker/i],
  ['Health & NHM', /\bnhm\b|health mission|\bcho\b|community health/i],
  [
    'Hospital & Medical',
    /nurse|nursing|hospital|medical officer|aiims|pharmacist|lab tech|paramedic|polyclinic|dresser|dental|ayush/i,
  ],
  ['Defence & ECHS Hospital', /\bechs\b|army|defence|capf|agniveer|soldier/i],
  ['Railways & Transport', /railway|\brrb\b|roadways|conductor|driver|transport/i],
  ['Banking & PSU', /\bbank\b|ibps|\bsbi\b|\brbi\b|\bpsu\b|nabard/i],
  ['Court & Legal (DLSA)', /court|legal|dlsa|slsa|nalsa|pleader/i],
  [
    'Teaching & Education',
    /teacher|teaching|professor|lecturer|\bprt\b|\btgt\b|\bpgt\b|school|education|fellow/i,
  ],
  ['Electricity & Engineering', /electric|power|jvvnl|engineering|lineman|engineer/i],
  ['Municipal & Panchayat', /municipal|nagar|panchayat|collectorate|e-district/i],
  ['Agriculture & Pashupalan', /agriculture|forest|pashu|gardener|watcher|irrigation/i],
  ['Outsourcing (Sewayojan / HKRN / UPNL)', /outsourc|sewayojan|hkrn|upnl/i],
  ['IT & Data Entry', /data entry|computer operator|\bdeo\b|clerk|steno|typist/i],
  ['Central Govt & SSC', /\bssc\b|\bupsc\b|central govt|apprentice|\bnaps\b|\bnats\b/i],
];

function inferSector(title: string, description: string): JobSector {
  const blob = `${title} ${description}`;
  for (const [sector, pattern] of SECTOR_RULES) {
    if (pattern.test(blob)) return sector;
  }
  return 'Central Govt & SSC';
}

function shortDepartment(source: string): string {
  const sourceName = source.trim() || 'Govt Department';
  const paren = sourceName.match(/\(([^)]{2,18})\)/);
  if (paren) return paren[1];
  return sourceName.replace(/\([^)]*\)/g, '').trim().slice(0, 28).trim();
}

function noticeToJob(notice: LiveNotice): SamvidaJob {
  const title = notice.title.trim();
  const description = (notice.description || '').trim();
  const source = (notice.sourceName || 'Official source').trim();
  const links = resolveNoticeLinks({
    applyUrl: notice.applyUrl,
    applicationUrl: notice.applicationUrl,
    sourceUrl: notice.sourceUrl,
    websiteUrl: notice.websiteUrl,
  });
  const website = links.websiteUrl || safeUrl(notice.websiteUrl) || safeUrl(notice.sourceUrl) || 'https://www.india.gov.in/';
  const pdf = links.pdfUrl || '';
  const noticePage = links.noticeUrl || '';
  const apply = links.applyUrl || links.primaryUrl || website;
  const published = formatDate(notice.publishedAt);
  const lastDate = formatDate(notice.lastDate);
  const startDate = formatDate(notice.applicationStartDate);
  const vacancies =
    typeof notice.vacancyCount === 'number' && notice.vacancyCount > 0
      ? `${notice.vacancyCount.toLocaleString('en-IN')} Posts`
      : MISSING_EN;

  return {
    id: `live-${notice.id || notice.slug}`,
    slug: `live-${notice.slug}`,
    titleEn: title,
    titleHi: notice.titleHi?.trim() || title,
    shortSummaryEn: description || 'New vacancy published by the official source.',
    shortSummaryHi: description || 'आधिकारिक स्रोत द्वारा जारी नई भर्ती।',
    department: source,
    departmentShort: shortDepartment(source),
    state: canonicalState(notice.state),
    sector: inferSector(title, description),
    employmentType: 'Contractual (Samvida)',
    totalVacancies: vacancies,
    qualificationSummary: notice.qualification?.trim() || MISSING_EN,
    salarySummary: MISSING_EN,
    dates: {
      notificationDate: published || MISSING_EN,
      startDate: startDate || MISSING_EN,
      lastDate: lastDate || MISSING_EN,
      feeLastDate: lastDate || MISSING_EN,
      examOrInterviewDate: MISSING_EN,
      isoDeadline: isoDate(notice.lastDate) || undefined,
    },
    fees: {
      summary: notice.applicationFee?.trim() || MISSING_EN,
      generalObc: MISSING_EN,
      scStPwd: MISSING_EN,
      female: MISSING_EN,
      paymentMode: MISSING_EN,
    },
    ageLimit: {
      minAge: MISSING_EN,
      maxAge: notice.ageLimit?.trim() || MISSING_EN,
      asOnDate: MISSING_EN,
      relaxation: MISSING_EN,
    },
    selectionProcess: MISSING_EN,
    syllabus: MISSING_EN,
    officialWebsiteUrl: website,
    // Exact PDF when we have it; otherwise the official notice page. Never a homepage.
    officialPdfUrl: pdf || noticePage || '',
    applyOnlineUrl: apply,
    applyMode: 'Online',
    vacancyBreakdown: [],
    importantInstructions: [
      'This vacancy was added automatically from the official source feed. Verify every detail on the official notice before applying.',
    ],
    lastChecked: formatDate(new Date().toISOString()),
    isNew: true,
    sourceMethod: 'live-web-sync',
    groundingSources: notice.sourceUrl
      ? [{ title: source, uri: safeUrl(notice.sourceUrl) }]
      : undefined,
  };
}

function normaliseTitle(value?: string): string {
  return (value || '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '')
    .slice(0, 60);
}

function isSamvidaNotice(notice: LiveNotice): boolean {
  return notice.samvida === true;
}

function isOfficialSource(notice: LiveNotice): boolean {
  for (const raw of [notice.sourceUrl, notice.websiteUrl]) {
    const value = (raw || '').trim();
    if (!value) continue;
    try {
      const host = new URL(value).hostname.toLowerCase();
      if (host.endsWith('.gov.in') || host.endsWith('.nic.in') || host.endsWith('.gov')) {
        return true;
      }
    } catch {
      // Ignore malformed links; another source may still be valid.
    }
  }
  return false;
}

function hasStructuredContent(notice: LiveNotice): boolean {
  return Boolean(
    notice.lastDate ||
      notice.vacancyCount ||
      notice.qualification ||
      notice.applicationFee ||
      notice.applicationStartDate
  );
}

function isUsableNotice(notice: LiveNotice): boolean {
  const title = (notice.title || '').trim();
  if (isBlockedNotice(notice)) return false;
  if (isStaleNotice(notice)) return false;
  if (title.length < 18) return false;
  if (NON_LATIN_SCRIPT.test(title)) return false;
  if (JUNK_TITLE_PATTERN.test(title)) return false;
  if (GENERIC_TITLE_PATTERN.test(title)) return false;
  if (!isOfficialSource(notice)) return false;
  if (!hasStructuredContent(notice)) return false;
  return true;
}

export async function fetchLiveSamvidaJobs(): Promise<SamvidaJob[]> {
  if (typeof window === 'undefined') return [];
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20000);
  try {
    const origin = apiOrigin();
    const response = await fetch(`${origin}/api/public/notices?category=job&limit=1000`, {
      signal: controller.signal,
      headers: { accept: 'application/json' },
    });
    if (!response.ok) return [];
    const data = (await response.json()) as { notices?: LiveNotice[] };
    const notices = Array.isArray(data?.notices) ? data.notices : [];
    return notices
      .filter(
        (notice) =>
          notice && notice.title && isSamvidaNotice(notice) && isUsableNotice(notice)
      )
      .map(noticeToJob);
  } catch {
    return [];
  } finally {
    clearTimeout(timeout);
  }
}

export function mergeLiveJobs(base: SamvidaJob[], live: SamvidaJob[]): SamvidaJob[] {
  if (live.length === 0) return base;
  const slugs = new Set(base.map((job) => job.slug));
  const titles = new Set<string>();
  for (const job of base) {
    const en = normaliseTitle(job.titleEn);
    const hi = normaliseTitle(job.titleHi);
    if (en) titles.add(en);
    if (hi) titles.add(hi);
  }
  const additions: SamvidaJob[] = [];
  for (const job of live) {
    if (!job.slug || slugs.has(job.slug)) continue;
    const en = normaliseTitle(job.titleEn);
    const hi = normaliseTitle(job.titleHi);
    if ((en && titles.has(en)) || (hi && titles.has(hi))) continue;
    additions.push(job);
    slugs.add(job.slug);
    if (en) titles.add(en);
    if (hi) titles.add(hi);
  }
  return additions.length > 0 ? [...additions, ...base] : base;
}

export function readCachedLiveJobs(): SamvidaJob[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(CACHE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is SamvidaJob =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof (item as SamvidaJob).slug === 'string' &&
        typeof (item as SamvidaJob).titleEn === 'string' &&
        !isBlockedNotice(item)
    );
  } catch {
    return [];
  }
}

export function writeCachedLiveJobs(jobs: SamvidaJob[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CACHE_KEY, JSON.stringify(jobs));
  } catch {
    // Storage can be full or blocked; live jobs still render for this session.
  }
}
