import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Plus, RefreshCw, Trash2 } from 'lucide-react';
import { API_FALLBACK_ORIGIN, fetchWithRetry, parseJsonResponse } from '../services/apiClient';

interface GovernmentNoticeSource {
  id: string;
  name: string;
  feedUrl: string;
  category: string;
  state: string;
  isBuiltIn?: boolean;
  active: boolean;
  lastSyncedAt?: string;
  lastSyncError?: string;
  lastItemCount?: number;
}

const sourceCategories = [
  { value: 'job', label: 'Government jobs / vacancies' },
  { value: 'result', label: 'Sarkari results' },
  { value: 'admit-card', label: 'Admit cards' },
  { value: 'exam', label: 'Exams' },
  { value: 'admission', label: 'Admissions' },
  { value: 'scholarship', label: 'Scholarships' }
];

export function GovernmentNoticeSourcesAdmin({ token }: { token: string }) {
  const [sources, setSources] = useState<GovernmentNoticeSource[]>([]);
  const [name, setName] = useState('');
  const [feedUrl, setFeedUrl] = useState('');
  const [category, setCategory] = useState('job');
  const [state, setState] = useState('All India');
  const [busy, setBusy] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const authHeaders = { 'Content-Type': 'application/json', 'x-admin-token': token };
  const adminApiUrl = (path: string) => `${API_FALLBACK_ORIGIN}${path}`;

  const loadSources = useCallback(async () => {
    if (!token) {
      setSources([]);
      return;
    }
    try {
      const response = await fetchWithRetry(adminApiUrl('/api/admin/government-updates/sources'), { headers: authHeaders });
      const data = await parseJsonResponse(response);
      if (!response.ok || !data.success) throw new Error(data.error || 'Could not load official feed sources.');
      setSources(Array.isArray(data.sources) ? data.sources : []);
      setError('');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not load official feed sources.');
    }
  }, [token]);

  useEffect(() => {
    void loadSources();
  }, [loadSources]);

  const addSource = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const response = await fetchWithRetry(adminApiUrl('/api/admin/government-updates/sources'), {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({ name, feedUrl, category, state })
      });
      const data = await parseJsonResponse(response);
      if (!response.ok || !data.success) throw new Error(data.error || 'Could not save this source.');
      setName('');
      setFeedUrl('');
      setMessage('Official feed added. Its notices will be checked automatically.');
      await loadSources();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not save this source.');
    } finally {
      setBusy(false);
    }
  };

  const syncSources = async () => {
    setSyncing(true);
    setError('');
    setMessage('');
    try {
      const response = await fetchWithRetry(adminApiUrl('/api/admin/government-updates/sync'), {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({})
      });
      const data = await parseJsonResponse(response);
      if (!response.ok || !data.success) throw new Error(data.error || 'Could not sync official feeds.');
      const errorCount = Array.isArray(data.errors) ? data.errors.length : 0;
      setMessage(`Checked ${data.sources} source(s); processed ${data.notices} notice item(s).${errorCount ? ` ${errorCount} source(s) reported errors.` : ''}`);
      if (errorCount) setError(data.errors.join(' · '));
      await loadSources();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not sync official feeds.');
    } finally {
      setSyncing(false);
    }
  };

  const removeSource = async (source: GovernmentNoticeSource) => {
    if (!window.confirm(`Stop monitoring ${source.name}? Already published notices will remain visible.`)) return;
    setError('');
    setMessage('');
    try {
      const response = await fetchWithRetry(adminApiUrl(`/api/admin/government-updates/sources/${encodeURIComponent(source.id)}`), {
        method: 'DELETE',
        headers: authHeaders
      });
      const data = await parseJsonResponse(response);
      if (!response.ok || !data.success) throw new Error(data.error || 'Could not remove this source.');
      setMessage(`Stopped monitoring ${source.name}. Existing notices remain published until their deadline.`);
      await loadSources();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not remove this source.');
    }
  };

  return (
    <section className="rounded-2xl border border-cyan-400/20 bg-[#0A1020]/80 p-4 space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-sm font-black text-white">Government updates • Automatic official sources</h2>
          <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
            NTA and SSC notice boards are monitored automatically; no per-notice entry is needed. Optional custom feeds can add coverage and must be HTTPS RSS, Atom, or JSON on an official domain.
          </p>
        </div>
        <button type="button" onClick={() => void syncSources()} disabled={!token || syncing} className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-cyan-700 px-4 py-2.5 text-xs font-bold text-white hover:bg-cyan-600 disabled:opacity-50">
          <RefreshCw className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`} /> Sync all feeds
        </button>
      </div>

      <details className="rounded-xl border border-white/5 bg-black/20 p-3">
        <summary className="cursor-pointer text-xs font-bold text-slate-300">Optional: add another official feed</summary>
        <form onSubmit={event => void addSource(event)} className="mt-3 grid gap-2 sm:grid-cols-2">
          <input required value={name} onChange={event => setName(event.target.value)} maxLength={100} placeholder="Department/source name" className="h-10 rounded-lg border border-white/10 bg-[#090F1D] px-3 text-xs text-white outline-none focus:border-cyan-400/60" />
          <input required value={feedUrl} onChange={event => setFeedUrl(event.target.value)} type="url" maxLength={2000} placeholder="Official feed URL (RSS / Atom / JSON)" className="h-10 rounded-lg border border-white/10 bg-[#090F1D] px-3 text-xs text-white outline-none focus:border-cyan-400/60" />
          <select value={category} onChange={event => setCategory(event.target.value)} className="h-10 rounded-lg border border-white/10 bg-[#090F1D] px-3 text-xs text-white">
            {sourceCategories.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}
          </select>
          <input required value={state} onChange={event => setState(event.target.value)} maxLength={80} placeholder="State or All India" className="h-10 rounded-lg border border-white/10 bg-[#090F1D] px-3 text-xs text-white outline-none focus:border-cyan-400/60" />
          <button disabled={!token || busy} type="submit" className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-cyan-700 to-blue-700 px-4 text-xs font-bold text-white hover:from-cyan-600 hover:to-blue-600 disabled:opacity-50 sm:col-span-2">
            <Plus className="h-3.5 w-3.5" /> {busy ? 'Saving…' : 'Add optional official feed'}
          </button>
        </form>
      </details>

      {message && <p role="status" className="text-xs font-semibold text-emerald-300">{message}</p>}
      {error && <p role="alert" className="rounded-lg border border-rose-400/15 bg-rose-400/5 p-3 text-xs text-rose-200">{error}</p>}

      <div className="space-y-2">
        {!sources.length ? (
          <p className="rounded-xl border border-white/5 bg-black/20 p-4 text-center text-xs text-slate-500">
            {token ? 'No built-in or optional sources are active yet. Automatic coverage begins when official sources are configured in the application.' : 'Enter and save ADMIN_TOKEN above to view source status.'}
          </p>
        ) : sources.map(source => (
          <article key={source.id} className="flex flex-col gap-3 rounded-xl border border-white/10 bg-black/20 p-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="text-xs font-bold text-white">
                {source.name}
                <span className="font-normal text-slate-400"> · {source.category} · {source.state}</span>
                {source.isBuiltIn && <span className="ml-2 rounded bg-cyan-300/10 px-1.5 py-0.5 text-[9px] font-bold text-cyan-200">AUTO</span>}
              </p>
              <a href={source.feedUrl} target="_blank" rel="noopener noreferrer" className="mt-1 block truncate text-[10px] text-cyan-300 hover:text-cyan-100">{source.feedUrl}</a>
              <p className={`mt-1 text-[10px] ${source.lastSyncError ? 'text-rose-300' : 'text-slate-500'}`}>
                {source.lastSyncError || (source.lastSyncedAt ? `Last checked ${new Date(source.lastSyncedAt).toLocaleString()} · ${source.lastItemCount || 0} feed item(s)` : 'Waiting for first sync')}
              </p>
            </div>
            {!source.isBuiltIn && (
              <button type="button" onClick={() => void removeSource(source)} className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-rose-400/20 px-3 py-2 text-[10px] font-bold text-rose-200 hover:bg-rose-400/10">
                <Trash2 className="h-3 w-3" /> Stop feed
              </button>
            )}
          </article>
        ))}
      </div>
      <p className="text-[10px] leading-relaxed text-slate-500">
        New items from configured official feeds publish automatically. Notices without a machine-readable deadline say “Check official notice” and are not auto-expired; deadlines are kept active through the end of the date in India.
      </p>
    </section>
  );
}
