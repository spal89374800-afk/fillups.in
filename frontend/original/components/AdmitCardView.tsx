import React, { useEffect, useMemo, useState } from 'react';
import {
  IdCard,
  ExternalLink,
  KeyRound,
  Search,
  MapPin,
  Clock,
  ArrowRight,
  ShieldCheck,
  Briefcase,
  Building2,
  CheckCircle2,
  Compass,
  RefreshCw,
  FileText,
} from 'lucide-react';
import type { LanguageMode, SamvidaJob } from '../types/job';
import {
  ADMIT_CARD_ITEMS,
  type AdmitCardCategory,
  type AdmitCardItem,
} from '../data/admitCards';
import { isDateExpired, sanitizeExternalUrl } from '../utils/jobHelpers';
import { isLocalhostAdmin } from '../utils/adminEnv';
import { FormFillButton } from './FormFillButton';

interface AdmitCardSyncStatus {
  enabled: boolean;
  intervalHours: number;
  lastSyncedAt: string | null;
  lastAddedCount: number;
  liveNoticeCount: number;
  sourcesChecked: string[];
}

interface AdmitCardViewProps {
  jobs: SamvidaJob[];
  lang: LanguageMode;
  initialSection?: AdmitCardCategory;
  onSelectJob: (job: SamvidaJob) => void;
}

export function AdmitCardView({ jobs, lang, initialSection = 'permanent', onSelectJob }: AdmitCardViewProps) {
  const [items, setItems] = useState<AdmitCardItem[]>(ADMIT_CARD_ITEMS);
  const [syncStatus, setSyncStatus] = useState<AdmitCardSyncStatus>({
    enabled: true,
    intervalHours: 3,
    lastSyncedAt: null,
    lastAddedCount: 0,
    liveNoticeCount: 0,
    sourcesChecked: [],
  });
  const [syncing, setSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const showLocalSync = isLocalhostAdmin();

  const [section, setSection] = useState<AdmitCardCategory>(initialSection);
  const [stateFilter, setStateFilter] = useState<string>('All');
  const [query, setQuery] = useState('');
  const [showArchived, setShowArchived] = useState(false);

  useEffect(() => {
    setSection(initialSection);
    setStateFilter('All');
  }, [initialSection]);

  // Load live auto-synced Admit Cards from backend persistent store
  useEffect(() => {
    let active = true;
    fetch('/api/admit-cards')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        if (Array.isArray(data.items) && data.items.length > 0) {
          setItems(data.items);
        }
        if (data.syncStatus) {
          setSyncStatus(data.syncStatus);
        }
      })
      .catch(() => {
        // Keep verified catalog fallback
      });
    return () => {
      active = false;
    };
  }, []);

  const handleManualSync = async () => {
    if (syncing) return;
    setSyncing(true);
    setSyncMessage(null);
    try {
      const res = await fetch('/api/sync-live-admit-cards', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ category: 'all' }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Live admit card sync failed.');
      if (Array.isArray(data.items) && data.items.length > 0) {
        setItems(data.items);
      }
      if (data.syncStatus) {
        setSyncStatus(data.syncStatus);
      }
      setSyncMessage(
        data.notice ||
          (lang === 'hi'
            ? 'ताज़ा एडमिट कार्ड सफलतापूर्वक सिंक हो गए।'
            : 'Latest Admit Cards synced successfully.')
      );
    } catch (err: unknown) {
      setSyncMessage(err instanceof Error ? err.message : 'Unable to sync right now.');
    } finally {
      setSyncing(false);
    }
  };

  const activeItems = useMemo(
    () => items.filter((item) => !isDateExpired(item.isoExpiryDate)),
    [items]
  );
  const expiredItems = useMemo(
    () => items.filter((item) => isDateExpired(item.isoExpiryDate)),
    [items]
  );

  const sourceList = showArchived ? items : activeItems;

  const samvidaCount = useMemo(
    () => sourceList.filter((i) => i.category === 'samvida').length,
    [sourceList]
  );
  const permanentCount = useMemo(
    () => sourceList.filter((i) => i.category === 'permanent').length,
    [sourceList]
  );

  const states = useMemo(() => {
    const set = new Set(
      sourceList.filter((i) => i.category === section).map((i) => i.state)
    );
    return ['All', ...Array.from(set).sort()];
  }, [sourceList, section]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return sourceList.filter((item) => {
      if (item.category !== section) return false;
      if (stateFilter !== 'All' && item.state !== stateFilter) return false;
      if (!q) return true;
      return [
        item.titleEn,
        item.titleHi,
        item.board,
        item.boardShort,
        item.state,
        item.loginRequiredEn,
        item.howToOpenEn,
      ]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [sourceList, section, stateFilter, query]);

  return (
    <div className="max-w-6xl mx-auto space-y-6 min-w-0">
      {/* Header */}
      <section className="pb-5 border-b border-slate-200 dark:border-[#18243b]">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
          <p className="text-xs font-semibold text-cyan-700 dark:text-cyan-400 flex items-center gap-1.5">
            <IdCard className="w-3.5 h-3.5" />
            <span>
              {lang === 'hi'
                ? 'ऑल-इंडिया 28 राज्य, 8 UT व केंद्रीय बोर्ड · सीधा लॉगिन / रोल नंबर पेज'
                : 'All 28 States, 8 UTs & Central Boards · Direct Roll No. / Login Pages'}
            </span>
          </p>
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>
              {lang === 'hi'
                ? `हर ${syncStatus.intervalHours} घंटे ऑटो-सिंक + ऑटो-एक्सपायरी चालू`
                : `Auto-Syncs Every ${syncStatus.intervalHours}h · Auto-Expiry Active`}
            </span>
          </span>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight mb-2">
              {lang === 'hi'
                ? 'ऑल-इंडिया एडमिट कार्ड डाउनलोड 2026–27 — संविदा व परमानेंट'
                : 'All-India Admit Card Hub 2026–27 — Samvida & Permanent'}
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 max-w-3xl leading-relaxed">
              {lang === 'hi'
                ? 'SSC, रेलवे RRB, UPSC, IBPS, SBI, NTA, आर्मी/CAPF, CTET, AIIMS सहित भारत के सभी 28 राज्यों व 8 केंद्र शासित प्रदेशों के आधिकारिक एडमिट कार्ड लॉगिन पोर्टल। हर 3 घंटे में नए एडमिट कार्ड नोटिस अपने-आप ऊपर जुड़ जाते हैं।'
                : 'Verified official Admit Card login portals across SSC, Railway RRB, UPSC, IBPS, SBI, NTA, Defence/CAPF, CTET, AIIMS, all 28 States & 8 UTs, plus Samvida/NHM boards. Fresh Admit Card notices auto-sync every 3 hours.'}
            </p>
          </div>

          {showLocalSync && (
            <button
              type="button"
              onClick={handleManualSync}
              disabled={syncing}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 shrink-0 ${syncing ? 'animate-spin' : ''}`} />
              <span>
                {syncing
                  ? lang === 'hi'
                    ? 'एडमिट कार्ड सिंक हो रहा है...'
                    : 'Syncing Admit Cards...'
                  : lang === 'hi'
                    ? 'लाइव एडमिट कार्ड सिंक (Local)'
                    : 'Sync Live Admit Cards (Local)'}
              </span>
            </button>
          )}
        </div>

        {syncMessage && (
          <div className="mt-3 px-3.5 py-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/60 text-emerald-800 dark:text-emerald-200 text-xs font-medium">
            {syncMessage}
          </div>
        )}
      </section>

      {/* Strictly Separated 2-Section Switcher: Permanent vs Samvida */}
      <section className="grid sm:grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => {
            setSection('permanent');
            setStateFilter('All');
          }}
          className={`text-left p-4 rounded-xl border-2 transition-colors cursor-pointer flex items-center justify-between gap-3 ${
            section === 'permanent'
              ? 'bg-emerald-50 dark:bg-emerald-950/35 border-emerald-600 dark:border-emerald-500'
              : 'bg-white dark:bg-[#0d1626] border-slate-200 dark:border-[#1c2a44] hover:border-emerald-500/50'
          }`}
        >
          <div className="flex items-start gap-3 min-w-0">
            <div
              className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                section === 'permanent'
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-100 dark:bg-[#14223a] text-emerald-600 dark:text-emerald-400'
              }`}
            >
              <Building2 className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                {lang === 'hi'
                  ? `परमानेंट व केंद्रीय परीक्षा एडमिट कार्ड (${permanentCount})`
                  : `Permanent & Central Exam Admit Cards (${permanentCount})`}
              </div>
              <div className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                SSC, RRB, UPSC, IBPS, SBI, NTA, CAPF, CTET, AIIMS + All 28 States & 8 UTs
              </div>
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            setSection('samvida');
            setStateFilter('All');
          }}
          className={`text-left p-4 rounded-xl border-2 transition-colors cursor-pointer flex items-center justify-between gap-3 ${
            section === 'samvida'
              ? 'bg-cyan-50 dark:bg-cyan-950/35 border-cyan-600 dark:border-cyan-500'
              : 'bg-white dark:bg-[#0d1626] border-slate-200 dark:border-[#1c2a44] hover:border-cyan-500/50'
          }`}
        >
          <div className="flex items-start gap-3 min-w-0">
            <div
              className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                section === 'samvida'
                  ? 'bg-cyan-600 text-white'
                  : 'bg-slate-100 dark:bg-[#14223a] text-cyan-600 dark:text-cyan-400'
              }`}
            >
              <Briefcase className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                {lang === 'hi'
                  ? `संविदा / आउटसोर्सिंग एडमिट कार्ड (${samvidaCount})`
                  : `Samvida / Contractual Admit Cards (${samvidaCount})`}
              </div>
              <div className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                UP Sewayojan, HKRN, Raj SSO, BECIL, NHM (UP/MP/MH/JH/CG), SHSB, BELTRON, UPNL, ICSIL
              </div>
            </div>
          </div>
        </button>
      </section>

      {/* Search & State Filter */}
      <section className="grid sm:grid-cols-12 gap-2.5 items-center">
        <div className="sm:col-span-7 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              section === 'samvida'
                ? lang === 'hi'
                  ? 'Sewayojan, HKRN, NHM, BELTRON, BECIL, UPNL या राज्य खोजें...'
                  : 'Search Sewayojan, HKRN, NHM, BELTRON, BECIL, UPNL...'
                : lang === 'hi'
                  ? 'SSC, RRB, UPSC, UPSSSC, UP Police, MPESB, BPSC, TNPSC, MPSC, राज्य खोजें...'
                  : 'Search SSC, RRB, UPSC, UPSSSC, UP Police, MPESB, BPSC, MPSC, State...'
            }
            className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-white dark:bg-[#0d1626] border border-slate-300 dark:border-[#213250] text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-cyan-500"
          />
        </div>

        <div className="sm:col-span-3 relative">
          <MapPin className="w-4 h-4 text-cyan-600 dark:text-cyan-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <select
            aria-label="Filter Admit Cards by State"
            value={stateFilter}
            onChange={(e) => setStateFilter(e.target.value)}
            className="w-full pl-9 pr-3 py-2.5 rounded-lg bg-white dark:bg-[#0d1626] border border-slate-300 dark:border-[#213250] text-sm text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500 cursor-pointer"
          >
            {states.map((st) => (
              <option key={st} value={st}>
                {st === 'All' ? (lang === 'hi' ? 'सभी राज्य / भारत' : 'All States / India') : st}
              </option>
            ))}
          </select>
        </div>

        <div className="sm:col-span-2 flex justify-end">
          {expiredItems.length > 0 && (
            <button
              type="button"
              onClick={() => setShowArchived((v) => !v)}
              className="text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-cyan-600 dark:hover:text-cyan-400 cursor-pointer whitespace-nowrap"
            >
              {showArchived
                ? lang === 'hi'
                  ? 'केवल सक्रिय दिखाएं'
                  : 'Active Only'
                : lang === 'hi'
                  ? `समाप्त (${expiredItems.length})`
                  : `Archive (${expiredItems.length})`}
            </button>
          )}
        </div>
      </section>

      {/* Admit Cards List */}
      <section className="grid gap-3.5">
        {filtered.length === 0 ? (
          <div className="bg-white dark:bg-[#0d1626] border border-slate-200 dark:border-[#1c2a44] rounded-xl p-8 text-center text-sm text-slate-500 dark:text-slate-400">
            {lang === 'hi'
              ? 'इस फ़िल्टर में कोई सक्रिय एडमिट कार्ड नहीं मिला।'
              : 'No active admit cards match this filter.'}
          </div>
        ) : (
          filtered.map((item) => {
            const linkedJob = item.relatedJobSlug
              ? jobs.find((j) => j.slug === item.relatedJobSlug || j.id === item.relatedJobSlug)
              : undefined;
            const isDirectForm = item.linkType === 'direct-login';
            const isLiveAutoSynced = Boolean(item.sourceMethod && item.sourceMethod !== 'verified-catalog');
            const activeLoginSearchUrl = item.activeLoginSearchQuery
              ? `https://www.google.com/search?q=${encodeURIComponent(item.activeLoginSearchQuery)}`
              : undefined;

            return (
              <article
                key={item.id}
                className={`bg-white dark:bg-[#0d1626] border rounded-xl p-4 sm:p-5 transition-colors ${
                  isLiveAutoSynced
                    ? 'border-emerald-400/70 dark:border-emerald-600/60'
                    : 'border-slate-200 dark:border-[#1c2a44] hover:border-cyan-500/60'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs mb-2">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span
                      className={`font-semibold ${
                        item.category === 'samvida'
                          ? 'text-cyan-700 dark:text-cyan-400'
                          : 'text-emerald-700 dark:text-emerald-400'
                      }`}
                    >
                      {item.category === 'samvida'
                        ? lang === 'hi'
                          ? 'संविदा एडमिट कार्ड'
                          : 'Samvida Admit Card'
                        : lang === 'hi'
                          ? 'परमानेंट एडमिट कार्ड'
                          : 'Permanent Exam Admit Card'}
                    </span>
                    <span className="text-slate-400">·</span>
                    <span className="font-semibold text-slate-700 dark:text-slate-300">
                      {item.boardShort}
                    </span>
                    <span className="text-slate-400">·</span>
                    <span className="text-slate-500 dark:text-slate-400">{item.state}</span>
                    {isLiveAutoSynced && (
                      <>
                        <span className="text-slate-400">·</span>
                        <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                          {lang === 'hi' ? 'नया ऑटो-सिंक अपडेट' : 'Live Auto-Synced'}
                        </span>
                      </>
                    )}
                  </div>

                  <span
                    className={`inline-flex items-center gap-1 font-semibold ${
                      isDirectForm || isLiveAutoSynced
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-cyan-700 dark:text-cyan-400'
                    }`}
                  >
                    {isDirectForm || isLiveAutoSynced ? (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    ) : (
                      <Clock className="w-3.5 h-3.5" />
                    )}
                    <span>{lang === 'hi' ? item.statusHi : item.statusEn}</span>
                  </span>
                </div>

                <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white leading-snug mb-2.5">
                  {lang === 'hi' ? item.titleHi : item.titleEn}
                </h2>

                {/* Required Login Credentials + Direct Path Box */}
                <div className="rounded-lg bg-slate-50 dark:bg-[#08101e] border border-slate-200 dark:border-[#1c2b47] px-3.5 py-2.5 mb-3.5 space-y-1.5 text-xs">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
                    <div className="flex items-start sm:items-center gap-2 text-slate-800 dark:text-slate-100">
                      <KeyRound className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5 sm:mt-0" />
                      <span>
                        <strong>{lang === 'hi' ? 'ज़रूरी जानकारी:' : 'Credentials Needed:'}</strong>{' '}
                        {lang === 'hi' ? item.loginRequiredHi : item.loginRequiredEn}
                      </span>
                    </div>
                    <span className="text-amber-700 dark:text-amber-300 font-semibold whitespace-nowrap">
                      {lang === 'hi' ? item.examDateHi : item.examDateEn}
                    </span>
                  </div>

                  <div className="flex items-start gap-2 text-slate-600 dark:text-slate-300 pt-1 border-t border-slate-200/70 dark:border-[#18253f]">
                    <Compass className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400 shrink-0 mt-0.5" />
                    <span>{lang === 'hi' ? item.howToOpenHi : item.howToOpenEn}</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={sanitizeExternalUrl(item.directDownloadUrl)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
                      isDirectForm
                        ? 'bg-emerald-600 hover:bg-emerald-500'
                        : 'bg-cyan-600 hover:bg-cyan-500'
                    }`}
                  >
                    <IdCard className="w-4 h-4 shrink-0" />
                    <span>
                      {isDirectForm
                        ? lang === 'hi'
                          ? 'सीधा लॉगिन / रोल नंबर फॉर्म खोलें'
                          : 'Open Direct Login / Roll No. Form'
                        : lang === 'hi'
                          ? 'आधिकारिक एडमिट कार्ड पेज खोलें'
                          : 'Open Official Admit Card Page'}
                    </span>
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                  </a>

                  <FormFillButton
                    lang={lang}
                    name={item.titleEn}
                    slug={item.id}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs sm:text-sm font-bold transition-colors whitespace-nowrap"
                  />

                  {item.directPdfUrl && (
                    <a
                      href={sanitizeExternalUrl(item.directPdfUrl)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-blue-300 dark:border-blue-800/70 bg-blue-50/70 dark:bg-blue-950/30 text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-950/60 text-xs font-semibold transition-colors whitespace-nowrap"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>{lang === 'hi' ? 'लाइव नोटिस PDF' : 'Live Notice PDF'}</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}

                  {activeLoginSearchUrl && (
                    <a
                      href={activeLoginSearchUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-[#2a3b5a] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#14223a] text-xs font-medium transition-colors whitespace-nowrap"
                    >
                      <Search className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                      <span>
                        {lang === 'hi'
                          ? 'सीधा लाइव एग्जाम लॉगिन खोजें'
                          : 'Find Active Exam Login Link'}
                      </span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}

                  {linkedJob && (
                    <button
                      type="button"
                      onClick={() => onSelectJob(linkedJob)}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-lg text-cyan-700 dark:text-cyan-400 hover:underline text-xs font-semibold cursor-pointer sm:ml-auto"
                    >
                      <span>{lang === 'hi' ? 'संबंधित भर्ती देखें' : 'View Related Vacancy'}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </article>
            );
          })
        )}
      </section>
    </div>
  );
}
