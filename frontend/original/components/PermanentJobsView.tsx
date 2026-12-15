import React, { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  Search,
  MapPin,
  GraduationCap,
  ExternalLink,
  FileText,
  IdCard,
  ShieldCheck,
  IndianRupee,
  Calendar,
  Users,
  X,
  Printer,
  CheckCircle2,
  RotateCcw,
  RefreshCw,
  Sparkles,
  LogIn,
  BookOpenCheck,
} from 'lucide-react';
import type { LanguageMode } from '../types/job';
import {
  type PermanentGovtJob,
  type PermanentJobCategory,
  type PermanentQualTag,
} from '../data/permanentJobs';
import { usePaginatedCatalog } from '../../services/usePaginatedCatalog';
import { isDateExpired, sanitizeExternalUrl } from '../utils/jobHelpers';
import { LiveOfficialPdfPanel } from './LiveOfficialPdfPanel';
import { SyllabusModal } from './SyllabusModal';
import { isLocalhostAdmin } from '../utils/adminEnv';
import { FormFillButton } from './FormFillButton';

interface PermanentSyncStatus {
  enabled: boolean;
  intervalHours: number;
  lastSyncedAt: string | null;
  lastAddedCount: number;
  liveNoticeCount: number;
  sourcesChecked: string[];
}

interface PermanentJobsViewProps {
  lang: LanguageMode;
  onOpenPermanentAdmitCards: () => void;
}

const CATEGORY_TABS: Array<{
  id: 'all' | PermanentJobCategory;
  en: string;
  hi: string;
}> = [
  { id: 'all', en: 'All Permanent', hi: 'सभी परमानेंट' },
  { id: 'central-ssc-upsc', en: 'SSC / UPSC / Post', hi: 'SSC / UPSC / डाक' },
  { id: 'railway-banking', en: 'Railway & Banking', hi: 'रेलवे व बैंकिंग' },
  { id: 'police-defence', en: 'Police & Defence', hi: 'पुलिस व डिफेंस' },
  { id: 'state-psc-ssc', en: 'State PSC & SSC', hi: 'राज्य PSC व SSC' },
  { id: 'teaching-medical', en: 'Teaching & Medical', hi: 'शिक्षक व मेडिकल' },
  { id: 'court-psu', en: 'Courts & PSUs', hi: 'कोर्ट व PSU' },
];

const QUAL_OPTIONS: Array<'All' | PermanentQualTag> = [
  'All',
  '10th Pass',
  '12th Pass',
  'ITI / Diploma',
  'Graduation',
  'B.Ed / TET',
  'Nursing / Medical',
];

function escapeHtml(val: string): string {
  return String(val || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function extractHost(url: string): string {
  try {
    return new URL(sanitizeExternalUrl(url)).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

export function PermanentJobsView({
  lang,
  onOpenPermanentAdmitCards,
}: PermanentJobsViewProps) {
  const [jobsList, setJobsList] = useState<PermanentGovtJob[]>([]);
  const [syncStatus, setSyncStatus] = useState<PermanentSyncStatus | null>(null);
  const [syncing, setSyncing] = useState(false);
  const showLocalSync = isLocalhostAdmin();
  const [syncMessage, setSyncMessage] = useState<string | null>(null);

  const [regionScope, setRegionScope] = useState<'all' | 'central' | 'state' | 'ut'>('all');
  const [category, setCategory] = useState<'all' | PermanentJobCategory>('all');
  const [stateFilter, setStateFilter] = useState<string>('All');
  const [qualFilter, setQualFilter] = useState<'All' | PermanentQualTag>('All');
  const [latestOnly, setLatestOnly] = useState(false);
  const [query, setQuery] = useState('');
  const [showArchived, setShowArchived] = useState(false);
  const [noticeJob, setNoticeJob] = useState<PermanentGovtJob | null>(null);
  const [syllabusJob, setSyllabusJob] = useState<PermanentGovtJob | null>(null);

  const permanentParams = new URLSearchParams({
    q: query,
    regionScope,
    category,
    state: stateFilter,
    qualification: qualFilter,
    latestOnly: String(latestOnly),
    showArchived: String(showArchived),
  });
  const permanentCatalog = usePaginatedCatalog<PermanentGovtJob>(`/api/catalog/permanent?${permanentParams}`);

  useEffect(() => {
    setJobsList(permanentCatalog.items);
  }, [permanentCatalog.items]);

  const handleSyncLatestPermanent = async () => {
    if (syncing) return;
    setSyncing(true);
    setSyncMessage(null);
    try {
      const resp = await fetch('/api/sync-live-permanent-jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ region: regionScope, category }),
      });
      const data = await resp.json();
      if (resp.ok && Array.isArray(data.jobs)) {
        setJobsList(data.jobs);
        if (data.syncStatus) setSyncStatus(data.syncStatus);
        setSyncMessage(
          data.addedJobs?.length > 0
            ? lang === 'hi'
              ? `${data.addedJobs.length} नई लाइव परमानेंट भर्ती नोटिस मिलीं और सबसे ऊपर जोड़ दी गईं!`
              : `${data.addedJobs.length} new live permanent recruitment notice(s) added at top!`
            : lang === 'hi'
              ? 'सभी आधिकारिक बोर्ड चेक हो गए — पोर्टल पूरी तरह अप-टू-डेट है।'
              : data.notice || 'All official permanent boards checked — portal is up to date.'
        );
      } else {
        setSyncMessage(
          lang === 'hi'
            ? 'लाइव चेक अभी अस्थायी रूप से व्यस्त है, कृपया थोड़ी देर बाद पुनः प्रयास करें।'
            : data.error || 'Live sync is temporarily busy. Please retry shortly.'
        );
      }
    } catch {
      setSyncMessage(
        lang === 'hi'
          ? 'नेटवर्क त्रुटि — कृपया पुनः प्रयास करें।'
          : 'Network issue while checking latest boards.'
      );
    } finally {
      setSyncing(false);
    }
  };

  const activeJobs = useMemo(
    () => jobsList.filter((j) => !isDateExpired(j.isoLastDate)),
    [jobsList]
  );
  const expiredJobs = useMemo(
    () => jobsList.filter((j) => isDateExpired(j.isoLastDate)),
    [jobsList]
  );

  const sourceList = showArchived ? jobsList : activeJobs;

  const latestLiveJobs = Array.isArray(permanentCatalog.summary?.latestLiveJobs)
    ? permanentCatalog.summary.latestLiveJobs as PermanentGovtJob[]
    : activeJobs.filter((j) => j.isNew || (j.sourceMethod && j.sourceMethod !== 'verified-catalog'));

  const regionCounts = useMemo(() => {
    const apiCounts = permanentCatalog.summary?.regionCounts;
    if (apiCounts && typeof apiCounts === 'object') {
      const counts = apiCounts as Record<string, unknown>;
      if (
        ['all', 'central', 'state', 'ut', 'uniqueStates', 'uniqueUts']
          .every(key => typeof counts[key] === 'number')
      ) {
        return counts as {
          all: number;
          central: number;
          state: number;
          ut: number;
          uniqueStates: number;
          uniqueUts: number;
        };
      }
    }
    const central = sourceList.filter((j) => j.regionType === 'central').length;
    const state = sourceList.filter((j) => j.regionType === 'state').length;
    const ut = sourceList.filter((j) => j.regionType === 'ut').length;
    const uniqueStates = new Set(
      sourceList.filter((j) => j.regionType === 'state').map((j) => j.state)
    ).size;
    const uniqueUts = new Set(
      sourceList.filter((j) => j.regionType === 'ut').map((j) => j.state)
    ).size;
    return { all: sourceList.length, central, state, ut, uniqueStates, uniqueUts };
  }, [permanentCatalog.summary, sourceList]);

  const statesList = useMemo(() => {
    const apiStates = permanentCatalog.summary?.states;
    if (Array.isArray(apiStates) && apiStates.every(state => typeof state === 'string')) return apiStates;
    const set = new Set(sourceList.map((j) => j.state));
    const arr = Array.from(set).filter((s) => s !== 'All India').sort();
    return ['All', 'All India', ...arr];
  }, [permanentCatalog.summary, sourceList]);

  const archivedCount = typeof permanentCatalog.summary?.expiredCount === 'number'
    ? permanentCatalog.summary.expiredCount
    : expiredJobs.length;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return sourceList.filter((job) => {
      if (latestOnly && !job.isNew && (!job.sourceMethod || job.sourceMethod === 'verified-catalog')) {
        return false;
      }
      if (regionScope !== 'all' && job.regionType !== regionScope) return false;
      if (category !== 'all' && job.category !== category) return false;
      if (stateFilter !== 'All' && job.state !== stateFilter) return false;
      if (qualFilter !== 'All' && !job.qualificationTags.includes(qualFilter)) return false;
      if (!q) return true;
      return [
        job.titleEn,
        job.titleHi,
        job.board,
        job.boardShort,
        job.state,
        job.majorExamsEn,
        job.majorExamsHi,
        job.qualificationEn,
      ]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [sourceList, latestOnly, regionScope, category, stateFilter, qualFilter, query]);

  const hasActiveFilter =
    latestOnly ||
    regionScope !== 'all' ||
    category !== 'all' ||
    stateFilter !== 'All' ||
    qualFilter !== 'All' ||
    query.trim().length > 0;

  const resetFilters = () => {
    setLatestOnly(false);
    setRegionScope('all');
    setCategory('all');
    setStateFilter('All');
    setQualFilter('All');
    setQuery('');
  };

  const handlePrintPermanentSheet = (job: PermanentGovtJob) => {
    try {
      const html = `<!DOCTYPE html>
<html lang="${lang}">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(job.titleEn)} | fillupo.in</title>
<style>
  body { font-family: Arial, Helvetica, sans-serif; color: #0f172a; margin: 24px; line-height: 1.5; font-size: 13px; }
  .head { border-bottom: 2px solid #059669; padding-bottom: 10px; margin-bottom: 14px; }
  .kicker { font-size: 11px; font-weight: bold; color: #059669; text-transform: uppercase; }
  h1 { font-size: 18px; margin: 4px 0; }
  table { width: 100%; border-collapse: collapse; margin-top: 12px; }
  th, td { border: 1px solid #cbd5e1; padding: 8px 10px; text-align: left; vertical-align: top; }
  th { background: #f1f5f9; width: 28%; }
  .foot { margin-top: 18px; font-size: 11px; color: #475569; border-top: 1px dashed #94a3b8; padding-top: 8px; }
</style>
</head>
<body>
  <div class="head">
    <div class="kicker">Permanent Government Recruitment · ${escapeHtml(job.state)} · ${escapeHtml(job.board)}</div>
    <h1>${escapeHtml(job.titleEn)}</h1>
    <div>${escapeHtml(job.titleHi)}</div>
  </div>
  <table>
    <tbody>
      <tr><th>Major Exams Covered</th><td>${escapeHtml(job.majorExamsEn)}</td></tr>
      <tr><th>Vacancies (Annual/Active)</th><td>${escapeHtml(job.vacanciesSummary)}</td></tr>
      <tr><th>Pay Scale (7th CPC)</th><td>${escapeHtml(job.payScaleEn)}</td></tr>
      <tr><th>Qualification</th><td>${escapeHtml(job.qualificationEn)}</td></tr>
      <tr><th>Age Limit</th><td>${escapeHtml(job.ageLimit)}</td></tr>
      <tr><th>Application Fee</th><td>${escapeHtml(job.feeSummary)}</td></tr>
      <tr><th>Important Dates</th><td>Start: ${escapeHtml(job.startDate)} | Active Till: ${escapeHtml(job.lastDate)}</td></tr>
      <tr><th>Selection Process</th><td>${escapeHtml(job.selectionProcessEn)}</td></tr>
      <tr><th>Official Apply Portal</th><td>${escapeHtml(job.applyUrl)}</td></tr>
      <tr><th>Official Board Site</th><td>${escapeHtml(job.officialPortalUrl)}</td></tr>
    </tbody>
  </table>
  <div class="foot">Generated via fillupo.in (All-India Permanent & Samvida Govt Jobs Portal). Verify final notification PDF on official government website before applying.</div>
</body>
</html>`;
      const iframe = document.createElement('iframe');
      iframe.style.position = 'fixed';
      iframe.style.width = '0';
      iframe.style.height = '0';
      iframe.style.border = '0';
      document.body.appendChild(iframe);
      const doc = iframe.contentWindow?.document;
      if (doc && iframe.contentWindow) {
        doc.open();
        doc.write(html);
        doc.close();
        setTimeout(() => {
          iframe.contentWindow?.focus();
          iframe.contentWindow?.print();
          setTimeout(() => {
            if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
          }, 800);
        }, 250);
      }
    } catch {
      // Ignore print errors
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6 min-w-0">
      {/* Header */}
      <section className="pb-5 border-b border-slate-200 dark:border-[#18243b]">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
          <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
            <Building2 className="w-3.5 h-3.5" />
            <span>
              {lang === 'hi'
                ? `केंद्र सरकार + सभी ${regionCounts.uniqueStates} राज्य + सभी ${regionCounts.uniqueUts} केंद्र शासित प्रदेश (100% भारत कवर)`
                : `Central Govt + All ${regionCounts.uniqueStates} States + All ${regionCounts.uniqueUts} UTs (100% India Coverage)`}
            </span>
          </p>
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-cyan-700 dark:text-cyan-400">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>
              {lang === 'hi'
                ? 'संविदा नौकरियों से बिल्कुल अलग सेक्शन · ऑटो-एक्सपायरी चालू'
                : 'Strictly Separate from Samvida · Auto-Expiry Active'}
            </span>
          </span>
        </div>

        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight mb-2">
          {lang === 'hi'
            ? 'परमानेंट सरकारी नौकरियां 2026–27 — केंद्र व सभी 28 राज्य + 8 केंद्र शासित प्रदेश'
            : 'All-India Permanent Govt Jobs 2026–27 — Central + All 28 States & 8 UTs'}
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 max-w-4xl leading-relaxed">
          {lang === 'hi'
            ? 'यहाँ भारत की सभी स्थायी (Permanent) सरकारी भर्तियाँ एक जगह हैं — SSC, Railway RRB, UPSC, IBPS, SBI, Army/CAPF, India Post, KVS/NVS, AIIMS NORCET, ISRO/DRDO के साथ-साथ सभी 28 राज्यों और 8 केंद्र शासित प्रदेशों के आधिकारिक बोर्ड। हर Apply Online बटन सीधा Login / OTR / Registration पेज खोलता है।'
            : 'Every Permanent Government Recruitment Board across India in one place — SSC, Railway RRB, UPSC, IBPS, SBI, Defence/CAPF, India Post, KVS/NVS, AIIMS NORCET, ISRO/DRDO plus all 28 States and 8 UTs. Apply Online buttons open direct Candidate Login / OTR / Registration portals.'}
        </p>
      </section>

      {/* Latest Live Permanent Vacancies Spotlight + Auto-Sync Strip */}
      <section className="rounded-xl border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50/60 dark:bg-emerald-950/20 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
              <Sparkles className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>
                {lang === 'hi'
                  ? `ताज़ा परमानेंट भर्तियाँ — लाइव ऑटो-अपडेट (${latestLiveJobs.length} नई नोटिस)`
                  : `Latest Permanent Releases — Auto-Synced Live (${latestLiveJobs.length} New Notices)`}
              </span>
            </div>
            <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5">
              {syncStatus?.lastSyncedAt
                ? lang === 'hi'
                  ? `हर ${syncStatus.intervalHours} घंटे में ऑटो-चेक चालू · पिछला अपडेट: ${new Date(syncStatus.lastSyncedAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}`
                  : `Auto-scans official boards every ${syncStatus.intervalHours}h · Last checked: ${new Date(syncStatus.lastSyncedAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}`
                : lang === 'hi'
                  ? 'आधिकारिक सरकारी वेबसाइटों से हर 3 घंटे में नई परमानेंट भर्तियाँ अपने आप सबसे ऊपर जुड़ती हैं।'
                  : 'Automatically scans official government boards every 3 hours and pins brand-new notices on top.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {latestLiveJobs.length > 0 && (
              <button
                type="button"
                onClick={() => setLatestOnly((v) => !v)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                  latestOnly
                    ? 'bg-emerald-600 border-emerald-600 text-white'
                    : 'bg-white dark:bg-[#0d1626] border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100/70 dark:hover:bg-emerald-950/40'
                }`}
              >
                {latestOnly
                  ? lang === 'hi'
                    ? 'सभी बोर्ड दिखाएं'
                    : 'Show All Boards'
                  : lang === 'hi'
                    ? `केवल नई भर्तियाँ (${latestLiveJobs.length})`
                    : `Latest Only (${latestLiveJobs.length})`}
              </button>
            )}
            {showLocalSync && (
              <button
                type="button"
                onClick={handleSyncLatestPermanent}
                disabled={syncing}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
                <span>
                  {syncing
                    ? lang === 'hi'
                      ? 'लाइव स्कैन जारी...'
                      : 'Scanning Live...'
                    : lang === 'hi'
                      ? 'ताज़ा भर्तियाँ सिंक करें (Local)'
                      : 'Sync Latest Live (Local)'}
                </span>
              </button>
            )}
          </div>
        </div>

        {syncMessage && (
          <p className="text-xs font-medium text-emerald-800 dark:text-emerald-300 bg-white/80 dark:bg-[#091221] border border-emerald-200 dark:border-emerald-800/60 rounded-lg px-3 py-2">
            {syncMessage}
          </p>
        )}

        {latestLiveJobs.length > 0 && (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {latestLiveJobs.slice(0, 3).map((item) => (
              <div
                key={`spot-${item.id}`}
                className="rounded-lg bg-white dark:bg-[#091221] border border-emerald-200/80 dark:border-[#1c2b47] p-3 flex flex-col justify-between gap-2"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-[11px] mb-1">
                    <span className="font-bold text-emerald-700 dark:text-emerald-400">
                      NEW · {item.boardShort}
                    </span>
                    <span className="text-slate-500 dark:text-slate-400 tabular-nums">
                      {item.postedDate || item.startDate}
                    </span>
                  </div>
                  <p className="text-xs font-bold text-slate-900 dark:text-white leading-snug line-clamp-2">
                    {lang === 'hi' ? item.titleHi : item.titleEn}
                  </p>
                </div>
                <div className="flex items-center gap-2 pt-1">
                  {item.directPdfUrl && (
                    <a
                      href={sanitizeExternalUrl(item.directPdfUrl)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-cyan-700 dark:text-cyan-400 hover:underline"
                    >
                      <FileText className="w-3 h-3" />
                      <span>{lang === 'hi' ? 'असली PDF' : 'Real PDF'}</span>
                    </a>
                  )}
                  <a
                    href={sanitizeExternalUrl(item.applyUrl)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-400 hover:underline ml-auto"
                  >
                    <span>{lang === 'hi' ? 'लॉगिन / आवेदन' : 'Login / Apply'}</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Region Scope Quick Switcher */}
      <section className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {(
          [
            {
              id: 'all',
              en: `All India + States (${regionCounts.all})`,
              hi: `संपूर्ण भारत (${regionCounts.all})`,
              subEn: 'Central + 28 States + 8 UTs',
              subHi: 'केंद्र + 28 राज्य + 8 UT',
            },
            {
              id: 'central',
              en: `Central Boards (${regionCounts.central})`,
              hi: `केंद्र सरकार (${regionCounts.central})`,
              subEn: 'SSC, RRB, UPSC, IBPS, Army',
              subHi: 'SSC, रेलवे, UPSC, बैंक, सेना',
            },
            {
              id: 'state',
              en: `All 28 States (${regionCounts.state})`,
              hi: `सभी 28 राज्य (${regionCounts.state})`,
              subEn: 'UP, Bihar, MP, Raj, MH, South & NE',
              subHi: 'UP, बिहार, MP, राज., दक्षिण व पूर्वोत्तर',
            },
            {
              id: 'ut',
              en: `All 8 UTs (${regionCounts.ut})`,
              hi: `सभी 8 केंद्र शासित (${regionCounts.ut})`,
              subEn: 'Delhi, J&K, Chd, Ladakh, PY, A&N, DNH, LD',
              subHi: 'दिल्ली, J&K, चंडीगढ़, लद्दाख, पुदुचेरी आदि',
            },
          ] as const
        ).map((box) => {
          const active = regionScope === box.id;
          return (
            <button
              key={box.id}
              type="button"
              onClick={() => {
                setRegionScope(box.id);
                setStateFilter('All');
              }}
              className={`text-left p-3 sm:p-3.5 rounded-xl border-2 transition-colors cursor-pointer ${
                active
                  ? 'bg-emerald-50 dark:bg-emerald-950/35 border-emerald-600 dark:border-emerald-500'
                  : 'bg-white dark:bg-[#0d1626] border-slate-200 dark:border-[#1c2a44] hover:border-emerald-500/50'
              }`}
            >
              <div className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                {lang === 'hi' ? box.hi : box.en}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                {lang === 'hi' ? box.subHi : box.subEn}
              </div>
            </button>
          );
        })}
      </section>

      {/* Category Filter Strip */}
      <section className="flex flex-wrap items-center gap-2">
        {CATEGORY_TABS.map((tab) => {
          const active = category === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setCategory(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-emerald-600 border-emerald-600 text-white'
                  : 'bg-white dark:bg-[#0d1626] border-slate-200 dark:border-[#1c2a44] text-slate-700 dark:text-slate-300 hover:border-emerald-500/60'
              }`}
            >
              {lang === 'hi' ? tab.hi : tab.en}
            </button>
          );
        })}

        <button
          type="button"
          onClick={onOpenPermanentAdmitCards}
          className="ml-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-600/10 dark:bg-cyan-500/15 border border-cyan-500/40 text-cyan-700 dark:text-cyan-300 text-xs font-semibold hover:bg-cyan-600/20 cursor-pointer whitespace-nowrap"
        >
          <IdCard className="w-3.5 h-3.5" />
          <span>{lang === 'hi' ? 'परमानेंट एडमिट कार्ड देखें' : 'Permanent Admit Cards'}</span>
        </button>
      </section>

      {/* Search + State Dropdown (All 36 States/UTs) + Qualification Dropdown */}
      <section className="grid sm:grid-cols-12 gap-2.5 items-center">
        <div className="sm:col-span-5 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              lang === 'hi'
                ? 'राज्य या परीक्षा खोजें (SSC, रेलवे, UP Police, BPSC, Lekhpal, TNPSC, DSSSB...)'
                : 'Search State or Exam (SSC, RRB, UP Police, BPSC, Lekhpal, TNPSC, DSSSB...)'
            }
            className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-white dark:bg-[#0d1626] border border-slate-300 dark:border-[#213250] text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-emerald-500"
          />
        </div>

        <div className="sm:col-span-4 relative">
          <MapPin className="w-4 h-4 text-emerald-600 dark:text-emerald-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <select
            aria-label="Filter Permanent Jobs by State or UT"
            value={stateFilter}
            onChange={(e) => setStateFilter(e.target.value)}
            className="w-full pl-9 pr-3 py-2.5 rounded-lg bg-white dark:bg-[#0d1626] border border-slate-300 dark:border-[#213250] text-sm text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500 cursor-pointer"
          >
            {statesList.map((st) => (
              <option key={st} value={st}>
                {st === 'All'
                  ? lang === 'hi'
                    ? 'सभी 28 राज्य + 8 केंद्र शासित + केंद्र'
                    : 'All 28 States + 8 UTs + Central'
                  : st === 'All India'
                    ? lang === 'hi'
                      ? 'ऑल इंडिया (केंद्र सरकार)'
                      : 'All India (Central Govt)'
                    : st}
              </option>
            ))}
          </select>
        </div>

        <div className="sm:col-span-3 relative">
          <GraduationCap className="w-4 h-4 text-cyan-600 dark:text-cyan-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <select
            aria-label="Filter Permanent Jobs by Qualification"
            value={qualFilter}
            onChange={(e) => setQualFilter(e.target.value as 'All' | PermanentQualTag)}
            className="w-full pl-9 pr-3 py-2.5 rounded-lg bg-white dark:bg-[#0d1626] border border-slate-300 dark:border-[#213250] text-sm text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500 cursor-pointer"
          >
            {QUAL_OPTIONS.map((q) => (
              <option key={q} value={q}>
                {q === 'All' ? (lang === 'hi' ? 'सभी योग्यताएं' : 'All Qualifications') : q}
              </option>
            ))}
          </select>
        </div>
      </section>

      {/* Results Count + Reset + Archive Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
        <span>
          {lang === 'hi'
            ? `${permanentCatalog.total} परमानेंट सरकारी भर्ती बोर्ड दिख रहे हैं`
            : `Showing ${permanentCatalog.total} verified Permanent Govt recruitment boards`}
        </span>
        <div className="flex items-center gap-3">
          {hasActiveFilter && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 text-cyan-700 dark:text-cyan-400 hover:underline font-medium cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{lang === 'hi' ? 'फ़िल्टर हटाएं' : 'Reset Filters'}</span>
            </button>
          )}
          {archivedCount > 0 && (
            <button
              type="button"
              onClick={() => setShowArchived((v) => !v)}
              className="hover:text-emerald-600 dark:hover:text-emerald-400 cursor-pointer"
            >
              {showArchived
                ? lang === 'hi'
                  ? 'केवल सक्रिय दिखाएं'
                  : 'Active Only'
                : lang === 'hi'
                  ? `समाप्त (${archivedCount})`
                  : `Archive (${archivedCount})`}
            </button>
          )}
        </div>
      </div>

      {/* Permanent Jobs Cards Grid */}
      <section className="grid gap-4">
        {filtered.length === 0 ? (
          <div className="bg-white dark:bg-[#0d1626] border border-slate-200 dark:border-[#1c2a44] rounded-xl p-8 text-center text-sm text-slate-500 dark:text-slate-400">
            {permanentCatalog.loading
              ? lang === 'hi' ? 'भर्तियाँ लोड हो रही हैं…' : 'Loading vacancies…'
              : lang === 'hi'
                ? 'इस फ़िल्टर में कोई परमानेंट भर्ती नहीं मिली। कृपया फ़िल्टर बदलें।'
                : 'No permanent govt vacancies match this filter. Try clearing filters.'}
          </div>
        ) : (
          filtered.map((job) => (
            <article
              key={job.id}
              className="bg-white dark:bg-[#0d1626] border border-slate-200 dark:border-[#1c2a44] hover:border-emerald-500/60 rounded-xl p-4 sm:p-5 transition-colors"
            >
              {/* Metadata Kicker */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs mb-2">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  {job.isNew && (
                    <span className="font-bold text-rose-600 dark:text-rose-400 uppercase tracking-wide">
                      NEW · {job.postedDate || job.startDate}
                    </span>
                  )}
                  <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                    {job.regionType === 'central'
                      ? lang === 'hi'
                        ? 'केंद्र सरकार (परमानेंट)'
                        : 'Central Permanent'
                      : job.regionType === 'ut'
                        ? lang === 'hi'
                          ? 'केंद्र शासित (परमानेंट)'
                          : 'UT Permanent'
                        : lang === 'hi'
                          ? 'राज्य सरकार (परमानेंट)'
                          : 'State Permanent'}
                  </span>
                  <span className="text-slate-400">·</span>
                  <span className="font-semibold text-slate-700 dark:text-slate-200">
                    {job.state}
                  </span>
                  <span className="text-slate-400">·</span>
                  <span className="text-slate-500 dark:text-slate-400">{job.boardShort}</span>
                </div>
                <span className="text-amber-700 dark:text-amber-300 font-semibold tabular-nums">
                  {lang === 'hi' ? 'सक्रिय अवधि:' : 'Active Till:'} {job.lastDate}
                </span>
              </div>

              {/* Title */}
              <h2 className="text-base sm:text-xl font-bold text-slate-900 dark:text-emerald-300 leading-snug mb-1.5">
                {lang === 'hi' ? job.titleHi : job.titleEn}
              </h2>

              {/* Major Exams */}
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mb-3.5 leading-relaxed">
                <strong className="text-slate-800 dark:text-slate-200">
                  {lang === 'hi' ? 'प्रमुख परीक्षाएं:' : 'Major Exams:'}
                </strong>{' '}
                {lang === 'hi' ? job.majorExamsHi : job.majorExamsEn}
              </p>

              {/* 4-Column Data Strip */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 py-3 border-y border-slate-100 dark:border-[#18253d] mb-3.5 text-xs">
                <div>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1 mb-0.5">
                    <Users className="w-3 h-3 text-emerald-500" />
                    <span>{lang === 'hi' ? 'कुल संभावित पद' : 'Vacancies'}</span>
                  </span>
                  <span className="font-semibold text-slate-900 dark:text-white tabular-nums">
                    {job.vacanciesSummary}
                  </span>
                </div>
                <div>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1 mb-0.5">
                    <IndianRupee className="w-3 h-3 text-emerald-500" />
                    <span>{lang === 'hi' ? 'वेतनमान (7वां वेतन)' : 'Pay Scale (7th CPC)'}</span>
                  </span>
                  <span className="font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                    {lang === 'hi' ? job.payScaleHi : job.payScaleEn}
                  </span>
                </div>
                <div>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1 mb-0.5">
                    <Calendar className="w-3 h-3 text-amber-500" />
                    <span>{lang === 'hi' ? 'आयु सीमा' : 'Age Limit'}</span>
                  </span>
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {job.ageLimit}
                  </span>
                </div>
                <div>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 block mb-0.5">
                    {lang === 'hi' ? 'आवेदन शुल्क' : 'Application Fee'}
                  </span>
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {job.feeSummary}
                  </span>
                </div>
              </div>

              {/* Qualification + Selection Process */}
              <div className="space-y-1 text-xs text-slate-600 dark:text-slate-300 mb-4">
                <p>
                  <strong className="text-slate-800 dark:text-slate-200">
                    {lang === 'hi' ? 'योग्यता:' : 'Qualification:'}
                  </strong>{' '}
                  {lang === 'hi' ? job.qualificationHi : job.qualificationEn}
                </p>
                <p>
                  <strong className="text-slate-800 dark:text-slate-200">
                    {lang === 'hi' ? 'चयन प्रक्रिया:' : 'Selection:'}
                  </strong>{' '}
                  {lang === 'hi' ? job.selectionProcessHi : job.selectionProcessEn}
                </p>
              </div>

              {/* Direct Login / OTR Registration Hint */}
              {(job.applyNoteEn || job.applyNoteHi) && (
                <p className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5 mb-2.5">
                  <LogIn className="w-3.5 h-3.5 shrink-0" />
                  <span>{lang === 'hi' ? job.applyNoteHi || job.applyNoteEn : job.applyNoteEn}</span>
                </p>
              )}

              {/* Actions */}
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={sanitizeExternalUrl(job.applyUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap"
                >
                  <span>
                    {lang === 'hi' ? 'अप्लाई ऑनलाइन (लॉगिन / रजिस्ट्रेशन)' : 'Apply Online (Login / Register)'}
                  </span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>

                <FormFillButton
                  lang={lang}
                  name={job.titleEn}
                  slug={job.slug}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs sm:text-sm font-bold transition-colors whitespace-nowrap"
                />

                <button
                  type="button"
                  onClick={() => setNoticeJob(job)}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-[#2a3b5a] text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#14223a] text-xs sm:text-sm font-medium transition-colors whitespace-nowrap cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                  <span>{lang === 'hi' ? 'ऑफिशियल नोटिस / PDF' : 'Official PDF / Details'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setSyllabusJob(job)}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#163570] hover:bg-[#0f295c] text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
                >
                  <BookOpenCheck className="w-3.5 h-3.5 text-emerald-300" />
                  <span>{lang === 'hi' ? 'सिलेबस व पैटर्न (Syllabus)' : 'Syllabus & Pattern'}</span>
                </button>

                {job.officialPortalUrl !== job.applyUrl && (
                  <a
                    href={sanitizeExternalUrl(job.officialPortalUrl)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-[#243656] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#14223a] text-xs font-medium whitespace-nowrap"
                  >
                    <span>{lang === 'hi' ? 'अन्य आधिकारिक पोर्टल' : 'Second Board Site'}</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}

                {job.admitCardAvailable && (
                  <button
                    type="button"
                    onClick={onOpenPermanentAdmitCards}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-cyan-700 dark:text-cyan-400 hover:underline text-xs font-semibold cursor-pointer sm:ml-auto whitespace-nowrap"
                  >
                    <IdCard className="w-3.5 h-3.5" />
                    <span>{lang === 'hi' ? 'सीधा एडमिट कार्ड' : 'Direct Admit Card'}</span>
                  </button>
                )}
              </div>
            </article>
          ))
        )}
      </section>
      {permanentCatalog.error && (
        <div role="alert" className="rounded-xl border border-rose-300/40 bg-rose-50 p-4 text-sm text-rose-700 dark:bg-rose-950/20 dark:text-rose-300">
          <span>{permanentCatalog.error}</span>
          <button type="button" onClick={permanentCatalog.retry} className="ml-3 font-semibold underline">
            {lang === 'hi' ? 'फिर से कोशिश करें' : 'Retry'}
          </button>
        </div>
      )}
      {permanentCatalog.hasMore && (
        <>
          <div ref={permanentCatalog.sentinelRef} className="h-2" aria-hidden="true" />
          {typeof IntersectionObserver === 'undefined' && (
            <button type="button" onClick={permanentCatalog.loadMore} className="mx-auto block rounded-lg border px-4 py-2 text-sm">
              {lang === 'hi' ? 'और भर्तियाँ लोड करें' : 'Load more vacancies'}
            </button>
          )}
        </>
      )}
      {permanentCatalog.loading && filtered.length > 0 && (
        <p className="py-3 text-center text-xs text-slate-500">
          {lang === 'hi' ? 'अगली भर्तियाँ लोड हो रही हैं…' : 'Loading more vacancies…'}
        </p>
      )}

      {/* In-App Official Notice & Print PDF Modal */}
      {noticeJob && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
          onClick={() => setNoticeJob(null)}
        >
          <div
            className="w-full max-w-2xl bg-white dark:bg-[#0d1626] border border-slate-200 dark:border-[#1f3152] rounded-2xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-200 dark:border-[#1a2842] bg-slate-50 dark:bg-[#091221] flex items-start justify-between gap-3">
              <div>
                <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>
                    {noticeJob.board} · {noticeJob.state}
                  </span>
                </div>
                <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white mt-1 leading-snug">
                  {lang === 'hi' ? noticeJob.titleHi : noticeJob.titleEn}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setNoticeJob(null)}
                aria-label="Close Notice"
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200/70 dark:hover:bg-[#14223a] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="px-5 py-3 border-b border-slate-200 dark:border-[#1a2842] flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handlePrintPermanentSheet(noticeJob)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>{lang === 'hi' ? 'नोटिस PDF सेव / प्रिंट करें' : 'Save / Print Notice PDF'}</span>
              </button>

              <a
                href={sanitizeExternalUrl(noticeJob.applyUrl)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
              >
                <span>
                  {lang === 'hi'
                    ? `आधिकारिक साइट (${extractHost(noticeJob.applyUrl)})`
                    : `Official Site (${extractHost(noticeJob.applyUrl)})`}
                </span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>

              <FormFillButton
                lang={lang}
                name={noticeJob.titleEn}
                slug={noticeJob.slug}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition-colors"
              />

              <a
                href={`https://www.google.com/search?q=${encodeURIComponent(
                  `site:${extractHost(noticeJob.officialPortalUrl)} recruitment notification pdf 2026`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 dark:border-[#2a3b5a] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#14223a] text-xs font-medium"
              >
                <Search className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                <span>{lang === 'hi' ? 'ताज़ा PDF खोजें' : 'Latest Official PDF'}</span>
              </a>

              <button
                type="button"
                onClick={() => {
                  const target = noticeJob;
                  setNoticeJob(null);
                  setSyllabusJob(target);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#163570] hover:bg-[#0f295c] text-white text-xs font-semibold cursor-pointer"
              >
                <BookOpenCheck className="w-3.5 h-3.5 text-emerald-300" />
                <span>{lang === 'hi' ? 'सिलेबस PDF देखें' : 'Official Syllabus PDF'}</span>
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4 text-xs sm:text-sm text-slate-700 dark:text-slate-300">
              <LiveOfficialPdfPanel
                portalUrl={noticeJob.officialPortalUrl || noticeJob.applyUrl}
                directPdfUrl={noticeJob.directPdfUrl}
                title={noticeJob.titleEn}
                board={noticeJob.board || noticeJob.boardShort}
                state={noticeJob.state}
                lang={lang}
                accent="emerald"
              />

              <div className="grid sm:grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#08101e] border border-slate-200 dark:border-[#1c2b47]">
                  <div className="text-[11px] text-slate-500">{lang === 'hi' ? 'वेतनमान' : 'Pay Scale'}</div>
                  <div className="font-bold text-emerald-700 dark:text-emerald-400 mt-0.5">
                    {lang === 'hi' ? noticeJob.payScaleHi : noticeJob.payScaleEn}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#08101e] border border-slate-200 dark:border-[#1c2b47]">
                  <div className="text-[11px] text-slate-500">{lang === 'hi' ? 'कुल संभावित पद' : 'Vacancies'}</div>
                  <div className="font-bold text-slate-900 dark:text-white mt-0.5">
                    {noticeJob.vacanciesSummary}
                  </div>
                </div>
              </div>

              <div className="space-y-2 pt-1">
                <p className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                  <span>
                    <strong>{lang === 'hi' ? 'प्रमुख परीक्षाएं:' : 'Major Exams:'}</strong>{' '}
                    {lang === 'hi' ? noticeJob.majorExamsHi : noticeJob.majorExamsEn}
                  </span>
                </p>
                <p className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                  <span>
                    <strong>{lang === 'hi' ? 'योग्यता:' : 'Qualification:'}</strong>{' '}
                    {lang === 'hi' ? noticeJob.qualificationHi : noticeJob.qualificationEn}
                  </span>
                </p>
                <p className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                  <span>
                    <strong>{lang === 'hi' ? 'आयु सीमा व शुल्क:' : 'Age & Fee:'}</strong>{' '}
                    {noticeJob.ageLimit} · {noticeJob.feeSummary}
                  </span>
                </p>
                <p className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                  <span>
                    <strong>{lang === 'hi' ? 'चयन प्रक्रिया:' : 'Selection Process:'}</strong>{' '}
                    {lang === 'hi' ? noticeJob.selectionProcessHi : noticeJob.selectionProcessEn}
                  </span>
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Official Syllabus & Exam Pattern Modal for Permanent Jobs */}
      <SyllabusModal
        target={
          syllabusJob
            ? {
                itemId: syllabusJob.id,
                title: lang === 'hi' ? syllabusJob.titleHi : syllabusJob.titleEn,
                englishTitle: syllabusJob.titleEn,
                department: syllabusJob.board || syllabusJob.boardShort,
                state: syllabusJob.state,
                portalUrl: syllabusJob.officialPortalUrl || syllabusJob.applyUrl,
                sectorOrCategory: `${syllabusJob.category} ${syllabusJob.majorExamsEn}`,
                selectionText: syllabusJob.selectionProcessEn,
                qualificationText: syllabusJob.qualificationEn,
                isPermanent: true,
                mode: 'permanent',
              }
            : null
        }
        lang={lang}
        onClose={() => setSyllabusJob(null)}
      />
    </div>
  );
}
