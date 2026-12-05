import { useEffect, useState } from 'react';
import { ArrowRight, CalendarDays, ExternalLink, MapPin, RefreshCw } from 'lucide-react';
import { fetchWithRetry, parseJsonResponse } from '../services/apiClient';

type NoticeCategory = 'job' | 'exam' | 'admission' | 'scholarship';

interface GovernmentNotice {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: NoticeCategory;
  state: string;
  sourceName: string;
  sourceUrl: string;
  applyUrl: string;
  syllabusUrl?: string;
  publishedAt?: string;
  lastDate?: string;
}

interface NoticeListResponse {
  notices: GovernmentNotice[];
  states: string[];
}

const categoryLabels: Record<NoticeCategory, string> = {
  job: 'Government job',
  exam: 'Exam',
  admission: 'Admission',
  scholarship: 'Scholarship'
};

function formatDate(value?: string): string {
  if (!value) return 'Check official notice';
  return new Date(value).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kolkata'
  });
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
  return (
    <article className="flex h-full flex-col rounded-2xl border border-cyan-400/15 bg-slate-950/70 p-4 shadow-lg shadow-black/20">
      <div className="mb-3 flex flex-wrap items-center gap-2 text-[10px] font-bold uppercase tracking-wide">
        <span className="rounded-full border border-cyan-300/20 bg-cyan-300/10 px-2.5 py-1 text-cyan-200">
          {categoryLabels[notice.category]}
        </span>
        <span className="inline-flex items-center gap-1 text-slate-400">
          <MapPin className="h-3 w-3" aria-hidden="true" /> {notice.state}
        </span>
      </div>
      <h3 className="text-sm font-extrabold leading-snug text-white">{notice.title}</h3>
      <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-slate-400">
        {notice.description || `Read the official ${categoryLabels[notice.category].toLowerCase()} notice for complete details.`}
      </p>
      <p className="mt-4 flex items-center gap-1.5 text-[11px] font-semibold text-amber-200">
        <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
        Last date: {formatDate(notice.lastDate)}
      </p>
      <p className="mt-1 text-[10px] text-slate-500">Source: {notice.sourceName}</p>
      <div className="mt-auto flex flex-wrap gap-2 pt-4">
        <a
          href={`/updates/${encodeURIComponent(notice.slug)}`}
          className="inline-flex items-center gap-1 rounded-lg bg-cyan-500/15 px-3 py-2 text-[11px] font-bold text-cyan-100 hover:bg-cyan-500/25"
        >
          View details <ArrowRight className="h-3 w-3" aria-hidden="true" />
        </a>
        <a
          href={notice.applyUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-3 py-2 text-[11px] font-bold text-slate-300 hover:bg-white/5"
        >
          Official notice <ExternalLink className="h-3 w-3" aria-hidden="true" />
        </a>
        {notice.syllabusUrl && (
          <a
            href={notice.syllabusUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-3 py-2 text-[11px] font-bold text-slate-300 hover:bg-white/5"
          >
            Official syllabus <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </a>
        )}
      </div>
    </article>
  );
}

export function GovernmentNoticesSection() {
  const [notices, setNotices] = useState<GovernmentNotice[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    requestNoticeList(new URLSearchParams({ limit: '6' }))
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

  return (
    <section className="my-8 rounded-3xl border border-cyan-400/20 bg-gradient-to-br from-slate-900 via-[#0b1524] to-slate-950 p-4 shadow-2xl sm:p-6">
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[10px] font-black uppercase tracking-[0.18em] text-cyan-300">Official-source updates</p>
          <h2 className="mt-1 text-xl font-black text-white sm:text-2xl">Jobs, exams, admissions & scholarships</h2>
          <p className="mt-1 max-w-2xl text-xs leading-relaxed text-slate-400">
            Current notices from configured official feeds. Confirm details and deadlines with the issuing authority.
          </p>
        </div>
        <a href="/updates" className="inline-flex shrink-0 items-center gap-2 self-start rounded-xl border border-cyan-300/20 bg-cyan-300/10 px-4 py-2.5 text-xs font-bold text-cyan-100 hover:bg-cyan-300/20 sm:self-auto">
          Browse all updates <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </a>
      </div>
      {loading ? (
        <p role="status" className="flex items-center gap-2 py-5 text-xs text-slate-400">
          <RefreshCw className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> Loading official updates…
        </p>
      ) : error ? (
        <p role="alert" className="rounded-xl border border-rose-400/20 bg-rose-400/5 p-4 text-xs text-rose-200">{error}</p>
      ) : notices.length ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {notices.map(notice => <NoticeCard key={notice.id} notice={notice} />)}
        </div>
      ) : (
        <p className="rounded-xl border border-white/5 bg-black/20 p-4 text-xs text-slate-400">
          No current notices are published yet. Official source feeds must be configured by the administrator.
        </p>
      )}
    </section>
  );
}

function GovernmentUpdatesListing() {
  const [notices, setNotices] = useState<GovernmentNotice[]>([]);
  const [states, setStates] = useState<string[]>([]);
  const [state, setState] = useState('');
  const [category, setCategory] = useState('');
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams({ limit: '100' });
    if (state) params.set('state', state);
    if (category) params.set('category', category);
    if (search) params.set('q', search);
    setLoading(true);
    setError('');
    requestNoticeList(params)
      .then(result => {
        if (!active) return;
        setNotices(result.notices);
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
  }, [state, category, search]);

  return (
    <main className="min-h-screen bg-[#050914] px-4 py-8 text-white sm:py-12">
      <div className="mx-auto max-w-6xl space-y-6">
        <a href="/" className="text-xs font-bold text-cyan-300 hover:text-white">← Back to Fillupo</a>
        <header className="rounded-3xl border border-cyan-400/20 bg-gradient-to-br from-slate-900 to-slate-950 p-5 sm:p-8">
          <p className="text-[10px] font-black uppercase tracking-[0.18em] text-cyan-300">Official-source updates</p>
          <h1 className="mt-2 text-2xl font-black sm:text-4xl">Government jobs, exams, admissions & scholarships</h1>
          <p className="mt-3 max-w-3xl text-sm leading-relaxed text-slate-400">
            Filter current notices by category and state. Dates, eligibility, syllabus, and application links must be confirmed on each official notice.
          </p>
        </header>
        <form
          className="grid gap-3 rounded-2xl border border-white/10 bg-slate-900/70 p-4 sm:grid-cols-[1fr_1fr_2fr_auto]"
          onSubmit={event => {
            event.preventDefault();
            setSearch(query.trim());
          }}
        >
          <select aria-label="Filter by category" value={category} onChange={event => setCategory(event.target.value)} className="h-11 rounded-xl border border-white/10 bg-slate-950 px-3 text-xs text-white">
            <option value="">All categories</option>
            <option value="job">Government jobs</option>
            <option value="exam">Exams</option>
            <option value="admission">Admissions</option>
            <option value="scholarship">Scholarships</option>
          </select>
          <select aria-label="Filter by state" value={state} onChange={event => setState(event.target.value)} className="h-11 rounded-xl border border-white/10 bg-slate-950 px-3 text-xs text-white">
            <option value="">All states / India</option>
            {states.map(item => <option key={item} value={item}>{item}</option>)}
          </select>
          <input aria-label="Search notices" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search title…" className="h-11 rounded-xl border border-white/10 bg-slate-950 px-3 text-xs text-white outline-none focus:border-cyan-400/60" />
          <button type="submit" className="h-11 rounded-xl bg-cyan-600 px-5 text-xs font-bold hover:bg-cyan-500">Search</button>
        </form>
        {loading ? <p role="status" className="text-sm text-slate-400">Loading notices…</p>
          : error ? <p role="alert" className="rounded-xl border border-rose-400/20 bg-rose-400/5 p-4 text-sm text-rose-200">{error}</p>
            : notices.length ? <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{notices.map(notice => <NoticeCard key={notice.id} notice={notice} />)}</div>
              : <p className="rounded-2xl border border-white/10 bg-slate-900/70 p-6 text-sm text-slate-400">No current notices match these filters.</p>}
        <p className="text-center text-[11px] text-slate-500">Notices are collected from configured official feeds. Fillupo cannot guarantee coverage of every department or state.</p>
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
    return <main className="min-h-screen bg-[#050914] px-4 py-16 text-white"><div className="mx-auto max-w-2xl rounded-3xl border border-amber-400/20 bg-slate-900 p-6 text-center"><h1 className="text-2xl font-black">This notice has expired</h1><p className="mt-3 text-sm text-slate-400">Its application deadline has passed. This page is no longer listed as an active notice.</p><a href="/updates" className="mt-6 inline-flex rounded-xl bg-cyan-600 px-4 py-3 text-sm font-bold">Browse current updates</a></div></main>;
  }
  if (error) {
    return <main className="min-h-screen bg-[#050914] px-4 py-16 text-white"><div role="alert" className="mx-auto max-w-2xl rounded-2xl border border-rose-400/20 bg-rose-400/5 p-5 text-sm text-rose-200">{error}<p className="mt-4"><a href="/updates" className="font-bold text-cyan-300">Browse all updates</a></p></div></main>;
  }
  if (!notice) {
    return <main className="min-h-screen bg-[#050914] px-4 py-16 text-white"><p role="status" className="mx-auto max-w-2xl text-sm text-slate-400">Loading official notice…</p></main>;
  }
  return (
    <main className="min-h-screen bg-[#050914] px-4 py-8 text-white sm:py-12">
      <article className="mx-auto max-w-3xl space-y-5">
        <a href="/updates" className="text-xs font-bold text-cyan-300 hover:text-white">← All government updates</a>
        <header className="rounded-3xl border border-cyan-400/20 bg-gradient-to-br from-slate-900 to-slate-950 p-5 sm:p-8">
          <p className="text-xs font-black uppercase tracking-wide text-cyan-300">{categoryLabels[notice.category]} · {notice.state}</p>
          <h1 className="mt-3 text-2xl font-black leading-tight sm:text-4xl">{notice.title}</h1>
          {notice.description && <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-slate-300">{notice.description}</p>}
        </header>
        <section className="rounded-2xl border border-white/10 bg-slate-900/70 p-5">
          <h2 className="text-sm font-black">Important details</h2>
          <p className="mt-3 flex items-center gap-2 text-sm text-amber-200"><CalendarDays className="h-4 w-4" aria-hidden="true" /> Last date: {formatDate(notice.lastDate)}</p>
          <p className="mt-2 text-xs text-slate-400">Source: {notice.sourceName}</p>
          {!notice.lastDate && <p className="mt-3 text-xs text-slate-400">The feed did not provide a verified deadline. Check the original notice before applying.</p>}
          {notice.syllabusUrl && <a href={notice.syllabusUrl} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex items-center gap-2 text-xs font-bold text-cyan-300 hover:text-cyan-100">Official syllabus <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" /></a>}
        </section>
        <div className="flex flex-wrap gap-3">
          <a href={notice.applyUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-xl bg-cyan-600 px-5 py-3 text-sm font-extrabold hover:bg-cyan-500">Open official notice <ExternalLink className="h-4 w-4" aria-hidden="true" /></a>
          <a href={notice.sourceUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-5 py-3 text-sm font-bold text-slate-200 hover:bg-white/5">Visit {notice.sourceName}</a>
        </div>
        <p className="text-xs leading-relaxed text-slate-500">The issuing authority's notification is the final source for eligibility, syllabus, deadlines, and corrections.</p>
      </article>
    </main>
  );
}

export function GovernmentUpdatesRoute() {
  const path = window.location.pathname.replace(/\/+$/, '');
  const match = path.match(/^\/(?:en\/)?updates\/([^/]+)$/);
  return match
    ? <GovernmentNoticeDetail slug={match[1].toLowerCase()} />
    : <GovernmentUpdatesListing />;
}
