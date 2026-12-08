import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, CalendarDays, ExternalLink, MapPin, RefreshCw, Share2 } from 'lucide-react';
import { fetchWithRetry, parseJsonResponse } from '../services/apiClient';

type NoticeCategory = 'job' | 'result' | 'admit-card' | 'exam' | 'admission' | 'scholarship';

interface GovernmentNotice {
  id: string;
  slug: string;
  title: string;
  description: string;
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
  short: string;
  blurb: string;
}

// One home-screen card per category. The order here is the order on the page.
const CATEGORY_META: CategoryMeta[] = [
  { key: 'job', slug: 'vacancy', title: 'Vacancy / Sarkari Naukri', short: 'Vacancy', blurb: 'Latest government job openings' },
  { key: 'result', slug: 'result', title: 'Sarkari Result', short: 'Result', blurb: 'Latest government exam results' },
  { key: 'admit-card', slug: 'admit-card', title: 'Admit Card', short: 'Admit Card', blurb: 'Download exam admit cards' },
  { key: 'exam', slug: 'exam', title: 'Exam', short: 'Exam', blurb: 'Exam notifications and updates' },
  { key: 'admission', slug: 'admission', title: 'Admission', short: 'Admission', blurb: 'Admission notifications' },
  { key: 'scholarship', slug: 'scholarship', title: 'Scholarship', short: 'Scholarship', blurb: 'Scholarship and fellowship updates' }
];

const categoryLabels: Record<NoticeCategory, string> = {
  job: 'Government job',
  result: 'Sarkari result',
  'admit-card': 'Admit card',
  exam: 'Exam',
  admission: 'Admission',
  scholarship: 'Scholarship'
};

// Samvida is a cross-category tag, not a seventh home card.
const SAMVIDA_META = {
  key: 'samvida' as const,
  slug: 'samvida',
  title: 'Samvida / Contractual Jobs',
  short: 'Samvida',
  blurb: 'Contractual, deputation and outsourced government posts'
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

function officialDocumentLabel(notice: GovernmentNotice): string {
  return isDirectPdfUrl(notice.applyUrl || notice.sourceUrl) ? 'Open Official PDF' : 'Official Notice Page';
}

function dateOrMissing(value?: string): string {
  if (!value || Number.isNaN(new Date(value).getTime())) return 'Not mentioned in the official notice';
  return formatDate(value);
}

function valueOrMissing(value?: string): string {
  const text = String(value || '').trim();
  return text || 'Not mentioned in the official notice';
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

function formatDate(value?: string): string {
  if (!value) return 'Check official notice';
  return new Date(value).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kolkata'
  });
}

function daysLeft(value?: string): string {
  if (!value) return '';
  const end = new Date(value).getTime();
  if (Number.isNaN(end)) return '';
  const days = Math.ceil((end - Date.now()) / 86_400_000);
  if (days < 0) return 'Expired';
  if (days === 0) return 'Last day today';
  return `${days} day${days === 1 ? '' : 's'} left`;
}

// Share our own notice page (not the raw PDF) so the other person also sees
// the dates, eligibility summary and official links.
function ShareNoticeButton({ notice, large = false }: { notice: GovernmentNotice; large?: boolean }) {
  const [copied, setCopied] = useState(false);
  const url = `${window.location.origin}${noticeDetailPath(notice)}`;

  const handleShare = async () => {
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({ title: notice.title, text: notice.title, url });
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
      window.open(`https://wa.me/?text=${encodeURIComponent(`${notice.title} ${url}`)}`, '_blank', 'noopener,noreferrer');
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
    notices: Array.isArray(data.notices) ? data.notices : [],
    states: Array.isArray(data.states) ? data.states : []
  };
}

function NoticeCard({ notice }: { notice: GovernmentNotice }) {
  const left = daysLeft(notice.lastDate);
  const category = displayCategory(notice);
  const samvida = isSamvidaNotice(notice);
  return (
    <article className="flex h-full flex-col rounded-2xl border border-cyan-400/15 bg-slate-950/70 p-4 shadow-lg shadow-black/20">
      <div className="mb-3 flex flex-wrap items-center gap-2 text-[10px] font-bold uppercase tracking-wide">
        <span className="rounded-full border border-cyan-300/20 bg-cyan-300/10 px-2.5 py-1 text-cyan-200">
          {categoryLabels[category]}
        </span>
        {samvida && (
          <span className="rounded-full border border-violet-300/20 bg-violet-300/10 px-2.5 py-1 text-violet-200">
            Samvida
          </span>
        )}
        <span className="inline-flex items-center gap-1 text-slate-400">
          <MapPin className="h-3 w-3" aria-hidden="true" /> {notice.state}
        </span>
      </div>
      <h3 className="text-sm font-extrabold leading-snug text-white">{notice.title}</h3>
      <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-slate-400">
        {notice.description || `Read the official ${categoryLabels[category].toLowerCase()} notice for complete details.`}
      </p>
      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[11px] font-semibold">
        {notice.vacancyCount ? <span className="text-emerald-200">Total posts: {notice.vacancyCount.toLocaleString('en-IN')}</span> : null}
        <span className="flex items-center gap-1.5 text-amber-200">
          <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
          Last date: {formatDate(notice.lastDate)}
        </span>
        {left && <span className="text-slate-400">{left}</span>}
      </div>
      <p className="mt-1 text-[10px] text-slate-500">Source: {notice.sourceName}</p>
      <div className="mt-auto flex flex-wrap gap-2 pt-4">
        <a
          href={noticeDetailPath(notice)}
          className="inline-flex items-center gap-1 rounded-lg bg-cyan-500/15 px-3 py-2 text-[11px] font-bold text-cyan-100 hover:bg-cyan-500/25"
        >
          View details <ArrowRight className="h-3 w-3" aria-hidden="true" />
        </a>
        <a
          href={notice.applyUrl}
          className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-3 py-2 text-[11px] font-bold text-slate-300 hover:bg-white/5"
        >
          {officialDocumentLabel(notice)} <ExternalLink className="h-3 w-3" aria-hidden="true" />
        </a>
        <ShareNoticeButton notice={notice} />
        {notice.syllabusUrl && (
          <a
            href={notice.syllabusUrl}
            className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-3 py-2 text-[11px] font-bold text-slate-300 hover:bg-white/5"
          >
            Official Syllabus <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </a>
        )}
      </div>
    </article>
  );
}

function CategoryHomeCard({ meta, notice }: { meta: CategoryMeta; notice?: GovernmentNotice }) {
  return (
    <a
      href={`/jobs/${meta.slug}`}
      className="group flex h-full flex-col rounded-2xl border border-cyan-400/15 bg-slate-950/70 p-4 shadow-lg shadow-black/20 transition hover:border-cyan-300/40 hover:bg-slate-900"
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="text-[10px] font-black uppercase tracking-[0.16em] text-cyan-300">{meta.short}</span>
        <ArrowRight className="h-4 w-4 text-slate-500 transition group-hover:text-cyan-300" aria-hidden="true" />
      </div>
      <h3 className="text-sm font-extrabold leading-snug text-white">
        {notice ? notice.title : 'Abhi koi naya update nahi'}
      </h3>
      {notice ? (
        <>
          <p className="mt-2 text-[11px] text-slate-400">
            <MapPin className="mr-1 inline h-3 w-3" aria-hidden="true" />{notice.state}
          </p>
          <div className="mt-1 flex flex-wrap gap-x-3 text-[11px] font-semibold">
            {notice.vacancyCount ? <span className="text-emerald-200">{notice.vacancyCount.toLocaleString('en-IN')} posts</span> : null}
            <span className="text-amber-200">Last date: {formatDate(notice.lastDate)}</span>
          </div>
        </>
      ) : (
        <p className="mt-2 text-[11px] text-slate-500">{meta.blurb}</p>
      )}
      <span className="mt-auto pt-3 text-[11px] font-bold text-cyan-200">View all {meta.short.toLowerCase()} →</span>
    </a>
  );
}

export function GovernmentNoticesSection() {
  const [notices, setNotices] = useState<GovernmentNotice[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    requestNoticeList(new URLSearchParams({ limit: '300' }))
      .then(result => {
        if (active) setNotices(result.notices);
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

  // Latest active notice for each of the six categories.
  const latestByCategory = useMemo(() => {
    const map = new Map<NoticeCategory, GovernmentNotice>();
    for (const notice of notices) {
      const category = displayCategory(notice);
      if (!map.has(category)) map.set(category, notice);
    }
    return map;
  }, [notices]);

  return (
    <section className="my-8 rounded-3xl border border-cyan-400/20 bg-gradient-to-br from-slate-900 via-[#0b1524] to-slate-950 p-4 shadow-2xl sm:p-6">
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[10px] font-black uppercase tracking-[0.18em] text-cyan-300">Official-source updates</p>
          <h2 className="mt-1 text-xl font-black text-white sm:text-2xl">Government Jobs, Result &amp; Admit Card</h2>
          <p className="mt-1 max-w-2xl text-xs leading-relaxed text-slate-400">
            Vacancy, result, admit card, exam, admission aur scholarship — sab ek jagah. Har notice ka link official source par jata hai.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 self-start sm:self-auto">
          <a href="/jobs/samvida" className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-violet-300/20 bg-violet-300/10 px-4 py-2.5 text-xs font-bold text-violet-100 hover:bg-violet-300/20">
            Samvida Jobs
          </a>
          <a href="/jobs" className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-cyan-300/20 bg-cyan-300/10 px-4 py-2.5 text-xs font-bold text-cyan-100 hover:bg-cyan-300/20">
            All Updates <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>
      </div>
      {loading ? (
        <p role="status" className="flex items-center gap-2 py-5 text-xs text-slate-400">
          <RefreshCw className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> Loading official updates…
        </p>
      ) : error ? (
        <p role="alert" className="rounded-xl border border-rose-400/20 bg-rose-400/5 p-4 text-xs text-rose-200">{error}</p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {CATEGORY_META.map(meta => (
            <CategoryHomeCard key={meta.key} meta={meta} notice={latestByCategory.get(meta.key)} />
          ))}
        </div>
      )}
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
    const filtered = filterByPath(allNotices, categorySlug, stateSlug)
      .filter(notice => !search || notice.title.toLowerCase().includes(search.toLowerCase()));
    return filtered;
  }, [allNotices, categorySlug, stateSlug, search]);

  const activeCategory = categorySlug === SAMVIDA_META.slug
    ? SAMVIDA_META
    : CATEGORY_META.find(meta => meta.slug === categorySlug);
  const activeState = states.find(state => slugifyPath(state) === stateSlug);
  const heading = activeCategory
    ? `${activeCategory.title}${activeState ? ` – ${activeState}` : ''}`
    : activeState
      ? `${activeState} Government Jobs, Result & Admit Card`
      : 'Government Jobs, Result & Admit Card';

  return (
    <main className="min-h-screen bg-[#050914] px-4 py-8 text-white sm:py-12">
      <div className="mx-auto max-w-6xl space-y-6">
        <a href="/" className="text-xs font-bold text-cyan-300 hover:text-white">← Back to Fillupo</a>
        <header className="rounded-3xl border border-cyan-400/20 bg-gradient-to-br from-slate-900 to-slate-950 p-5 sm:p-8">
          <p className="text-[10px] font-black uppercase tracking-[0.18em] text-cyan-300">Official-source updates</p>
          <h1 className="mt-2 text-2xl font-black sm:text-4xl">{heading}</h1>
          <p className="mt-3 max-w-3xl text-sm leading-relaxed text-slate-400">
            Vacancy, result, admit card, exam, admission aur scholarship ki latest updates. Dates, eligibility aur apply link official notice par confirm karein.
          </p>
        </header>
        <nav className="flex flex-wrap gap-2">
          <a href="/jobs" className={`rounded-full border px-3 py-1.5 text-xs font-bold ${!categorySlug ? 'border-cyan-300/40 bg-cyan-300/10 text-cyan-100' : 'border-white/10 text-slate-300'}`}>All</a>
          {CATEGORY_META.map(meta => (
            <a
              key={meta.key}
              href={`/jobs/${meta.slug}${stateSlug ? `/${stateSlug}` : ''}`}
              className={`rounded-full border px-3 py-1.5 text-xs font-bold ${categorySlug === meta.slug ? 'border-cyan-300/40 bg-cyan-300/10 text-cyan-100' : 'border-white/10 text-slate-300'}`}
            >
              {meta.short}
            </a>
          ))}
          <a
            href={`/jobs/${SAMVIDA_META.slug}${stateSlug ? `/${stateSlug}` : ''}`}
            className={`rounded-full border px-3 py-1.5 text-xs font-bold ${categorySlug === SAMVIDA_META.slug ? 'border-violet-300/40 bg-violet-300/10 text-violet-100' : 'border-white/10 text-slate-300'}`}
          >
            {SAMVIDA_META.short}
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
            aria-label="Filter by category"
            value={categorySlug}
            onChange={event => { window.location.href = `/jobs${event.target.value ? `/${event.target.value}` : ''}${stateSlug ? `/${stateSlug}` : ''}`; }}
            className="h-11 rounded-xl border border-white/10 bg-slate-950 px-3 text-xs text-white"
          >
            <option value="">All categories</option>
            {CATEGORY_META.map(meta => <option key={meta.key} value={meta.slug}>{meta.title}</option>)}
            <option value={SAMVIDA_META.slug}>{SAMVIDA_META.title}</option>
          </select>
          <select
            aria-label="Filter by state"
            value={stateSlug}
            onChange={event => { window.location.href = `/jobs${categorySlug ? `/${categorySlug}` : ''}${event.target.value ? `/${event.target.value}` : ''}`; }}
            className="h-11 rounded-xl border border-white/10 bg-slate-950 px-3 text-xs text-white"
          >
            <option value="">All states / India</option>
            {states.map(item => <option key={item} value={slugifyPath(item)}>{item}</option>)}
          </select>
          <input aria-label="Search notices" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search title…" className="h-11 rounded-xl border border-white/10 bg-slate-950 px-3 text-xs text-white outline-none focus:border-cyan-400/60" />
          <button type="submit" className="h-11 rounded-xl bg-cyan-600 px-5 text-xs font-bold hover:bg-cyan-500">Search</button>
        </form>
        {loading ? <p role="status" className="text-sm text-slate-400">Loading notices…</p>
          : error ? <p role="alert" className="rounded-xl border border-rose-400/20 bg-rose-400/5 p-4 text-sm text-rose-200">{error}</p>
            : notices.length ? <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{notices.map(notice => <NoticeCard key={notice.id} notice={notice} />)}</div>
              : <p className="rounded-2xl border border-white/10 bg-slate-900/70 p-6 text-sm text-slate-400">Is category/state me abhi koi active notice nahi hai. Notice aate hi yahan apne aap dikhega.</p>}
        <p className="text-center text-[11px] text-slate-500">Notices official feeds se collect hote hain. Deadline ke baad page apne aap hat jata hai.</p>
      </div>
    </main>
  );
}

function GovernmentNoticeDetail({ slug }: { slug: string }) {
  const [notice, setNotice] = useState<GovernmentNotice | null>(null);
  const [expired, setExpired] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    fetchWithRetry(`/api/public/notices/${encodeURIComponent(slug)}`)
      .then(async response => {
        const data = await parseJsonResponse(response);
        if (response.status === 410 || data.expired) {
          if (active) setExpired(true);
          return;
        }
        if (!response.ok || !data.success) throw new Error(data.error || 'Could not load this notice.');
        if (active) setNotice(data.notice as GovernmentNotice);
      })
      .catch(cause => {
        console.error('Could not load government notice:', cause);
        if (active) setError(cause instanceof Error ? cause.message : 'Could not load this notice.');
      });
    return () => { active = false; };
  }, [slug]);

  if (expired) {
    return <main className="min-h-screen bg-[#050914] px-4 py-16 text-white"><div className="mx-auto max-w-2xl rounded-3xl border border-amber-400/20 bg-slate-900 p-6 text-center"><h1 className="text-2xl font-black">This notice has expired</h1><p className="mt-3 text-sm text-slate-400">Is notice ki application deadline nikal chuki hai. Yah page active list se hata diya gaya hai.</p><a href="/jobs" className="mt-6 inline-flex rounded-xl bg-cyan-600 px-4 py-3 text-sm font-bold">Browse current updates</a></div></main>;
  }
  if (error) {
    return <main className="min-h-screen bg-[#050914] px-4 py-16 text-white"><div role="alert" className="mx-auto max-w-2xl rounded-2xl border border-rose-400/20 bg-rose-400/5 p-5 text-sm text-rose-200">{error}<p className="mt-4"><a href="/jobs" className="font-bold text-cyan-300">Browse all updates</a></p></div></main>;
  }
  if (!notice) {
    return <main className="min-h-screen bg-[#050914] px-4 py-16 text-white"><p role="status" className="mx-auto max-w-2xl text-sm text-slate-400">Loading official notice…</p></main>;
  }
  return (
    <main className="min-h-screen bg-[#050914] px-4 py-8 text-white sm:py-12">
      <article className="mx-auto max-w-3xl space-y-5">
        <a href={`/jobs/${categoryMeta(displayCategory(notice)).slug}`} className="text-xs font-bold text-cyan-300 hover:text-white">← All {categoryMeta(displayCategory(notice)).short}</a>
        <header className="rounded-3xl border border-cyan-400/20 bg-gradient-to-br from-slate-900 to-slate-950 p-5 sm:p-8">
          <p className="text-xs font-black uppercase tracking-wide text-cyan-300">{categoryLabels[displayCategory(notice)]} · {notice.state}</p>
          <h1 className="mt-3 text-2xl font-black leading-tight sm:text-4xl">{notice.title}</h1>
          {notice.description && <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-slate-300">{notice.description}</p>}
        </header>
        <section className="rounded-2xl border border-white/10 bg-slate-900/70 p-5">
          <h2 className="text-sm font-black">At a glance (English)</h2>
          <dl className="mt-3 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-[minmax(0,10rem)_1fr]">
            <dt className="text-slate-400">Post name</dt><dd className="text-white">{notice.title}</dd>
            <dt className="text-slate-400">Department</dt><dd className="text-white">{notice.sourceName}</dd>
            <dt className="text-slate-400">State</dt><dd className="text-white">{notice.state}</dd>
            <dt className="text-slate-400">Category</dt><dd className="text-white">{categoryLabels[displayCategory(notice)]}</dd>
            <dt className="text-slate-400">Total vacancies</dt><dd className={notice.vacancyCount ? 'font-semibold text-emerald-200' : 'text-slate-400'}>{notice.vacancyCount ? notice.vacancyCount.toLocaleString('en-IN') : 'Not mentioned in the official notice'}</dd>
            <dt className="text-slate-400">Qualification</dt><dd className="text-white">{valueOrMissing(notice.qualification)}</dd>
            <dt className="text-slate-400">Age limit</dt><dd className="text-white">{valueOrMissing(notice.ageLimit)}</dd>
            <dt className="text-slate-400">Application fee</dt><dd className="text-white">{valueOrMissing(notice.applicationFee)}</dd>
            <dt className="text-slate-400">Application start</dt><dd className="text-white">{dateOrMissing(notice.applicationStartDate)}</dd>
            <dt className="text-slate-400">Last date</dt><dd className="flex items-center gap-2 font-semibold text-amber-200"><CalendarDays className="h-4 w-4" aria-hidden="true" /> {dateOrMissing(notice.lastDate)}</dd>
            <dt className="text-slate-400">Apply online</dt><dd>{notice.applicationUrl ? <a href={notice.applicationUrl} className="font-bold text-cyan-300 hover:text-cyan-100">Open official application</a> : <span className="text-slate-400">Not mentioned in the official notice</span>}</dd>
            <dt className="text-slate-400">Syllabus</dt><dd>{notice.syllabusUrl ? <a href={notice.syllabusUrl} className="font-bold text-cyan-300 hover:text-cyan-100">Official syllabus / guidelines</a> : <span className="text-slate-400">Not mentioned in the official notice</span>}</dd>
            <dt className="text-slate-400">Official website</dt><dd><a href={notice.websiteUrl || officialHomepage(notice.sourceUrl)} className="break-all font-bold text-cyan-300 hover:text-cyan-100">{notice.websiteUrl || officialHomepage(notice.sourceUrl)}</a></dd>
            <dt className="text-slate-400">Last checked</dt><dd className="text-slate-300">{dateOrMissing(notice.updatedAt || notice.publishedAt)}</dd>
          </dl>
          <p className="mt-4 text-xs leading-relaxed text-slate-400">Fields marked “Not mentioned in the official notice” were not published in the source. The official document is the final authority for eligibility, syllabus, fee and corrections.</p>
        </section>
        <div className="flex flex-wrap gap-3">
          <a href={notice.applyUrl} className="inline-flex items-center gap-2 rounded-xl bg-cyan-600 px-5 py-3 text-sm font-extrabold hover:bg-cyan-500">{officialDocumentLabel(notice)} <ExternalLink className="h-4 w-4" aria-hidden="true" /></a>
          <ShareNoticeButton notice={notice} large />
          {notice.applicationUrl && <a href={notice.applicationUrl} className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-extrabold hover:bg-emerald-500">Apply Online <ExternalLink className="h-4 w-4" aria-hidden="true" /></a>}
          {notice.syllabusUrl && <a href={notice.syllabusUrl} className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-5 py-3 text-sm font-bold text-slate-200 hover:bg-white/5">Official Syllabus <ExternalLink className="h-4 w-4" aria-hidden="true" /></a>}
          <a href={notice.websiteUrl || officialHomepage(notice.sourceUrl)} className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-5 py-3 text-sm font-bold text-slate-200 hover:bg-white/5">Official Website</a>
        </div>
        <p className="text-xs leading-relaxed text-slate-500">Official notice hi eligibility, syllabus, deadline aur corrections ka final source hai. Official page dekhne ke baad browser ka back button is page par wapas le aayega.</p>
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
