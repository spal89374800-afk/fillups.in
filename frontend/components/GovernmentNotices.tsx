import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, CalendarDays, ExternalLink, Languages, MapPin, RefreshCw, Share2 } from 'lucide-react';
import { fetchWithRetry, parseJsonResponse } from '../services/apiClient';
import { isBlockedNotice } from '../../shared/blockedNotices.mjs';
import { isStaleNotice } from '../../shared/noticeFreshness.mjs';
import { STATES_AND_UTS, canonicalState } from '../../shared/states.mjs';
import { resolveNoticeLinks, primaryLabel } from '../../shared/noticeLinks.mjs';
import {
  LANGUAGE_CHANGE_EVENT,
  applyDocumentLanguage,
  readStoredLanguage,
  storeLanguage,
  type AppLanguage
} from '../language';

type NoticeCategory = 'job' | 'result' | 'admit-card' | 'exam' | 'admission' | 'scholarship';

interface GovernmentNotice {
  id: string;
  slug: string;
  title: string;
  titleHi?: string;
  description: string;
  descriptionHi?: string;
  category: NoticeCategory;
  state: string;
  sourceName: string;
  sourceUrl: string;
  websiteUrl?: string;
  applyUrl: string;
  applicationUrl?: string;
  syllabusUrl?: string;
  vacancyCount?: number;
  qualification?: string;
  ageLimit?: string;
  applicationFee?: string;
  applicationStartDate?: string;
  samvida?: boolean;
  publishedAt?: string;
  lastDate?: string;
  updatedAt?: string;
}

interface NoticeListResponse {
  notices: GovernmentNotice[];
  states: string[];
}

interface CategoryMeta {
  key: NoticeCategory;
  slug: string;
  title: string;
  titleHi: string;
  short: string;
  shortHi: string;
  blurb: string;
  blurbHi: string;
}

// One home-screen card per category. The order here is the order on the page.
const CATEGORY_META: CategoryMeta[] = [
  { key: 'job', slug: 'vacancy', title: 'Vacancy / Sarkari Naukri', titleHi: 'वैकेंसी / सरकारी नौकरी', short: 'Vacancy', shortHi: 'वैकेंसी', blurb: 'Latest government job openings', blurbHi: 'सरकारी नौकरी की नई भर्तियाँ' },
  { key: 'result', slug: 'result', title: 'Sarkari Result', titleHi: 'सरकारी रिजल्ट', short: 'Result', shortHi: 'रिजल्ट', blurb: 'Latest government exam results', blurbHi: 'सरकारी परीक्षाओं के नए रिजल्ट' },
  { key: 'admit-card', slug: 'admit-card', title: 'Admit Card', titleHi: 'एडमिट कार्ड', short: 'Admit Card', shortHi: 'एडमिट कार्ड', blurb: 'Download exam admit cards', blurbHi: 'परीक्षा के एडमिट कार्ड डाउनलोड करें' },
  { key: 'exam', slug: 'exam', title: 'Exam', titleHi: 'परीक्षा', short: 'Exam', shortHi: 'परीक्षा', blurb: 'Exam notifications and updates', blurbHi: 'परीक्षा की सूचनाएँ और अपडेट' },
  { key: 'admission', slug: 'admission', title: 'Admission', titleHi: 'एडमिशन', short: 'Admission', shortHi: 'एडमिशन', blurb: 'Admission notifications', blurbHi: 'एडमिशन की सूचनाएँ' },
  { key: 'scholarship', slug: 'scholarship', title: 'Scholarship', titleHi: 'स्कॉलरशिप', short: 'Scholarship', shortHi: 'स्कॉलरशिप', blurb: 'Scholarship and fellowship updates', blurbHi: 'स्कॉलरशिप और फेलोशिप की नई जानकारी' }
];

const categoryLabels: Record<NoticeCategory, string> = {
  job: 'Government job',
  result: 'Sarkari result',
  'admit-card': 'Admit card',
  exam: 'Exam',
  admission: 'Admission',
  scholarship: 'Scholarship'
};

const categoryLabelsHi: Record<NoticeCategory, string> = {
  job: 'सरकारी नौकरी',
  result: 'सरकारी रिजल्ट',
  'admit-card': 'एडमिट कार्ड',
  exam: 'परीक्षा',
  admission: 'एडमिशन',
  scholarship: 'स्कॉलरशिप'
};

// Samvida is a cross-category tag, not a seventh home card.
const SAMVIDA_META = {
  key: 'samvida' as const,
  slug: 'samvida',
  title: 'Samvida / Contractual Jobs',
  titleHi: 'संविदा / कॉन्ट्रैक्ट जॉब्स',
  short: 'Samvida',
  shortHi: 'संविदा',
  blurb: 'Contractual, deputation and outsourced government posts',
  blurbHi: 'संविदा, डेपुटेशन और आउटसोर्स सरकारी पद'
};

const SAMVIDA_PATTERN = /\b(samvida|sangvida|contractual|contract\s+basis|on\s+contract|outsourc(?:ed|ing)?|guest\s+(?:faculty|teacher)|part[\s-]?time|deputation|walk[\s-]?in|engagement)\b/i;

function isSamvidaNotice(notice: GovernmentNotice): boolean {
  return Boolean(notice.samvida) || SAMVIDA_PATTERN.test(`${notice.title || ''} ${notice.description || ''}`);
}

// Never open a raw API/feed URL as the "official website".
function officialHomepage(value?: string): string {
  if (!value) return '';
  try {
    const url = new URL(value);
    return `${url.protocol}//${url.hostname}/`;
  } catch {
    return value;
  }
}

function categoryMeta(category: NoticeCategory): CategoryMeta {
  return CATEGORY_META.find(item => item.key === category) || CATEGORY_META[0];
}

// The site language lives in one place (frontend/language.ts). Notices follow
// the same switch, so a visitor who chooses Hindi sees the Hindi title and
// summary the official source provided; English remains the fallback.
function tr(lang: AppLanguage, en: string, hi: string): string {
  return lang === 'HI' ? hi : en;
}

// The backend feed occasionally contains crawler artefacts and test pages. They
// must never appear on the home page as the "latest update".
const JUNK_NOTICE_TITLE = /webshell|trav2|\btest\b|\bdemo\b|lorem|dummy|placeholder/i;
const GENERIC_NOTICE_TITLE = /^(important\s+)?(notice|update|information|circular|order)$/i;

function isCleanNotice(notice: GovernmentNotice): boolean {
  const title = (notice.title || '').trim();
  if (title.length < 18) return false;
  if (JUNK_NOTICE_TITLE.test(title)) return false;
  if (GENERIC_NOTICE_TITLE.test(title)) return false;
  return true;
}

function noticeTitle(notice: GovernmentNotice, lang: AppLanguage): string {
  return lang === 'HI' && notice.titleHi ? notice.titleHi : notice.title;
}

function noticeDescription(notice: GovernmentNotice, lang: AppLanguage): string {
  return lang === 'HI' && notice.descriptionHi ? notice.descriptionHi : notice.description;
}

function noticeCategoryLabel(category: NoticeCategory, lang: AppLanguage): string {
  return lang === 'HI' ? categoryLabelsHi[category] : categoryLabels[category];
}

function useNoticeLanguage(): [AppLanguage, () => void] {
  const [lang, setLang] = useState<AppLanguage>(() => readStoredLanguage());
  useEffect(() => {
    const sync = () => setLang(readStoredLanguage());
    window.addEventListener(LANGUAGE_CHANGE_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(LANGUAGE_CHANGE_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);
  const toggle = () => {
    const next: AppLanguage = lang === 'HI' ? 'EN' : 'HI';
    setLang(next);
    storeLanguage(next);
    applyDocumentLanguage(next);
  };
  return [lang, toggle];
}

function LanguageSwitch({ lang, onToggle }: { lang: AppLanguage; onToggle: () => void }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={lang === 'EN' ? 'Switch to Hindi' : 'Switch to English'}
      className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-[11px] font-bold text-slate-200 hover:bg-white/10"
    >
      <Languages className="h-3.5 w-3.5" aria-hidden="true" />
      {lang === 'EN' ? 'हिंदी' : 'English'}
    </button>
  );
}

// Promise a PDF only when the official link really is a PDF. Otherwise show
// the honest label so users know they are opening a notice page.
function isDirectPdfUrl(value?: string): boolean {
  if (!value) return false;
  try {
    const url = new URL(value);
    return /\.pdf$/i.test(decodeURIComponent(url.pathname));
  } catch {
    return /\.pdf(?:[?#]|$)/i.test(value);
  }
}

function officialDocumentLabel(notice: GovernmentNotice, lang: AppLanguage = 'EN'): string {
  return primaryLabel(resolveNoticeLinks(notice), lang === 'HI' ? 'hi' : 'en');
}

const MISSING = {
  en: 'Not mentioned in the official notice',
  hi: 'आधिकारिक सूचना में नहीं दिया गया है'
};

function dateOrMissing(value?: string, lang: AppLanguage = 'EN'): string {
  if (!value || Number.isNaN(new Date(value).getTime())) return tr(lang, MISSING.en, MISSING.hi);
  return formatDate(value, lang);
}

function valueOrMissing(value?: string, lang: AppLanguage = 'EN'): string {
  const text = String(value || '').trim();
  return text || tr(lang, MISSING.en, MISSING.hi);
}

export function slugifyPath(value: string): string {
  return String(value || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'india';
}

function isBuiltInNoticesSource(notice: GovernmentNotice): boolean {
  return /nta\.ac\.in|ssc\.gov\.in|national testing agency|staff selection commission/i
    .test(`${notice.sourceUrl || ''} ${notice.sourceName || ''}`);
}

function categorizeText(text: string, fallback: NoticeCategory): NoticeCategory {
  const value = text.toLowerCase();
  if (!value) return fallback;
  if (/\b(result|results|merit list|final answer key|answer key|score ?card|cut ?off|marks)\b/.test(value)) return 'result';
  if (/\b(admit card|admission certificate|hall ticket|exam city|city of examination|intimation slip|exam centre|exam center)\b/.test(value)) return 'admit-card';
  if (/\b(recruitment|recruitments|vacanc(?:y|ies)|bharti|posts?|online application|apply online|engagement|contractual|deputation|outsourc(?:ed|ing)?)\b/.test(value)) return 'job';
  if (/\b(scholarship|scholarships|fellowship)\b/.test(value)) return 'scholarship';
  if (/\b(admission|admissions|counseling|counselling|entrance)\b/.test(value)) return 'admission';
  return fallback;
}

// NTA/SSC boards publish jobs, results and admit cards under one feed, so the
// card category is read from the notice wording. Other sources keep the
// category their administrator chose.
function displayCategory(notice: GovernmentNotice): NoticeCategory {
  if (!isBuiltInNoticesSource(notice)) return notice.category;
  return categorizeText(`${notice.title || ''} ${notice.description || ''}`, notice.category);
}

export function noticeDetailPath(notice: GovernmentNotice): string {
  return `/jobs/${categoryMeta(displayCategory(notice)).slug}/${slugifyPath(notice.state)}/${encodeURIComponent(notice.slug)}`;
}

function formatDate(value?: string, lang: AppLanguage = 'EN'): string {
  if (!value) return tr(lang, 'Check official notice', 'आधिकारिक सूचना देखें');
  return new Date(value).toLocaleDateString(lang === 'HI' ? 'hi-IN' : 'en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kolkata'
  });
}

function daysLeft(value?: string, lang: AppLanguage = 'EN'): string {
  if (!value) return '';
  const end = new Date(value).getTime();
  if (Number.isNaN(end)) return '';
  const days = Math.ceil((end - Date.now()) / 86_400_000);
  if (days < 0) return tr(lang, 'Expired', 'समाप्त');
  if (days === 0) return tr(lang, 'Last day today', 'आज अंतिम दिन');
  return lang === 'HI' ? `${days} दिन बाकी` : `${days} day${days === 1 ? '' : 's'} left`;
}

// Share our own notice page (not the raw PDF) so the other person also sees
// the dates, eligibility summary and official links.
function ShareNoticeButton({ notice, large = false, lang = 'EN' }: { notice: GovernmentNotice; large?: boolean; lang?: AppLanguage }) {
  const [copied, setCopied] = useState(false);
  const url = `${window.location.origin}${noticeDetailPath(notice)}`;
  const shareTitle = noticeTitle(notice, lang);

  const handleShare = async () => {
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({ title: shareTitle, text: shareTitle, url });
      } catch {
        // User cancelled the native share sheet — nothing else to do.
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      window.open(`https://wa.me/?text=${encodeURIComponent(`${shareTitle} ${url}`)}`, '_blank', 'noopener,noreferrer');
    }
  };

  const size = large
    ? 'px-5 py-3 text-sm rounded-xl'
    : 'px-3 py-2 text-[11px] rounded-lg';

  return (
    <button
      type="button"
      onClick={handleShare}
      className={`inline-flex items-center gap-1 border border-white/10 font-bold text-slate-300 hover:bg-white/5 ${size}`}
      aria-label="Share this notice"
    >
      {copied ? 'Link copied' : 'Share'} <Share2 className={large ? 'h-4 w-4' : 'h-3 w-3'} aria-hidden="true" />
    </button>
  );
}

async function requestNoticeList(query: URLSearchParams): Promise<NoticeListResponse> {
  const suffix = query.toString();
  const response = await fetchWithRetry(`/api/public/notices${suffix ? `?${suffix}` : ''}`);
  const data = await parseJsonResponse(response);
  if (!response.ok || !data.success) {
    throw new Error(data.error || 'Could not load government updates.');
  }
  return {
    notices: Array.isArray(data.notices)
      ? data.notices
          .filter((notice: GovernmentNotice) => !isBlockedNotice(notice) && !isStaleNotice(notice))
          .map((notice: GovernmentNotice) => ({ ...notice, state: canonicalState(notice.state) }))
      : [],
    states: Array.from(new Set([
      ...STATES_AND_UTS,
      ...(Array.isArray(data.states) ? data.states.map(canonicalState) : [])
    ])).filter((state: string) => state !== 'All India').sort((a: string, b: string) => a.localeCompare(b))
  };
}

function NoticeCard({ notice, lang }: { notice: GovernmentNotice; lang: AppLanguage }) {
  const left = daysLeft(notice.lastDate, lang);
  const category = displayCategory(notice);
  const samvida = isSamvidaNotice(notice);
  const description = noticeDescription(notice, lang);
  return (
    <article className="flex h-full flex-col rounded-2xl border border-cyan-400/15 bg-slate-950/70 p-4 shadow-lg shadow-black/20">
      <div className="mb-3 flex flex-wrap items-center gap-2 text-[10px] font-bold uppercase tracking-wide">
        <span className="rounded-full border border-cyan-300/20 bg-cyan-300/10 px-2.5 py-1 text-cyan-200">
          {noticeCategoryLabel(category, lang)}
        </span>
        {samvida && (
          <span className="rounded-full border border-violet-300/20 bg-violet-300/10 px-2.5 py-1 text-violet-200">
            {tr(lang, 'Samvida', 'संविदा')}
          </span>
        )}
        <span className="inline-flex items-center gap-1 text-slate-400">
          <MapPin className="h-3 w-3" aria-hidden="true" /> {notice.state}
        </span>
      </div>
      <h3 className="text-sm font-extrabold leading-snug text-white">{noticeTitle(notice, lang)}</h3>
      <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-slate-400">
        {description || tr(
          lang,
          `Read the official ${categoryLabels[category].toLowerCase()} notice for complete details.`,
          'पूरी जानकारी के लिए आधिकारिक सूचना पढ़ें।'
        )}
      </p>
      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[11px] font-semibold">
        {notice.vacancyCount ? <span className="text-emerald-200">{tr(lang, 'Total posts', 'कुल पद')}: {notice.vacancyCount.toLocaleString('en-IN')}</span> : null}
        <span className="flex items-center gap-1.5 text-amber-200">
          <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
          {tr(lang, 'Last date', 'अंतिम तारीख')}: {formatDate(notice.lastDate, lang)}
        </span>
        {left && <span className="text-slate-400">{left}</span>}
      </div>
      <p className="mt-1 text-[10px] text-slate-500">{tr(lang, 'Source', 'स्रोत')}: {notice.sourceName}</p>
      <div className="mt-auto flex flex-wrap gap-2 pt-4">
        <a
          href={noticeDetailPath(notice)}
          className="inline-flex items-center gap-1 rounded-lg bg-cyan-500/15 px-3 py-2 text-[11px] font-bold text-cyan-100 hover:bg-cyan-500/25"
        >
          {tr(lang, 'View details', 'पूरी जानकारी')} <ArrowRight className="h-3 w-3" aria-hidden="true" />
        </a>
        {(() => { const l = resolveNoticeLinks(notice); return (
          <a
            href={l.primaryUrl || notice.applyUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-3 py-2 text-[11px] font-bold text-slate-300 hover:bg-white/5"
          >
            {officialDocumentLabel(notice, lang)} <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </a>
        ); })()}
        <ShareNoticeButton notice={notice} lang={lang} />
        {notice.syllabusUrl && (
          <a
            href={notice.syllabusUrl}
            className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-3 py-2 text-[11px] font-bold text-slate-300 hover:bg-white/5"
          >
            {tr(lang, 'Official Syllabus', 'आधिकारिक सिलेबस')} <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </a>
        )}
      </div>
    </article>
  );
}

// Home cards open the full exported fillupo section for that category, not the
// old server-notice listing. `exam` opens the answer-key + syllabus material.
const HOME_CARD_PATH: Record<NoticeCategory, string> = {
  job: '/samvida-jobs',
  result: '/results-merit',
  'admit-card': '/admit-card',
  exam: '/answer-keys',
  admission: '/admissions',
  scholarship: '/scholarships'
};

function CategoryHomeCard({ meta, notice, lang }: { meta: CategoryMeta; notice?: GovernmentNotice; lang: AppLanguage }) {
  return (
    <a
      href={HOME_CARD_PATH[meta.key]}
      className="group flex h-full min-h-[150px] flex-col rounded-2xl border border-cyan-400/15 bg-slate-950/70 p-4 shadow-lg shadow-black/20 transition hover:border-cyan-300/40 hover:bg-slate-900"
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="text-[10px] font-black uppercase tracking-[0.16em] text-cyan-300">{lang === 'HI' ? meta.shortHi : meta.short}</span>
        <ArrowRight className="h-4 w-4 text-slate-500 transition group-hover:text-cyan-300" aria-hidden="true" />
      </div>
      <h3 className="text-sm font-extrabold leading-snug text-white">
        {notice ? noticeTitle(notice, lang) : (lang === 'HI' ? meta.titleHi : meta.title)}
      </h3>
      {notice ? (
        <>
          <p className="mt-2 text-[11px] text-slate-400">
            <MapPin className="mr-1 inline h-3 w-3" aria-hidden="true" />{notice.state}
          </p>
          <div className="mt-1 flex flex-wrap gap-x-3 text-[11px] font-semibold">
            {notice.vacancyCount ? <span className="text-emerald-200">{notice.vacancyCount.toLocaleString('en-IN')} {tr(lang, 'posts', 'पद')}</span> : null}
            <span className="text-amber-200">{tr(lang, 'Last date', 'अंतिम तारीख')}: {formatDate(notice.lastDate, lang)}</span>
          </div>
        </>
      ) : (
        <p className="mt-2 text-[11px] text-slate-500">{lang === 'HI' ? meta.blurbHi : meta.blurb}</p>
      )}
      <span className="mt-auto pt-3 text-[11px] font-bold text-cyan-200">
        {tr(lang, `View all ${meta.short.toLowerCase()}`, `सभी ${meta.shortHi} देखें`)} →
      </span>
    </a>
  );
}

const HOME_NOTICES_CACHE_KEY = 'fillupo_home_notices_v1';

function readCachedHomeNotices(): Map<NoticeCategory, GovernmentNotice> {
  if (typeof window === 'undefined') return new Map();
  try {
    const raw = window.localStorage.getItem(HOME_NOTICES_CACHE_KEY);
    if (!raw) return new Map();
    const parsed = JSON.parse(raw) as Record<string, GovernmentNotice>;
    const map = new Map<NoticeCategory, GovernmentNotice>();
    for (const meta of CATEGORY_META) {
      const notice = parsed?.[meta.key];
      if (notice && typeof notice === 'object' && !isBlockedNotice(notice) && !isStaleNotice(notice)) {
        map.set(meta.key, notice as GovernmentNotice);
      }
    }
    return map;
  } catch {
    return new Map();
  }
}

function writeCachedHomeNotices(map: Map<NoticeCategory, GovernmentNotice>) {
  if (typeof window === 'undefined') return;
  try {
    const obj: Record<string, GovernmentNotice> = {};
    for (const [key, value] of map.entries()) obj[key] = value;
    window.localStorage.setItem(HOME_NOTICES_CACHE_KEY, JSON.stringify(obj));
  } catch {
    // ignore storage quota/private mode
  }
}

export function GovernmentNoticesSection() {
  const [lang] = useNoticeLanguage();
  const [latest, setLatest] = useState<Map<NoticeCategory, GovernmentNotice>>(() => readCachedHomeNotices());
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(() => readCachedHomeNotices().size === 0);

  useEffect(() => {
    let active = true;

    const load = async () => {
      // Single lightweight request. Server already returns newest-first notices.
      // Picking first notice per category avoids 7 requests and Render cold-start wait.
      const result = await requestNoticeList(new URLSearchParams({ limit: '120' }));
      const map = new Map<NoticeCategory, GovernmentNotice>();
      for (const notice of result.notices.filter(isCleanNotice)) {
        const category = displayCategory(notice);
        if (!map.has(category)) map.set(category, notice);
      }
      if (active && map.size > 0) {
        setLatest(map);
        writeCachedHomeNotices(map);
      }
    };

    const run = () => {
      void load()
        .catch(cause => {
          console.error('Could not load government updates:', cause);
          // Keep cached content visible; only show error when there is nothing to show.
          if (active) setError(cause instanceof Error ? cause.message : 'Could not load government updates.');
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    };

    // Defer network work so first paint/input is not blocked on Render cold start.
    const w = window as any;
    const idle = typeof w.requestIdleCallback === 'function'
      ? w.requestIdleCallback(run, { timeout: 1500 })
      : window.setTimeout(run, 300);
    return () => {
      active = false;
      if (typeof w.cancelIdleCallback === 'function') w.cancelIdleCallback(idle);
      else window.clearTimeout(idle);
    };
  }, []);

  const latestByCategory = latest;

  return (
    <section className="my-8 rounded-3xl border border-cyan-400/20 bg-gradient-to-br from-slate-900 via-[#0b1524] to-slate-950 p-4 shadow-2xl sm:p-6 min-h-[320px]">
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[10px] font-black uppercase tracking-[0.18em] text-cyan-300">{tr(lang, 'Official-source updates', 'आधिकारिक स्रोत से अपडेट')}</p>
          <h2 className="mt-1 text-xl font-black text-white sm:text-2xl">{tr(lang, 'Government Jobs, Result & Admit Card', 'सरकारी नौकरी, रिजल्ट और एडमिट कार्ड')}</h2>
          <p className="mt-1 max-w-2xl text-xs leading-relaxed text-slate-400">
            {tr(
              lang,
              'Vacancy, result, admit card, exam, admission and scholarship — all in one place. Every notice links to its official source.',
              'वैकेंसी, रिजल्ट, एडमिट कार्ड, परीक्षा, एडमिशन और स्कॉलरशिप — सब एक जगह। हर सूचना का लिंक आधिकारिक स्रोत पर जाता है।'
            )}
          </p>
        </div>
        <div className="flex flex-wrap gap-2 self-start sm:self-auto">
          <a href="/samvida-jobs" className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-violet-300/20 bg-violet-300/10 px-4 py-2.5 text-xs font-bold text-violet-100 hover:bg-violet-300/20">
            {tr(lang, 'Samvida Jobs', 'संविदा जॉब्स')}
          </a>
          <a href="/updates" className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-cyan-300/20 bg-cyan-300/10 px-4 py-2.5 text-xs font-bold text-cyan-100 hover:bg-cyan-300/20">
            {tr(lang, 'All Updates', 'सभी अपडेट')} <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>
      </div>
      {error && latestByCategory.size === 0 ? (
        <p role="alert" className="mb-3 rounded-xl border border-rose-400/20 bg-rose-400/5 p-3 text-xs text-rose-200">{error}</p>
      ) : null}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {CATEGORY_META.map(meta => (
          <CategoryHomeCard key={meta.key} meta={meta} notice={latestByCategory.get(meta.key)} lang={lang} />
        ))}
      </div>
      {loading && latestByCategory.size === 0 ? (
        <p className="mt-3 text-[11px] text-slate-500">{tr(lang, 'Fresh updates loading…', 'नई अपडेट लोड हो रही हैं…')}</p>
      ) : null}
    </section>
  );
}

function filterByPath(notices: GovernmentNotice[], categorySlug: string, stateSlug: string): GovernmentNotice[] {
  return notices.filter(notice => {
    if (categorySlug === SAMVIDA_META.slug) {
      if (!isSamvidaNotice(notice)) return false;
    } else if (categorySlug && categoryMeta(displayCategory(notice)).slug !== categorySlug) {
      return false;
    }
    if (stateSlug && slugifyPath(notice.state) !== stateSlug) return false;
    return true;
  });
}

function GovernmentUpdatesListing({ categorySlug = '', stateSlug = '' }: { categorySlug?: string; stateSlug?: string }) {
  const [lang, toggleLang] = useNoticeLanguage();
  const [allNotices, setAllNotices] = useState<GovernmentNotice[]>([]);
  const [states, setStates] = useState<string[]>([]);
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    requestNoticeList(new URLSearchParams({ limit: '1000' }))
      .then(result => {
        if (!active) return;
        setAllNotices(result.notices);
        setStates(result.states);
      })
      .catch(cause => {
        console.error('Could not load government updates:', cause);
        if (active) setError(cause instanceof Error ? cause.message : 'Could not load government updates.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const notices = useMemo(() => {
    const needle = search.toLowerCase();
    const filtered = filterByPath(allNotices, categorySlug, stateSlug)
      .filter(notice => !needle
        || notice.title.toLowerCase().includes(needle)
        || String(notice.titleHi || '').toLowerCase().includes(needle));
    return filtered;
  }, [allNotices, categorySlug, stateSlug, search]);

  const activeCategory = categorySlug === SAMVIDA_META.slug
    ? SAMVIDA_META
    : CATEGORY_META.find(meta => meta.slug === categorySlug);
  const activeState = states.find(state => slugifyPath(state) === stateSlug);
  const titleOf = (meta: CategoryMeta | typeof SAMVIDA_META) => (lang === 'HI' ? meta.titleHi : meta.title);
  const shortOf = (meta: CategoryMeta | typeof SAMVIDA_META) => (lang === 'HI' ? meta.shortHi : meta.short);
  const heading = activeCategory
    ? `${titleOf(activeCategory)}${activeState ? ` – ${activeState}` : ''}`
    : activeState
      ? `${activeState} ${tr(lang, 'Government Jobs, Result & Admit Card', 'सरकारी नौकरी, रिजल्ट और एडमिट कार्ड')}`
      : tr(lang, 'Government Jobs, Result & Admit Card', 'सरकारी नौकरी, रिजल्ट और एडमिट कार्ड');

  return (
    <main className="min-h-screen bg-[#050914] px-4 py-8 text-white sm:py-12">
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex items-center justify-between gap-3">
          <a href="/" className="text-xs font-bold text-cyan-300 hover:text-white">← {tr(lang, 'Back to Fillupo', 'फिलअपो पर वापस')}</a>
          <LanguageSwitch lang={lang} onToggle={toggleLang} />
        </div>
        <header className="rounded-3xl border border-cyan-400/20 bg-gradient-to-br from-slate-900 to-slate-950 p-5 sm:p-8">
          <p className="text-[10px] font-black uppercase tracking-[0.18em] text-cyan-300">{tr(lang, 'Official-source updates', 'आधिकारिक स्रोत से अपडेट')}</p>
          <h1 className="mt-2 text-2xl font-black sm:text-4xl">{heading}</h1>
          <p className="mt-3 max-w-3xl text-sm leading-relaxed text-slate-400">
            {tr(
              lang,
              'Latest vacancy, result, admit card, exam, admission and scholarship updates. Confirm dates, eligibility and apply links on the official notice.',
              'वैकेंसी, रिजल्ट, एडमिट कार्ड, परीक्षा, एडमिशन और स्कॉलरशिप की नई जानकारी। तारीख, योग्यता और आवेदन लिंक आधिकारिक सूचना पर जाँचें।'
            )}
          </p>
        </header>
        <nav className="flex flex-wrap gap-2">
          <a href="/jobs" className={`rounded-full border px-3 py-1.5 text-xs font-bold ${!categorySlug ? 'border-cyan-300/40 bg-cyan-300/10 text-cyan-100' : 'border-white/10 text-slate-300'}`}>{tr(lang, 'All', 'सभी')}</a>
          {CATEGORY_META.map(meta => (
            <a
              key={meta.key}
              href={`/jobs/${meta.slug}${stateSlug ? `/${stateSlug}` : ''}`}
              className={`rounded-full border px-3 py-1.5 text-xs font-bold ${categorySlug === meta.slug ? 'border-cyan-300/40 bg-cyan-300/10 text-cyan-100' : 'border-white/10 text-slate-300'}`}
            >
              {shortOf(meta)}
            </a>
          ))}
          <a
            href={`/jobs/${SAMVIDA_META.slug}${stateSlug ? `/${stateSlug}` : ''}`}
            className={`rounded-full border px-3 py-1.5 text-xs font-bold ${categorySlug === SAMVIDA_META.slug ? 'border-violet-300/40 bg-violet-300/10 text-violet-100' : 'border-white/10 text-slate-300'}`}
          >
            {shortOf(SAMVIDA_META)}
          </a>
        </nav>
        <form
          className="grid gap-3 rounded-2xl border border-white/10 bg-slate-900/70 p-4 sm:grid-cols-[1fr_1fr_2fr_auto]"
          onSubmit={event => {
            event.preventDefault();
            setSearch(query.trim());
          }}
        >
          <select
            aria-label={tr(lang, 'Filter by category', 'श्रेणी से छाँटें')}
            value={categorySlug}
            onChange={event => { window.location.href = `/jobs${event.target.value ? `/${event.target.value}` : ''}${stateSlug ? `/${stateSlug}` : ''}`; }}
            className="h-11 rounded-xl border border-white/10 bg-slate-950 px-3 text-xs text-white"
          >
            <option value="">{tr(lang, 'All categories', 'सभी श्रेणियाँ')}</option>
            {CATEGORY_META.map(meta => <option key={meta.key} value={meta.slug}>{titleOf(meta)}</option>)}
            <option value={SAMVIDA_META.slug}>{titleOf(SAMVIDA_META)}</option>
          </select>
          <select
            aria-label={tr(lang, 'Filter by state', 'राज्य से छाँटें')}
            value={stateSlug}
            onChange={event => { window.location.href = `/jobs${categorySlug ? `/${categorySlug}` : ''}${event.target.value ? `/${event.target.value}` : ''}`; }}
            className="h-11 rounded-xl border border-white/10 bg-slate-950 px-3 text-xs text-white"
          >
            <option value="">{tr(lang, 'All states / India', 'सभी राज्य / भारत')}</option>
            {states.map(item => <option key={item} value={slugifyPath(item)}>{item}</option>)}
          </select>
          <input aria-label={tr(lang, 'Search notices', 'सूचना खोजें')} value={query} onChange={event => setQuery(event.target.value)} placeholder={tr(lang, 'Search title…', 'शीर्षक खोजें…')} className="h-11 rounded-xl border border-white/10 bg-slate-950 px-3 text-xs text-white outline-none focus:border-cyan-400/60" />
          <button type="submit" className="h-11 rounded-xl bg-cyan-600 px-5 text-xs font-bold hover:bg-cyan-500">{tr(lang, 'Search', 'खोजें')}</button>
        </form>
        {loading ? <p role="status" className="text-sm text-slate-400">{tr(lang, 'Loading notices…', 'सूचनाएँ लोड हो रही हैं…')}</p>
          : error ? <p role="alert" className="rounded-xl border border-rose-400/20 bg-rose-400/5 p-4 text-sm text-rose-200">{error}</p>
            : notices.length ? <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{notices.map(notice => <NoticeCard key={notice.id} notice={notice} lang={lang} />)}</div>
              : <p className="rounded-2xl border border-white/10 bg-slate-900/70 p-6 text-sm text-slate-400">{tr(lang, 'No active notice in this category/state right now. New notices appear here automatically.', 'इस श्रेणी/राज्य में अभी कोई सक्रिय सूचना नहीं है। नई सूचना आते ही यहाँ अपने आप दिखेगी।')}</p>}
        <p className="text-center text-[11px] text-slate-500">{tr(lang, 'Notices are collected from official feeds. Pages leave the active list automatically after the deadline.', 'सूचनाएँ आधिकारिक फीड से ली जाती हैं। अंतिम तारीख के बाद पेज अपने आप सक्रिय सूची से हट जाता है।')}</p>
      </div>
    </main>
  );
}

function GovernmentNoticeDetail({ slug }: { slug: string }) {
  const [lang, toggleLang] = useNoticeLanguage();
  const [notice, setNotice] = useState<GovernmentNotice | null>(null);
  const [expired, setExpired] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    // Removed notices stay hidden even for people who still have the old link.
    if (isBlockedNotice({ slug })) {
      setExpired(true);
      return;
    }
    let active = true;
    fetchWithRetry(`/api/public/notices/${encodeURIComponent(slug)}`)
      .then(async response => {
        const data = await parseJsonResponse(response);
        if (response.status === 410 || data.expired) {
          if (active) setExpired(true);
          return;
        }
        if (!response.ok || !data.success) throw new Error(data.error || 'Could not load this notice.');
        if (isStaleNotice(data.notice)) {
          if (active) setExpired(true);
          return;
        }
        if (active) setNotice(data.notice as GovernmentNotice);
      })
      .catch(cause => {
        console.error('Could not load government notice:', cause);
        if (active) setError(cause instanceof Error ? cause.message : 'Could not load this notice.');
      });
    return () => { active = false; };
  }, [slug]);

  if (expired) {
    return <main className="min-h-screen bg-[#050914] px-4 py-16 text-white"><div className="mx-auto max-w-2xl rounded-3xl border border-amber-400/20 bg-slate-900 p-6 text-center"><h1 className="text-2xl font-black">{tr(lang, 'This notice has expired', 'यह सूचना समाप्त हो चुकी है')}</h1><p className="mt-3 text-sm text-slate-400">{tr(lang, 'The application deadline for this notice has passed, so the page has been removed from the active list.', 'इस सूचना की आवेदन तारीख निकल चुकी है, इसलिए पेज सक्रिय सूची से हटा दिया गया है।')}</p><a href="/jobs" className="mt-6 inline-flex rounded-xl bg-cyan-600 px-4 py-3 text-sm font-bold">{tr(lang, 'Browse current updates', 'नए अपडेट देखें')}</a></div></main>;
  }
  if (error) {
    return <main className="min-h-screen bg-[#050914] px-4 py-16 text-white"><div role="alert" className="mx-auto max-w-2xl rounded-2xl border border-rose-400/20 bg-rose-400/5 p-5 text-sm text-rose-200">{error}<p className="mt-4"><a href="/jobs" className="font-bold text-cyan-300">{tr(lang, 'Browse all updates', 'सभी अपडेट देखें')}</a></p></div></main>;
  }
  if (!notice) {
    return <main className="min-h-screen bg-[#050914] px-4 py-16 text-white"><p role="status" className="mx-auto max-w-2xl text-sm text-slate-400">{tr(lang, 'Loading official notice…', 'आधिकारिक सूचना लोड हो रही है…')}</p></main>;
  }
  const category = displayCategory(notice);
  const description = noticeDescription(notice, lang);
  return (
    <main className="min-h-screen bg-[#050914] px-4 py-8 text-white sm:py-12">
      <article className="mx-auto max-w-3xl space-y-5">
        <div className="flex items-center justify-between gap-3">
          <a href={`/jobs/${categoryMeta(category).slug}`} className="text-xs font-bold text-cyan-300 hover:text-white">← {tr(lang, `All ${categoryMeta(category).short}`, `सभी ${categoryMeta(category).shortHi}`)}</a>
          <LanguageSwitch lang={lang} onToggle={toggleLang} />
        </div>
        <header className="rounded-3xl border border-cyan-400/20 bg-gradient-to-br from-slate-900 to-slate-950 p-5 sm:p-8">
          <p className="text-xs font-black uppercase tracking-wide text-cyan-300">{noticeCategoryLabel(category, lang)} · {notice.state}</p>
          <h1 className="mt-3 text-2xl font-black leading-tight sm:text-4xl">{noticeTitle(notice, lang)}</h1>
          {description && <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-slate-300">{description}</p>}
        </header>
        <section className="rounded-2xl border border-white/10 bg-slate-900/70 p-5">
          <h2 className="text-sm font-black">{tr(lang, 'At a glance', 'एक नज़र में')}</h2>
          <dl className="mt-3 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-[minmax(0,10rem)_1fr]">
            <dt className="text-slate-400">{tr(lang, 'Post name', 'पद का नाम')}</dt><dd className="text-white">{noticeTitle(notice, lang)}</dd>
            <dt className="text-slate-400">{tr(lang, 'Department', 'विभाग')}</dt><dd className="text-white">{notice.sourceName}</dd>
            <dt className="text-slate-400">{tr(lang, 'State', 'राज्य')}</dt><dd className="text-white">{notice.state}</dd>
            <dt className="text-slate-400">{tr(lang, 'Category', 'श्रेणी')}</dt><dd className="text-white">{noticeCategoryLabel(category, lang)}</dd>
            <dt className="text-slate-400">{tr(lang, 'Total vacancies', 'कुल रिक्तियाँ')}</dt><dd className={notice.vacancyCount ? 'font-semibold text-emerald-200' : 'text-slate-400'}>{notice.vacancyCount ? notice.vacancyCount.toLocaleString('en-IN') : tr(lang, MISSING.en, MISSING.hi)}</dd>
            <dt className="text-slate-400">{tr(lang, 'Qualification', 'योग्यता')}</dt><dd className="text-white">{valueOrMissing(notice.qualification, lang)}</dd>
            <dt className="text-slate-400">{tr(lang, 'Age limit', 'आयु सीमा')}</dt><dd className="text-white">{valueOrMissing(notice.ageLimit, lang)}</dd>
            <dt className="text-slate-400">{tr(lang, 'Application fee', 'आवेदन शुल्क')}</dt><dd className="text-white">{valueOrMissing(notice.applicationFee, lang)}</dd>
            <dt className="text-slate-400">{tr(lang, 'Application start', 'आवेदन शुरू')}</dt><dd className="text-white">{dateOrMissing(notice.applicationStartDate, lang)}</dd>
            <dt className="text-slate-400">{tr(lang, 'Last date', 'अंतिम तारीख')}</dt><dd className="flex items-center gap-2 font-semibold text-amber-200"><CalendarDays className="h-4 w-4" aria-hidden="true" /> {dateOrMissing(notice.lastDate, lang)}</dd>
            <dt className="text-slate-400">{tr(lang, 'Apply online', 'ऑनलाइन आवेदन')}</dt><dd>{(() => { const l=resolveNoticeLinks(notice); const u=l.applyUrl||notice.applicationUrl; return u ? <a href={u} target="_blank" rel="noopener noreferrer" className="font-bold text-cyan-300 hover:text-cyan-100">{tr(lang, 'Open official application', 'आधिकारिक आवेदन खोलें')}</a> : <span className="text-slate-400">{tr(lang, MISSING.en, MISSING.hi)}</span>; })()}</dd>
            <dt className="text-slate-400">{tr(lang, 'Syllabus', 'सिलेबस')}</dt><dd>{notice.syllabusUrl ? <a href={notice.syllabusUrl} className="font-bold text-cyan-300 hover:text-cyan-100">{tr(lang, 'Official syllabus / guidelines', 'आधिकारिक सिलेबस / दिशानिर्देश')}</a> : <span className="text-slate-400">{tr(lang, MISSING.en, MISSING.hi)}</span>}</dd>
            <dt className="text-slate-400">{tr(lang, 'Official website', 'आधिकारिक वेबसाइट')}</dt><dd><a href={notice.websiteUrl || officialHomepage(notice.sourceUrl)} className="break-all font-bold text-cyan-300 hover:text-cyan-100">{notice.websiteUrl || officialHomepage(notice.sourceUrl)}</a></dd>
            <dt className="text-slate-400">{tr(lang, 'Last checked', 'अंतिम जाँच')}</dt><dd className="text-slate-300">{dateOrMissing(notice.updatedAt || notice.publishedAt, lang)}</dd>
          </dl>
          <p className="mt-4 text-xs leading-relaxed text-slate-400">
            {tr(
              lang,
              'Fields marked “Not mentioned in the official notice” were not published in the source. The official document is the final authority for eligibility, syllabus, fee and corrections.',
              '“आधिकारिक सूचना में नहीं दिया गया है” वाले फ़ील्ड स्रोत में नहीं छपे थे। योग्यता, सिलेबस, शुल्क और सुधार के लिए आधिकारिक दस्तावेज़ ही अंतिम प्रमाण है।'
            )}
          </p>
        </section>
        <div className="flex flex-wrap gap-3">
          {(() => { const l = resolveNoticeLinks(notice); const primary = l.primaryUrl || notice.applyUrl; const secondary = l.secondaryApplyUrl; return (<>
          <a href={primary} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-xl bg-cyan-600 px-5 py-3 text-sm font-extrabold hover:bg-cyan-500">{officialDocumentLabel(notice, lang)} <ExternalLink className="h-4 w-4" aria-hidden="true" /></a>
          <ShareNoticeButton notice={notice} large lang={lang} />
          {secondary && <a href={secondary} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-extrabold hover:bg-emerald-500">{tr(lang, 'Official Apply / Login', 'आधिकारिक आवेदन / लॉगिन')} <ExternalLink className="h-4 w-4" aria-hidden="true" /></a>}
          {notice.syllabusUrl && <a href={notice.syllabusUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-5 py-3 text-sm font-bold text-slate-200 hover:bg-white/5">{tr(lang, 'Official Syllabus', 'आधिकारिक सिलेबस')} <ExternalLink className="h-4 w-4" aria-hidden="true" /></a>}
          <a href={l.websiteUrl || notice.websiteUrl || officialHomepage(notice.sourceUrl)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-5 py-3 text-sm font-bold text-slate-200 hover:bg-white/5">{tr(lang, 'Official Website', 'आधिकारिक वेबसाइट')}</a>
          </>); })()}
        </div>
        <p className="text-xs leading-relaxed text-slate-500">
          {tr(
            lang,
            'The official notice is the final source for eligibility, syllabus, deadline and corrections. The browser back button returns to this page after opening the official link.',
            'योग्यता, सिलेबस, अंतिम तारीख और सुधार के लिए आधिकारिक सूचना ही अंतिम स्रोत है। आधिकारिक लिंक खोलने के बाद ब्राउज़र का बैक बटन इस पेज पर वापस लाएगा।'
          )}
        </p>
      </article>
    </main>
  );
}

export function GovernmentUpdatesRoute() {
  const path = window.location.pathname.replace(/\/+$/, '');

  const jobsDetail = path.match(/^\/(?:en\/)?jobs\/([^/]+)\/([^/]+)\/([^/]+)$/);
  if (jobsDetail) {
    return <GovernmentNoticeDetail slug={decodeURIComponent(jobsDetail[3])} />;
  }

  const updatesDetail = path.match(/^\/(?:en\/)?updates\/([^/]+)$/);
  if (updatesDetail) {
    return <GovernmentNoticeDetail slug={decodeURIComponent(updatesDetail[1])} />;
  }

  const jobsPath = path.match(/^\/(?:en\/)?jobs(?:\/(.*))?$/);
  if (jobsPath) {
    const segments = (jobsPath[1] || '').split('/').filter(Boolean);
    const categorySlug = segments[0] === SAMVIDA_META.slug
      ? SAMVIDA_META.slug
      : CATEGORY_META.find(meta => meta.slug === segments[0])?.slug || '';
    const stateSlug = categorySlug ? (segments[1] || '') : (segments[0] || '');
    return <GovernmentUpdatesListing categorySlug={categorySlug} stateSlug={stateSlug} />;
  }

  return <GovernmentUpdatesListing />;
}
