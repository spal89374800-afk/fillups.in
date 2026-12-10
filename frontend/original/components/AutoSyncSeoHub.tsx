import React, { useState } from 'react';
import {
  RefreshCw,
  ExternalLink,
  Copy,
  Check,
  Globe,
  Clock,
  AlertCircle,
  CheckCircle2,
  ArrowRight,
  FileCode2,
} from 'lucide-react';
import type { AutoSyncStatus, GroundingSource, LanguageMode, SamvidaJob } from '../types/job';
import { buildJobPath, slugifyText } from '../utils/seoManager';

interface AutoSyncSeoHubProps {
  jobs: SamvidaJob[];
  syncStatus: AutoSyncStatus;
  lang: LanguageMode;
  onSyncComplete: (payload: {
    jobs: SamvidaJob[];
    addedJobs: SamvidaJob[];
    sources: GroundingSource[];
    syncStatus: AutoSyncStatus;
    rateLimited?: boolean;
    notice?: string | null;
  }) => void;
  onUpdateAutoConfig: (enabled: boolean, intervalHours: number) => Promise<void>;
  onSelectJob: (job: SamvidaJob) => void;
  onFilterByState: (stateName: string) => void;
}

const FIELD_OPTIONS = [
  'All Fields',
  'Hospital & Medical',
  'Health & NHM',
  'Medical & AIIMS',
  'Anganwadi & ICDS',
  'Outsourcing (Sewayojan / HKRN / UPNL)',
  'Railways & Transport',
  'Defence & ECHS Hospital',
  'Municipal & Panchayat',
  'Banking & PSU',
  'Court & Legal (DLSA)',
  'Teaching & Education',
  'IT & Data Entry',
  'Electricity & Engineering',
  'Agriculture & Pashupalan',
  'Central Govt & SSC',
];

const STATE_OPTIONS = [
  'All India',
  'Uttar Pradesh',
  'Madhya Pradesh',
  'Bihar',
  'Rajasthan',
  'Delhi',
  'Maharashtra',
  'Gujarat',
  'Haryana',
  'Uttarakhand',
  'Jharkhand',
  'Chhattisgarh',
  'West Bengal',
  'Punjab',
  'Odisha',
  'Himachal Pradesh',
  'Jammu & Kashmir',
  'Assam',
  'Karnataka',
  'Tamil Nadu',
  'Telangana',
  'Andhra Pradesh',
  'Kerala',
  'Goa',
  'Chandigarh',
  'Puducherry',
  'Ladakh',
  'Tripura',
  'Meghalaya',
  'Manipur',
  'Mizoram',
  'Nagaland',
  'Arunachal Pradesh',
  'Sikkim',
  'Andaman & Nicobar',
];

const UP_HOSPITAL_OFFICIAL_PORTALS = [
  { name: 'KGMU Lucknow', url: 'https://www.kgmu.org/job.php', posts: 'Staff Nurse, Lab/OT Tech, Project DEO' },
  { name: 'SGPGIMS Lucknow', url: 'https://sgpgims.org.in/Home/Recruitment', posts: 'Research Nurse, Lab Tech, Attendant' },
  { name: 'Dr. RMLIMS Lucknow', url: 'https://www.drrmlims.ac.in/recruitment.php', posts: 'Staff Nurse, Technician, DEO Outsourcing' },
  { name: 'AIIMS Gorakhpur', url: 'https://aiimsgorakhpur.edu.in/recruitment/', posts: 'Project Nurse, Lab Tech, Field Worker' },
  { name: 'AIIMS Raebareli', url: 'https://www.aiimsrbl.edu.in/recruitment', posts: 'Project Nursing, Paramedical & JR' },
  { name: 'UPUMS Saifai (Etawah)', url: 'https://www.upums.ac.in/', posts: 'Trauma Nurse, X-Ray/Lab Tech, DEO' },
  { name: 'IMS-BHU Varanasi', url: 'https://www.bhu.ac.in/Site/Notice/1_2_16_Main-Site-Project-Temporary-Positions', posts: 'Project Nurse, Pharmacist, Lab Tech' },
  { name: 'KSSSCI Cancer Institute', url: 'https://cancerinstitute.edu.in/recruitment.php', posts: 'Oncology Nurse, Radiotherapy Tech' },
  { name: 'DGME UP (40+ New ASMC)', url: 'https://dgme.up.gov.in/', posts: 'District Medical College Samvida Staff' },
  { name: 'UP NHM & ESIC Hospitals', url: 'https://www.esic.gov.in/recruitments', posts: 'ESIC Noida/Kanpur/Lucknow & NHM Samvida' },
];

const UP_OTHER_SAMVIDA_PORTALS = [
  { name: 'BECIL (Central Outsourcing)', url: 'https://www.becil.com/vacancies', posts: 'All-India AIIMS, Ministry DEO, Nurse & MTS' },
  { name: 'UP Sewayojan & E-District', url: 'https://sewayojan.up.nic.in/', posts: 'Tehsil/Collectorate DEO, Van/PWD Outsourcing' },
  { name: 'UPSRTC (UP Roadways)', url: 'https://upsrtc.up.gov.in/', posts: 'Samvida Bus Conductor & Driver' },
  { name: 'UP KGBV & KVS/NVS Walk-in', url: 'https://basiceducation.up.gov.in/', posts: 'Contractual Teacher, Computer Instructor & Nurse' },
  { name: 'UP One Stop Centre & DCPU', url: 'https://mahilakalyan.up.nic.in/', posts: 'Sakhi Case Worker, Counsellor, Childline 1098' },
  { name: 'UPSRLM & Panchayati Raj', url: 'https://srlm.up.gov.in/', posts: 'BC Sakhi, Panchayat Sahayak / DEO, BMM' },
  { name: 'UP Jal Jeevan Mission & PRD', url: 'https://jjmup.org/', posts: 'Pump Operator, Plumber, PRD & Dial 112 IT' },
  { name: 'ICMR / CSIR / DRDO / EdCIL', url: 'https://www.icmr.gov.in/', posts: 'Project Research Staff, Engineer & PSU Contract' },
];

export function AutoSyncSeoHub({
  jobs,
  syncStatus,
  lang,
  onSyncComplete,
  onUpdateAutoConfig,
  onSelectJob,
  onFilterByState,
}: AutoSyncSeoHubProps) {
  const [selectedField, setSelectedField] = useState('All Fields');
  const [selectedState, setSelectedState] = useState('All India');
  const [syncing, setSyncing] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const [copiedPath, setCopiedPath] = useState<string | null>(null);
  const [savingSchedule, setSavingSchedule] = useState(false);

  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://fillupo.in';
  const uniqueStates = Array.from(new Set(jobs.map((j) => j.state))).sort();

  const runLiveSyncFor = async (sector: string, state: string) => {
    setSyncing(true);
    setSyncError(null);
    setSyncMessage(null);
    try {
      const response = await fetch('/api/sync-live-jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sector,
          state,
          limit: 4,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || 'Could not sync live Samvida vacancies.');
      }
      onSyncComplete({
        jobs: data.jobs,
        addedJobs: data.addedJobs || [],
        sources: data.sources || [],
        syncStatus: data.syncStatus,
        rateLimited: Boolean(data.rateLimited),
        notice: data.notice || null,
      });
      if (data.rateLimited) {
        setSyncMessage(
          lang === 'hi'
            ? `लाइव AI सर्च का फ्री कोटा अभी पूरा हो गया है — 1–2 मिनट बाद फिर से कोशिश करें। अभी की सभी ${Array.isArray(data.jobs) ? data.jobs.length : jobs.length} सत्यापित संविदा भर्तियाँ लाइव हैं।`
            : data.notice || 'Live AI search quota is temporarily full. Existing verified Samvida jobs remain live — please retry in 1–2 minutes.'
        );
        return;
      }
      const addedLen = Array.isArray(data.addedJobs) ? data.addedJobs.length : 0;
      setSyncMessage(
        lang === 'hi'
          ? `${addedLen} नई असली संविदा (केवल Contractual) भर्तियाँ जोड़ी गईं और हर नौकरी के लिए अलग SEO URL व Sitemap अपने आप अपडेट हो गया।`
          : `Added ${addedLen} real contractual Samvida vacancies from official web sources and updated sitemap.xml.`
      );
    } catch (err: unknown) {
      setSyncError(err instanceof Error ? err.message : 'Live job sync failed.');
    } finally {
      setSyncing(false);
    }
  };

  const handleRunLiveSync = async (e: React.FormEvent) => {
    e.preventDefault();
    await runLiveSyncFor(selectedField, selectedState);
  };

  const handleToggleSchedule = async (enabled: boolean, intervalHours: number) => {
    setSavingSchedule(true);
    try {
      await onUpdateAutoConfig(enabled, intervalHours);
    } finally {
      setSavingSchedule(false);
    }
  };

  const handleCopyUrl = async (fullUrl: string) => {
    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopiedPath(fullUrl);
      setTimeout(() => setCopiedPath(null), 2000);
    } catch {
      setCopiedPath(null);
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mb-2">
          {lang === 'hi'
            ? 'लाइव संविदा भर्ती इंजन और Google SEO हब'
            : 'Live Samvida Engine & Google SEO Hub'}
        </h1>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 max-w-3xl">
          {lang === 'hi'
            ? 'अस्पताल, NHM, रेलवे, बिजली विभाग, पंचायत, शिक्षण, IT या किसी भी सरकारी संविदा क्षेत्र की असली नौकरियाँ लाइव Google सर्च से अपने आप अपडेट करें — हर नौकरी के लिए अलग URL, Google JobPosting Schema और लाइव Sitemap अपने आप बनता है।'
            : 'Automatically discover real Samvida & contractual openings across Hospital, NHM, Railways, Electricity, Teaching, IT, Banking & State departments via live Google Search grounding. Every vacancy automatically generates its own SEO URL, JobPosting Schema, and sitemap.xml entry.'}
        </p>
      </div>

      {/* Section 1: Live Auto-Updater Panel */}
      <section className="bg-white dark:bg-[#0d1626] border border-slate-200 dark:border-[#1c2a44] rounded-2xl p-6 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 dark:border-[#1a2842] pb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              {lang === 'hi'
                ? '1. लाइव असली संविदा भर्ती ऑटो-अपडेटर'
                : '1. Live Real Samvida Job Auto-Updater'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
              {syncStatus.lastSyncedAt
                ? `${lang === 'hi' ? 'अंतिम ऑटो-अपडेट:' : 'Last live sync:'} ${new Date(syncStatus.lastSyncedAt).toLocaleString()} · ${syncStatus.lastAddedCount} ${lang === 'hi' ? 'नई भर्तियाँ' : 'new vacancies'}`
                : lang === 'hi'
                  ? 'किसी भी फील्ड (अस्पताल, रेलवे, NHM, बिजली, IT, पंचायत) को चुनकर अभी लाइव भर्ती खोजें।'
                  : 'Select any field (Hospital, Railways, NHM, Power, IT, Panchayat) to fetch real live contractual openings now.'}
            </p>
          </div>

          {/* Background Auto-Sync Schedule Controls */}
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <label className="inline-flex items-center gap-2 cursor-pointer font-medium text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={syncStatus.enabled}
                disabled={savingSchedule}
                onChange={(e) => handleToggleSchedule(e.target.checked, syncStatus.intervalHours)}
                className="w-4 h-4 accent-cyan-600 rounded cursor-pointer"
              />
              <span>{lang === 'hi' ? 'ऑटो-अपडेट चालू रखें' : 'Background Auto-Update'}</span>
            </label>

            <div className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-400">
              <Clock className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
              <select
                aria-label="Auto sync interval"
                value={syncStatus.intervalHours}
                disabled={!syncStatus.enabled || savingSchedule}
                onChange={(e) => handleToggleSchedule(syncStatus.enabled, Number(e.target.value))}
                className="px-2.5 py-1 rounded-md bg-slate-50 dark:bg-[#08101e] border border-slate-300 dark:border-[#243656] text-slate-800 dark:text-slate-200 text-xs cursor-pointer"
              >
                <option value={1}>Every 1 hr</option>
                <option value={3}>Every 3 hrs</option>
                <option value={6}>Every 6 hrs</option>
                <option value={12}>Every 12 hrs</option>
                <option value={24}>Every 24 hrs</option>
              </select>
            </div>
          </div>
        </div>

        {/* Manual Instant Live Search Sync Form */}
        <form onSubmit={handleRunLiveSync} className="grid md:grid-cols-12 gap-4 items-end">
          <label className="md:col-span-5 block">
            <span className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
              {lang === 'hi' ? 'भर्ती क्षेत्र चुनें (Sector / Field)' : 'Target Sector / Field'}
            </span>
            <select
              value={selectedField}
              onChange={(e) => setSelectedField(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-[#08101e] border border-slate-300 dark:border-[#243656] text-sm text-slate-900 dark:text-white cursor-pointer"
            >
              {FIELD_OPTIONS.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </label>

          <label className="md:col-span-4 block">
            <span className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
              {lang === 'hi' ? 'राज्य चुनें (State)' : 'Target State / Region'}
            </span>
            <select
              value={selectedState}
              onChange={(e) => setSelectedState(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-[#08101e] border border-slate-300 dark:border-[#243656] text-sm text-slate-900 dark:text-white cursor-pointer"
            >
              {STATE_OPTIONS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>

          <div className="md:col-span-3">
            <button
              type="submit"
              disabled={syncing}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 shrink-0 ${syncing ? 'animate-spin' : ''}`} />
              <span>
                {syncing
                  ? lang === 'hi'
                    ? 'लाइव खोज जारी...'
                    : 'Syncing Real Jobs...'
                  : lang === 'hi'
                    ? 'असली भर्ती अभी लाएं'
                    : 'Sync Live Jobs Now'}
              </span>
            </button>
          </div>
        </form>

        {/* Quick 1-Click UP Official Hospital & Department Fetch Bar + Strict Contractual Rule */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-100 dark:border-[#152238]">
          <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
            {lang === 'hi'
              ? 'केवल 100% संविदा / आउटसोर्सिंग / प्रोजेक्ट भर्ती फ़िल्टर चालू (स्थायी/Permanent भर्तियाँ स्वतः हटाई जाती हैं)'
              : 'Strict 100% Contractual / Samvida Filter Active (Permanent / Regular jobs are automatically excluded)'}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={syncing}
              onClick={() => {
                setSelectedField('Hospital & Medical');
                setSelectedState('Uttar Pradesh');
                void runLiveSyncFor('Hospital & Medical', 'Uttar Pradesh');
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 disabled:opacity-60 text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
              <span>{lang === 'hi' ? 'UP सरकारी अस्पताल लाइव फेच' : 'Fetch UP Govt Hospitals'}</span>
            </button>
            <button
              type="button"
              disabled={syncing}
              onClick={() => {
                setSelectedField('All Fields');
                setSelectedState('Uttar Pradesh');
                void runLiveSyncFor('All Fields', 'Uttar Pradesh');
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-cyan-600/50 text-cyan-700 dark:text-cyan-300 hover:bg-cyan-50 dark:hover:bg-cyan-950/40 disabled:opacity-60 text-xs font-semibold transition-colors cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
              <span>{lang === 'hi' ? 'UP अन्य संविदा विभाग फेच' : 'Fetch UP Other Samvida Depts'}</span>
            </button>
          </div>
        </div>

        {/* Connected Official UP Hospital & Department Source Registry */}
        <div className="grid md:grid-cols-2 gap-4 pt-2">
          <div className="rounded-xl border border-slate-200 dark:border-[#1a2842] bg-slate-50/70 dark:bg-[#08101e] p-4">
            <h3 className="text-xs font-bold text-slate-900 dark:text-white mb-2.5">
              {lang === 'hi'
                ? 'कनेक्टेड UP सरकारी अस्पताल व मेडिकल कॉलेज साइट्स (10)'
                : 'Monitored UP Govt Hospital & Medical College Portals (10)'}
            </h3>
            <div className="space-y-1.5 text-xs">
              {UP_HOSPITAL_OFFICIAL_PORTALS.map((src) => (
                <div key={src.name} className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <span className="font-semibold text-slate-800 dark:text-slate-200">{src.name}</span>
                    <span className="text-slate-500 dark:text-slate-400"> · {src.posts}</span>
                  </div>
                  <a
                    href={src.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-cyan-700 dark:text-cyan-400 hover:underline shrink-0 font-medium"
                  >
                    <span>Site</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-[#1a2842] bg-slate-50/70 dark:bg-[#08101e] p-4">
            <h3 className="text-xs font-bold text-slate-900 dark:text-white mb-2.5">
              {lang === 'hi'
                ? 'कनेक्टेड UP अन्य संविदा विभाग पोर्टल (8)'
                : 'Monitored UP Non-Hospital Samvida Portals (8)'}
            </h3>
            <div className="space-y-1.5 text-xs">
              {UP_OTHER_SAMVIDA_PORTALS.map((src) => (
                <div key={src.name} className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <span className="font-semibold text-slate-800 dark:text-slate-200">{src.name}</span>
                    <span className="text-slate-500 dark:text-slate-400"> · {src.posts}</span>
                  </div>
                  <a
                    href={src.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-cyan-700 dark:text-cyan-400 hover:underline shrink-0 font-medium"
                  >
                    <span>Site</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              ))}
            </div>
          </div>
        </div>

        {syncMessage && (
          <div className="flex items-start gap-2.5 p-3.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/60 text-emerald-800 dark:text-emerald-200 text-sm">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
            <span>{syncMessage}</span>
          </div>
        )}

        {syncError && (
          <div className="flex items-start gap-2.5 p-3.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 text-rose-700 dark:text-rose-300 text-sm">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{syncError}</span>
          </div>
        )}

        {/* Verified Google Search Grounding Sources */}
        {syncStatus.recentSources.length > 0 && (
          <div className="pt-4 border-t border-slate-100 dark:border-[#16233b]">
            <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2.5">
              {lang === 'hi'
                ? 'सत्यापित लाइव वेब स्रोत (Google Search Grounding Sources):'
                : 'Verified Live Web Sources Used in Last Sync:'}
            </h3>
            <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs">
              {syncStatus.recentSources.map((src, idx) => (
                <a
                  key={`${src.uri}-${idx}`}
                  href={src.uri}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-cyan-700 dark:text-cyan-400 hover:underline max-w-xs truncate"
                >
                  <span className="truncate">{src.title}</span>
                  <ExternalLink className="w-3 h-3 shrink-0" />
                </a>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Section 2: Google Ranking & SEO Readiness Overview */}
      <section className="bg-white dark:bg-[#0d1626] border border-slate-200 dark:border-[#1c2a44] rounded-2xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-[#1a2842] pb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              {lang === 'hi'
                ? '2. Google SEO, Live Sitemap और Rich Schema स्थिति'
                : '2. Google Ranking Architecture, Live Sitemap & Schema.org'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
              {lang === 'hi'
                ? 'हर नई नौकरी के लिए Server-Side Title, Meta Description, Canonical URL और Google JobPosting JSON-LD अपने आप तैयार होता है।'
                : 'Every job route serves server-rendered meta tags, canonical URLs, OpenGraph cards, FAQPage, BreadcrumbList, and Google for Jobs (JobPosting) JSON-LD.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <a
              href="/sitemap.xml"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs sm:text-sm font-semibold whitespace-nowrap"
            >
              <FileCode2 className="w-4 h-4" />
              <span>Open Live /sitemap.xml</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
            <a
              href="/robots.txt"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-[#2a3b5a] text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#14223a] text-xs sm:text-sm font-semibold whitespace-nowrap"
            >
              <Globe className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
              <span>Open /robots.txt</span>
            </a>
          </div>
        </div>

        {/* Clean Tabular SEO Summary Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 py-2">
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">
              {lang === 'hi' ? 'कुल इंडेक्सेबल जॉब URLs' : 'Auto-Generated Job URLs'}
            </div>
            <div className="text-2xl font-bold font-mono-tabular text-slate-900 dark:text-white">
              {jobs.length}
            </div>
            <div className="text-xs text-emerald-700 dark:text-emerald-400 mt-0.5">
              /samvida-jobs/&lt;slug&gt;
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">
              {lang === 'hi' ? 'राज्यवार लैंडिंग पेज' : 'State SEO Landing Pages'}
            </div>
            <div className="text-2xl font-bold font-mono-tabular text-slate-900 dark:text-white">
              {uniqueStates.length}
            </div>
            <div className="text-xs text-cyan-700 dark:text-cyan-400 mt-0.5">
              /state/&lt;state-slug&gt;
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">
              {lang === 'hi' ? 'Google Jobs रिच स्निपेट' : 'Structured Data Schemas'}
            </div>
            <div className="text-2xl font-bold font-mono-tabular text-slate-900 dark:text-white">
              3 Active
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              JobPosting · Breadcrumb · FAQ
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">
              {lang === 'hi' ? 'कुल Sitemap URLs' : 'Total Live Sitemap URLs'}
            </div>
            <div className="text-2xl font-bold font-mono-tabular text-slate-900 dark:text-white">
              {jobs.length + uniqueStates.length + 3}
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Auto-updated on every job
            </div>
          </div>
        </div>
      </section>

      {/* Section 3: Auto-Generated Multi-URL Index Table */}
      <section className="bg-white dark:bg-[#0d1626] border border-slate-200 dark:border-[#1c2a44] rounded-2xl overflow-hidden">
        <div className="p-5 border-b border-slate-200 dark:border-[#1a2842] flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              {lang === 'hi'
                ? `3. अपने आप बने सभी मल्टीपल जॉब URLs (${jobs.length})`
                : `3. Auto-Generated Unique Job URLs (${jobs.length})`}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {lang === 'hi'
                ? 'किसी भी URL पर क्लिक करें या सीधे शेयर/इंडेक्स करने के लिए कॉपी करें।'
                : 'Each vacancy gets its own clean, keyword-rich canonical URL ready for Google indexing.'}
            </p>
          </div>
        </div>

        {/* Mobile Stacked URL List (Zero Side-Scroll) */}
        <div className="md:hidden divide-y divide-slate-100 dark:divide-[#152238]">
          {jobs.map((job, idx) => {
            const pathStr = buildJobPath(job.slug);
            const fullUrl = `${origin}${pathStr}`;
            return (
              <div key={job.id} className="p-4 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onSelectJob(job)}
                    className="text-left text-sm font-semibold text-slate-900 dark:text-slate-100 hover:text-cyan-500 break-words cursor-pointer"
                  >
                    {idx + 1}. {job.titleEn}
                  </button>
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {job.state} · {job.totalVacancies} ·{' '}
                  <span className="text-amber-700 dark:text-amber-300 font-semibold tabular-nums">
                    {job.dates.lastDate}
                  </span>
                </div>
                <div className="font-mono-tabular text-[11px] text-cyan-700 dark:text-cyan-400 break-all">
                  {pathStr}
                </div>
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => handleCopyUrl(fullUrl)}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 dark:border-[#2a3b5a] text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer"
                  >
                    {copiedPath === fullUrl ? (
                      <Check className="w-3.5 h-3.5 text-emerald-500" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>{copiedPath === fullUrl ? 'Copied' : 'Copy URL'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectJob(job)}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold cursor-pointer"
                  >
                    <span>Open Page</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-[#1a2842] text-xs text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-[#091221]">
                <th className="py-3 px-5 font-semibold">#</th>
                <th className="py-3 px-4 font-semibold">{lang === 'hi' ? 'संविदा भर्ती' : 'Vacancy'}</th>
                <th className="py-3 px-4 font-semibold">{lang === 'hi' ? 'ऑटो-जनरेटेड SEO URL' : 'Auto-Generated SEO URL'}</th>
                <th className="py-3 px-4 font-semibold whitespace-nowrap">{lang === 'hi' ? 'अंतिम तिथि' : 'Last Date'}</th>
                <th className="py-3 px-5 font-semibold text-right whitespace-nowrap">{lang === 'hi' ? 'एक्शन' : 'Actions'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-[#152238]">
              {jobs.map((job, idx) => {
                const pathStr = buildJobPath(job.slug);
                const fullUrl = `${origin}${pathStr}`;
                return (
                  <tr key={job.id} className="hover:bg-slate-50 dark:hover:bg-[#101c30] transition-colors">
                    <td className="py-3 px-5 font-mono-tabular text-xs text-slate-500 dark:text-slate-400">
                      {idx + 1}
                    </td>
                    <td className="py-3 px-4 max-w-sm">
                      <button
                        type="button"
                        onClick={() => onSelectJob(job)}
                        className="text-left font-semibold text-slate-900 dark:text-slate-100 hover:text-cyan-600 dark:hover:text-cyan-300 cursor-pointer line-clamp-1"
                      >
                        {job.titleEn}
                      </button>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {job.sector} · {job.state} · {job.totalVacancies}
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono-tabular text-xs text-cyan-700 dark:text-cyan-400 max-w-md truncate">
                      {pathStr}
                    </td>
                    <td className="py-3 px-4 font-mono-tabular text-xs text-amber-700 dark:text-amber-300 whitespace-nowrap">
                      {job.dates.lastDate}
                    </td>
                    <td className="py-3 px-5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleCopyUrl(fullUrl)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-300 dark:border-[#2a3b5a] text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#14223a] cursor-pointer"
                        >
                          {copiedPath === fullUrl ? (
                            <Check className="w-3.5 h-3.5 text-emerald-500" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                          <span>{copiedPath === fullUrl ? 'Copied' : 'Copy URL'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onSelectJob(job)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold cursor-pointer"
                        >
                          <span>Open</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Section 4: State-Wise SEO Landing URLs */}
      <section className="bg-white dark:bg-[#0d1626] border border-slate-200 dark:border-[#1c2a44] rounded-2xl p-6">
        <h2 className="text-base font-bold text-slate-900 dark:text-white mb-3">
          {lang === 'hi'
            ? 'राज्यवार SEO लैंडिंग पेजेज़ (State Hub URLs)'
            : 'State-Wise SEO Landing Pages'}
        </h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {uniqueStates.map((st) => {
            const count = jobs.filter((j) => j.state === st).length;
            return (
              <button
                key={st}
                type="button"
                onClick={() => onFilterByState(st)}
                className="text-left p-3.5 rounded-xl border border-slate-200 dark:border-[#1c2a44] hover:border-cyan-500/70 transition-colors flex items-center justify-between gap-2 cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="font-semibold text-sm text-slate-900 dark:text-white truncate">
                    {st} Samvida Jobs
                  </div>
                  <div className="text-xs font-mono-tabular text-cyan-700 dark:text-cyan-400 truncate">
                    /state/{slugifyText(st)} · {count} posts
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
