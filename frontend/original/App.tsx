import React, { lazy, Suspense, useState, useEffect, useMemo, useCallback } from 'react';
import {
  Search,
  Sun,
  Moon,
  Languages,
  LayoutList,
  TableProperties,
  ExternalLink,
  FileText,
  RefreshCw,
  RotateCcw,
  Bookmark,
  Clock,
  GraduationCap,
  MapPin,
  ArrowUpDown,
  IndianRupee,
  UserCheck,
  BookOpenCheck,
} from 'lucide-react';
import { Header, type ActiveTab } from './components/Header';
import { JobCard } from './components/JobCard';
import { UrgentDeadlineTicker } from './components/UrgentDeadlineTicker';
import type { SyllabusModalTarget } from './components/SyllabusModal';
import { isLocalhostAdmin } from './utils/adminEnv';
import { usePaginatedCatalog } from '../services/usePaginatedCatalog';
import { fetchWithRetry, parseJsonResponse } from '../services/apiClient';
import { STATES_AND_UTS } from '../../shared/states.mjs';
import type {
  AutoSyncStatus,
  GroundingSource,
  JobSector,
  JobSortMode,
  LanguageMode,
  QualificationLevel,
  SamvidaJob,
} from './types/job';
import {
  extractMaxSalaryNumber,
  extractVacancyNumber,
  getDeadlineStatus,
  getJobDistricts,
  getJobQualifications,
  isDateExpired,
  isWalkInOrNoExamJob,
  isZeroFeeJob,
  QUALIFICATION_LABELS_HI,
  QUALIFICATION_LEVELS,
  sanitizeExternalUrl,
} from './utils/jobHelpers';

const JobDetailView = lazy(() => import('./components/JobDetailView').then(module => ({ default: module.JobDetailView })));
const AutoSyncSeoHub = lazy(() => import('./components/AutoSyncSeoHub').then(module => ({ default: module.AutoSyncSeoHub })));
const ResultsMeritView = lazy(() => import('./components/ResultsMeritView').then(module => ({ default: module.ResultsMeritView })));
const AdmitCardView = lazy(() => import('./components/AdmitCardView').then(module => ({ default: module.AdmitCardView })));
const PermanentJobsView = lazy(() => import('./components/PermanentJobsView').then(module => ({ default: module.PermanentJobsView })));
const AdmissionsView = lazy(() => import('./components/AdmissionsView').then(module => ({ default: module.AdmissionsView })));
const ScholarshipsView = lazy(() => import('./components/ScholarshipsView').then(module => ({ default: module.ScholarshipsView })));
const AnswerKeysView = lazy(() => import('./components/AnswerKeysView').then(module => ({ default: module.AnswerKeysView })));
const SyllabusHubView = lazy(() => import('./components/SyllabusHubView').then(module => ({ default: module.SyllabusHubView })));
const OfficialNoticeModal = lazy(() => import('./components/OfficialNoticeModal').then(module => ({ default: module.OfficialNoticeModal })));
const SyllabusModal = lazy(() => import('./components/SyllabusModal').then(module => ({ default: module.SyllabusModal })));
import {
  applyDynamicSeoHead,
  buildDistrictPath,
  buildJobPath,
  buildJobPostingJsonLd,
  buildListingJsonLd,
  buildQualificationPath,
  slugifyText,
} from './utils/seoManager';
import { buildJobSeoDescription, buildJobSeoTitle } from './utils/seoText';

const DEFAULT_SYNC_STATUS: AutoSyncStatus = {
  enabled: true,
  intervalHours: 3,
  lastSyncedAt: null,
  lastAddedCount: 0,
  lastSectorSynced: 'All Fields',
  lastStateSynced: 'All India',
  recentSources: [],
};

const SAVED_JOBS_STORAGE_KEY = 'fillupo_saved_samvida_jobs';

function parseRouteFromPathname(pathname: string, jobsList: SamvidaJob[]): {
  tab: ActiveTab;
  jobSlug: string | null;
  stateSlug: string | null;
  qualSlug: string | null;
  districtSlug: string | null;
} {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean.startsWith('/samvida-jobs/')) {
    return {
      tab: 'jobs',
      jobSlug: decodeURIComponent(clean.replace('/samvida-jobs/', '')),
      stateSlug: null,
      qualSlug: null,
      districtSlug: null,
    };
  }
  if (clean.startsWith('/state/')) {
    return {
      tab: 'jobs',
      jobSlug: null,
      stateSlug: decodeURIComponent(clean.replace('/state/', '')),
      qualSlug: null,
      districtSlug: null,
    };
  }
  if (clean.startsWith('/qualification/')) {
    return {
      tab: 'jobs',
      jobSlug: null,
      stateSlug: null,
      qualSlug: decodeURIComponent(clean.replace('/qualification/', '')),
      districtSlug: null,
    };
  }
  if (clean.startsWith('/district/')) {
    return {
      tab: 'jobs',
      jobSlug: null,
      stateSlug: null,
      qualSlug: null,
      districtSlug: decodeURIComponent(clean.replace('/district/', '')),
    };
  }
  if (clean === '/permanent-jobs') {
    return { tab: 'permanent', jobSlug: null, stateSlug: null, qualSlug: null, districtSlug: null };
  }
  if (clean === '/admissions') {
    return { tab: 'admissions', jobSlug: null, stateSlug: null, qualSlug: null, districtSlug: null };
  }
  if (clean === '/scholarships') {
    return { tab: 'scholarships', jobSlug: null, stateSlug: null, qualSlug: null, districtSlug: null };
  }
  if (clean === '/admit-card') {
    return { tab: 'admit-card', jobSlug: null, stateSlug: null, qualSlug: null, districtSlug: null };
  }
  if (clean === '/results-merit') {
    return { tab: 'results', jobSlug: null, stateSlug: null, qualSlug: null, districtSlug: null };
  }
  if (clean === '/answer-keys') {
    return { tab: 'answer-keys', jobSlug: null, stateSlug: null, qualSlug: null, districtSlug: null };
  }
  if (clean === '/syllabus') {
    return { tab: 'syllabus', jobSlug: null, stateSlug: null, qualSlug: null, districtSlug: null };
  }

  if (clean === '/seo-hub') {
    return { tab: 'seo', jobSlug: null, stateSlug: null, qualSlug: null, districtSlug: null };
  }
  const match = jobsList.find((j) => `/${j.slug}` === clean);
  if (match) {
    return { tab: 'jobs', jobSlug: match.slug, stateSlug: null, qualSlug: null, districtSlug: null };
  }
  return { tab: 'jobs', jobSlug: null, stateSlug: null, qualSlug: null, districtSlug: null };
}

// Resolve /state/<slug> even when the region has no live job yet, so a
// state-wise link always opens that state instead of falling back to all jobs.
function canonicalStateFromSlug(value: string): string | null {
  const slug = String(value || '').trim().toLowerCase();
  if (!slug) return null;
  return STATES_AND_UTS.find(state => slugifyText(state) === slug) || null;
}

export default function App() {
  const [jobs, setJobs] = useState<SamvidaJob[]>([]);
  const [syncStatus, setSyncStatus] = useState<AutoSyncStatus>(DEFAULT_SYNC_STATUS);
  const [activeTab, setActiveTab] = useState<ActiveTab>('jobs');
  const [admitCardInitialSection, setAdmitCardInitialSection] = useState<'samvida' | 'permanent'>('permanent');
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);
  const [remoteSelectedJob, setRemoteSelectedJob] = useState<SamvidaJob | null>(null);

  const [lang, setLang] = useState<LanguageMode>('en');
  const [darkMode, setDarkMode] = useState<boolean>(true);
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');

  const [searchQuery, setSearchQuery] = useState('');
  const [stateFilter, setStateFilter] = useState<string>('All');
  const [sectorFilter, setSectorFilter] = useState<string>('All');
  const [qualificationFilter, setQualificationFilter] = useState<'All' | QualificationLevel>('All');
  const [districtFilter, setDistrictFilter] = useState<string>('All');
  const [quickListMode, setQuickListMode] = useState<'all' | 'closing-soon' | 'saved'>('all');
  const [zeroFeeOnly, setZeroFeeOnly] = useState(false);
  const [walkInOnly, setWalkInOnly] = useState(false);
  const [showExpiredArchive, setShowExpiredArchive] = useState(false);
  const [sortMode, setSortMode] = useState<JobSortMode>('default');
  const [noticeModalJob, setNoticeModalJob] = useState<SamvidaJob | null>(null);
  const [syllabusTarget, setSyllabusTarget] = useState<SyllabusModalTarget | null>(null);

  const openSamvidaSyllabus = useCallback((job: SamvidaJob) => {
    setSyllabusTarget({
      itemId: job.id,
      title: lang === 'hi' ? job.titleHi || job.titleEn : job.titleEn,
      englishTitle: job.titleEn,
      department: job.department || job.departmentShort,
      state: job.state,
      portalUrl: job.officialWebsiteUrl || job.applyOnlineUrl,
      sectorOrCategory: job.sector,
      selectionText: job.selectionProcess,
      qualificationText: job.qualificationSummary,
      isPermanent: false,
      mode: 'samvida',
    });
  }, [lang]);

  const [savedJobIds, setSavedJobIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(SAVED_JOBS_STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [quickSyncing, setQuickSyncing] = useState(false);
  const showLocalSync = isLocalhostAdmin();
  const isEmbedMode = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('embed') === '1';
  }, []);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? null : curr));
    }, 3800);
  }, []);

  const pushUrl = useCallback((path: string) => {
    if (typeof window !== 'undefined' && window.location.pathname !== path) {
      window.history.pushState({}, '', path);
    }
  }, []);

  const toggleSaveJob = useCallback(
    (jobId: string) => {
      setSavedJobIds((prev) => {
        const exists = prev.includes(jobId);
        const next = exists ? prev.filter((id) => id !== jobId) : [jobId, ...prev];
        try {
          localStorage.setItem(SAVED_JOBS_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // Ignore storage issues
        }
        showToast(
          exists
            ? lang === 'hi'
              ? 'सेव सूची से हटाया गया।'
              : 'Removed from Saved Jobs.'
            : lang === 'hi'
              ? 'नौकरी सेव हो गई — "Saved" टैब में कभी भी देखें।'
              : 'Job saved! View anytime in Saved Jobs.'
        );
        return next;
      });
    },
    [lang, showToast]
  );

  const catalogParams = new URLSearchParams({
    q: searchQuery,
    state: stateFilter,
    sector: sectorFilter,
    qualification: qualificationFilter,
    district: districtFilter,
    quickListMode,
    savedIds: savedJobIds.join(','),
    zeroFeeOnly: String(zeroFeeOnly),
    walkInOnly: String(walkInOnly),
    showExpiredArchive: String(showExpiredArchive),
    sortMode,
  });
  const catalogRequestUrl =
    activeTab === 'jobs' && !selectedSlug ? `/api/catalog/samvida?${catalogParams}` : '';
  const samvidaCatalog = usePaginatedCatalog<SamvidaJob>(catalogRequestUrl);

  useEffect(() => {
    if (activeTab === 'jobs' && !selectedSlug) setJobs(samvidaCatalog.items);
  }, [activeTab, samvidaCatalog.items, selectedSlug]);

  useEffect(() => {
    if (!selectedSlug) {
      setRemoteSelectedJob(null);
      return;
    }
    const controller = new AbortController();
    setRemoteSelectedJob(null);
    fetchWithRetry(`/api/catalog/samvida/${encodeURIComponent(selectedSlug)}`, {
      signal: controller.signal,
    })
      .then(async response => {
        const data = await parseJsonResponse(response);
        if (!response.ok || !data.success || !data.job) {
          throw new Error(data.error || 'Could not load this vacancy.');
        }
        setRemoteSelectedJob(data.job as SamvidaJob);
      })
      .catch(error => {
        if (!controller.signal.aborted) {
          console.error('[samvida-catalog] Vacancy detail load failed:', error);
        }
      });
    return () => controller.abort();
  }, [selectedSlug]);

  // Load jobs from server persistent store & resolve initial URL path
  useEffect(() => {
    const applyRoute = (list: SamvidaJob[]) => {
      const parsed = parseRouteFromPathname(window.location.pathname, list);
      setActiveTab(parsed.tab);
      setSelectedSlug(parsed.jobSlug);

      if (parsed.stateSlug) {
        const matchedState = list.find((j) => slugifyText(j.state) === parsed.stateSlug)?.state || canonicalStateFromSlug(parsed.stateSlug);
        setStateFilter(matchedState || 'All');
        setQualificationFilter('All');
        setDistrictFilter('All');
      } else if (parsed.qualSlug) {
        const matchedQual = QUALIFICATION_LEVELS.find((q) => slugifyText(q) === parsed.qualSlug);
        setQualificationFilter(matchedQual || 'All');
        setStateFilter('All');
        setDistrictFilter('All');
      } else if (parsed.districtSlug) {
        const allDist = Array.from(new Set(list.flatMap((j) => getJobDistricts(j))));
        const matchedDist = allDist.find((d) => slugifyText(d) === parsed.districtSlug);
        setDistrictFilter(matchedDist || 'All');
        setStateFilter('All');
        setQualificationFilter('All');
      }
    };

    // The exported dataset is the only source of truth. The old backend
    // `/api/jobs` store is intentionally not called, otherwise database notices
    // would replace the original export catalog.
    applyRoute(jobs);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Browser Back / Forward support for Multi-URL Routing
  useEffect(() => {
    const onPopState = () => {
      const parsed = parseRouteFromPathname(window.location.pathname, jobs);
      setActiveTab(parsed.tab);
      setSelectedSlug(parsed.jobSlug);
      if (parsed.stateSlug) {
        const matchedState = jobs.find((j) => slugifyText(j.state) === parsed.stateSlug)?.state || canonicalStateFromSlug(parsed.stateSlug);
        setStateFilter(matchedState || 'All');
        setQualificationFilter('All');
        setDistrictFilter('All');
      } else if (parsed.qualSlug) {
        const matchedQual = QUALIFICATION_LEVELS.find((q) => slugifyText(q) === parsed.qualSlug);
        setQualificationFilter(matchedQual || 'All');
        setStateFilter('All');
        setDistrictFilter('All');
      } else if (parsed.districtSlug) {
        const allDist = Array.from(new Set(jobs.flatMap((j) => getJobDistricts(j))));
        const matchedDist = allDist.find((d) => slugifyText(d) === parsed.districtSlug);
        setDistrictFilter(matchedDist || 'All');
        setStateFilter('All');
        setQualificationFilter('All');
      } else if (!parsed.jobSlug && parsed.tab === 'jobs') {
        setStateFilter('All');
        setQualificationFilter('All');
        setDistrictFilter('All');
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [jobs]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  const selectedJob = useMemo(
    () => (selectedSlug ? jobs.find((j) => j.slug === selectedSlug) || remoteSelectedJob : null),
    [jobs, remoteSelectedJob, selectedSlug]
  );

  // Dynamic Client-Side SEO Meta, Canonical URL & Schema.org JSON-LD sync
  useEffect(() => {
    const origin = window.location.origin;
    if (activeTab === 'jobs' && selectedJob) {
      applyDynamicSeoHead({
        title: `${buildJobSeoTitle(selectedJob)} | fillupo`,
        description: buildJobSeoDescription(selectedJob),
        path: buildJobPath(selectedJob.slug),
        jsonLd: buildJobPostingJsonLd(selectedJob, origin),
      });
    } else if (activeTab === 'permanent') {
      applyDynamicSeoHead({
        title: 'All-India Permanent Govt Jobs 2026–27 – Central + All 28 States & 8 UTs | fillupo',
        description: 'Latest Permanent Government Recruitment across Central Boards (SSC, RRB, UPSC, IBPS, SBI, Army/CAPF, India Post, KVS, AIIMS NORCET) and all 28 States & 8 UTs with direct official apply portals.',
        path: '/permanent-jobs',
        jsonLd: buildListingJsonLd(jobs, origin),
      });
    } else if (activeTab === 'admissions') {
      applyDynamicSeoHead({
        title: 'Admission & Entrance Exams 2026–27 – CUET, NEET, JEE, UP B.Ed, JEECUP, ITI, Navodaya & Sainik School | fillupo',
        description: 'Direct official registration portals, exam pattern & live Syllabus PDFs for CUET UG/PG, NEET, JEE Main/Adv, UP B.Ed, D.El.Ed, Polytechnic, ITI, Navodaya JNVST, Sainik School, KVS, GATE, CAT, CLAT & NIELIT CCC.',
        path: '/admissions',
        jsonLd: buildListingJsonLd(jobs, origin),
      });
    } else if (activeTab === 'scholarships') {
      applyDynamicSeoHead({
        title: 'All-India Scholarships 2026–27 – Central NSP, All 28 States & 8 UTs, AICTE, UGC & CSR | fillupo',
        description: 'Complete All-India Scholarships directory covering NSP Central Govt, UP/Bihar/MP/Rajasthan/Maharashtra/WB/Gujarat/Karnataka/TN/AP/Telangana & all 28 States + 8 UTs, AICTE/UGC/DST/CSIR & CSR schemes with direct Apply links.',
        path: '/scholarships',
        jsonLd: buildListingJsonLd(jobs, origin),
      });
    } else if (activeTab === 'admit-card') {
      applyDynamicSeoHead({
        title: 'Admit Card Download 2026 – Samvida & Permanent Separate | fillupo',
        description: 'Download Samvida (UP NHM, Sewayojan, BELTRON, BECIL, HKRN) and Permanent Govt Exam (SSC, UPSSSC, UPPSC, UP Police, RRB, UPSC, IBPS, NTA) Admit Cards directly via official Roll Number login portals.',
        path: '/admit-card',
        jsonLd: buildListingJsonLd(jobs, origin),
      });
    } else if (activeTab === 'results') {
      applyDynamicSeoHead({
        title: 'Samvida Result, Merit List, DV & Walk-in Schedule 2026 | fillupo',
        description: 'Check latest UP NHM, KGMU, SGPGIMS, Sewayojan, KGBV, ESIC, BECIL, MP NHM & BELTRON contractual Merit Lists, DV dates, Call Letters & Walk-in Schedules.',
        path: '/results-merit',
        jsonLd: buildListingJsonLd(jobs, origin),
      });
    } else if (activeTab === 'answer-keys') {
      applyDynamicSeoHead({
        title: 'Exam Answer Keys & Objection Tracker 2026 – Samvida & Permanent | fillupo',
        description: 'Download provisional and final answer keys, response sheets and check objection window deadlines for Samvida and permanent government recruitment exams.',
        path: '/answer-keys',
        jsonLd: buildListingJsonLd(jobs, origin),
      });
    } else if (activeTab === 'syllabus') {
      applyDynamicSeoHead({
        title: 'Official Exam Syllabus & Pattern Hub 2026 – UPSC, SSC, RRB & Samvida | fillupo',
        description: 'Download subject-wise syllabus, marking scheme and exam pattern blueprints for UPSC, SSC CGL, RRB NTPC, Banking, State PSCs and Samvida examinations.',
        path: '/syllabus',
        jsonLd: buildListingJsonLd(jobs, origin),
      });
    } else if (activeTab === 'seo') {
      applyDynamicSeoHead({
        title: 'Auto-Sync Live Samvida Engine & Google SEO Hub | fillupo',
        description: 'Auto-updating Indian Samvida jobs engine with dynamic multi-URL sitemap, Google JobPosting Schema, and live cross-sector contractual recruitment discovery.',
        path: '/seo-hub',
        jsonLd: buildListingJsonLd(jobs, origin),
      });
    } else if (qualificationFilter !== 'All') {
      const qualJobs = jobs.filter((j) => getJobQualifications(j).includes(qualificationFilter));
      applyDynamicSeoHead({
        title: `${qualificationFilter} Samvida Jobs 2026 – ${qualJobs.length} Vacancies, Apply Online | fillupo`,
        description: `Apply for ${qualJobs.length} verified ${qualificationFilter} Samvida jobs across India. Check last date, salary, fee and direct official apply link on fillupo.`,
        path: buildQualificationPath(qualificationFilter),
        jsonLd: buildListingJsonLd(qualJobs, origin, qualificationFilter),
      });
    } else if (districtFilter !== 'All') {
      const distJobs = jobs.filter((j) => getJobDistricts(j).includes(districtFilter));
      applyDynamicSeoHead({
        title: `${districtFilter} Samvida Jobs 2026 – ${distJobs.length} Vacancies, Apply Online | fillupo`,
        description: `Latest ${districtFilter} district Samvida jobs across hospitals, NHM, collectorate, IT and panchayat. Check last date, eligibility and direct apply link.`,
        path: buildDistrictPath(districtFilter),
        jsonLd: buildListingJsonLd(distJobs, origin, districtFilter),
      });
    } else {
      const isStateFiltered = stateFilter !== 'All';
      applyDynamicSeoHead({
        title: isStateFiltered
          ? `${stateFilter} Samvida Jobs 2026 – ${jobs.filter((j) => j.state === stateFilter).length} Vacancies, Apply Online | fillupo`
          : 'Samvida Jobs 2026 – All India Contractual Vacancies, Last Date & Apply Online | fillupo',
        description: isStateFiltered
          ? `Latest ${stateFilter} Samvida jobs with post count, start date, last date, fee, official PDF and direct apply online link.`
          : 'Latest All-India Samvida jobs across hospitals, NHM, AIIMS, teaching, power and IT. Check posts, last date, fee and direct apply link on fillupo.',
        path: isStateFiltered ? `/state/${slugifyText(stateFilter)}` : '/samvida-jobs',
        jsonLd: buildListingJsonLd(
          isStateFiltered ? jobs.filter((j) => j.state === stateFilter) : jobs,
          origin,
          stateFilter
        ),
      });
    }
  }, [activeTab, selectedJob, stateFilter, qualificationFilter, districtFilter, jobs]);

  const uniqueStates = useMemo(() => {
    // Every state/UT is listed so the dropdown is complete even when a region
    // has no live notice yet; counts and jobs update automatically on sync.
    const set = new Set<string>([...jobs.map((j) => j.state), ...STATES_AND_UTS]);
    return ['All', ...Array.from(set).sort()];
  }, [jobs]);

  const uniqueDistricts = useMemo(() => {
    const source = stateFilter === 'All' ? jobs : jobs.filter((j) => j.state === stateFilter);
    const districts = samvidaCatalog.summary?.districts;
    const set = new Set<string>(
      Array.isArray(districts) ? districts.filter((district): district is string => typeof district === 'string') : source.flatMap((j) => getJobDistricts(j))
    );
    return ['All', ...Array.from(set).sort()];
  }, [jobs, samvidaCatalog.summary, stateFilter]);

  const sectors: Array<'All' | JobSector> = [
    'All',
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

  // Automatically hide expired Samvida jobs from Active listings once their Last Date passes
  const activeJobs = useMemo(
    () => jobs.filter((job) => !isDateExpired(job.dates.isoDeadline)),
    [jobs]
  );
  const expiredJobsCount = typeof samvidaCatalog.summary?.expiredCount === 'number'
    ? samvidaCatalog.summary.expiredCount
    : jobs.length - activeJobs.length;

  const localClosingSoonCount = useMemo(() => {
    return activeJobs.filter((job) => {
      const dl = getDeadlineStatus(job.dates.isoDeadline);
      return dl.daysLeft !== null && dl.daysLeft >= 0 && dl.daysLeft <= 10;
    }).length;
  }, [activeJobs]);
  const closingSoonCount = typeof samvidaCatalog.summary?.closingSoonCount === 'number'
    ? samvidaCatalog.summary.closingSoonCount
    : localClosingSoonCount;

  const filteredJobs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const baseList =
      quickListMode === 'saved' || showExpiredArchive ? jobs : activeJobs;
    const list = baseList.filter((job) => {
      if (quickListMode === 'saved' && !savedJobIds.includes(job.id)) return false;
      if (quickListMode === 'closing-soon') {
        const dl = getDeadlineStatus(job.dates.isoDeadline);
        if (dl.daysLeft === null || dl.daysLeft < 0 || dl.daysLeft > 10) return false;
      }
      if (zeroFeeOnly && !isZeroFeeJob(job)) return false;
      if (walkInOnly && !isWalkInOrNoExamJob(job)) return false;
      if (stateFilter !== 'All' && job.state !== stateFilter) return false;
      if (sectorFilter !== 'All' && job.sector !== sectorFilter) return false;
      if (qualificationFilter !== 'All' && !getJobQualifications(job).includes(qualificationFilter)) {
        return false;
      }
      if (districtFilter !== 'All' && !getJobDistricts(job).includes(districtFilter)) {
        return false;
      }
      if (!q) return true;
      const haystack = [
        job.titleEn,
        job.titleHi,
        job.department,
        job.departmentShort,
        job.state,
        job.qualificationSummary,
        job.sector,
        ...getJobDistricts(job),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });

    if (sortMode === 'closing-soon') {
      return [...list].sort((a, b) => {
        const da = getDeadlineStatus(a.dates.isoDeadline).daysLeft ?? 9999;
        const db = getDeadlineStatus(b.dates.isoDeadline).daysLeft ?? 9999;
        const normA = da < 0 ? 9999 + Math.abs(da) : da;
        const normB = db < 0 ? 9999 + Math.abs(db) : db;
        return normA - normB;
      });
    }
    if (sortMode === 'highest-salary') {
      return [...list].sort((a, b) => extractMaxSalaryNumber(b) - extractMaxSalaryNumber(a));
    }
    if (sortMode === 'most-vacancies') {
      return [...list].sort((a, b) => extractVacancyNumber(b) - extractVacancyNumber(a));
    }
    return list;
  }, [
    jobs,
    activeJobs,
    showExpiredArchive,
    searchQuery,
    stateFilter,
    sectorFilter,
    qualificationFilter,
    districtFilter,
    quickListMode,
    savedJobIds,
    zeroFeeOnly,
    walkInOnly,
    sortMode,
  ]);

  const localZeroFeeCount = useMemo(() => activeJobs.filter((j) => isZeroFeeJob(j)).length, [activeJobs]);
  const localWalkInCount = useMemo(() => activeJobs.filter((j) => isWalkInOrNoExamJob(j)).length, [activeJobs]);
  const zeroFeeCount = typeof samvidaCatalog.summary?.zeroFeeCount === 'number'
    ? samvidaCatalog.summary.zeroFeeCount
    : localZeroFeeCount;
  const walkInCount = typeof samvidaCatalog.summary?.walkInCount === 'number'
    ? samvidaCatalog.summary.walkInCount
    : localWalkInCount;

  const localTotalVacancyCount = useMemo(() => {
    return activeJobs.reduce((sum, job) => {
      const match = job.totalVacancies.replace(/,/g, '').match(/\d+/);
      return sum + (match ? Number(match[0]) : 0);
    }, 0);
  }, [activeJobs]);
  const totalVacancyCount = typeof samvidaCatalog.summary?.vacancyCount === 'number'
    ? samvidaCatalog.summary.vacancyCount
    : localTotalVacancyCount;

  const hasActiveFilters = Boolean(
    searchQuery ||
      stateFilter !== 'All' ||
      sectorFilter !== 'All' ||
      qualificationFilter !== 'All' ||
      districtFilter !== 'All' ||
      quickListMode !== 'all' ||
      zeroFeeOnly ||
      walkInOnly ||
      showExpiredArchive ||
      sortMode !== 'default'
  );

  const handleNavigate = (tab: ActiveTab) => {
    setActiveTab(tab);
    setSelectedSlug(null);
    if (tab === 'admit-card') {
      setAdmitCardInitialSection('permanent');
    }
    const routeMap: Record<ActiveTab, string> = {
      jobs: '/samvida-jobs',
      permanent: '/permanent-jobs',
      admissions: '/admissions',
      scholarships: '/scholarships',
      'admit-card': '/admit-card',
      results: '/results-merit',
      'answer-keys': '/answer-keys',
      syllabus: '/syllabus',
      seo: '/seo-hub',
    };
    if (tab === 'jobs') {
      setStateFilter('All');
      setQualificationFilter('All');
      setDistrictFilter('All');
      setQuickListMode('all');
    }
    pushUrl(routeMap[tab]);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectJob = (job: SamvidaJob) => {
    setSelectedSlug(job.slug);
    setActiveTab('jobs');
    pushUrl(buildJobPath(job.slug));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBackToJobs = () => {
    setSelectedSlug(null);
    if (qualificationFilter !== 'All') {
      pushUrl(buildQualificationPath(qualificationFilter));
    } else if (districtFilter !== 'All') {
      pushUrl(buildDistrictPath(districtFilter));
    } else if (stateFilter !== 'All') {
      pushUrl(`/state/${slugifyText(stateFilter)}`);
    } else {
      pushUrl('/samvida-jobs');
    }
  };

  const handleStateChange = (newState: string) => {
    setStateFilter(newState);
    setDistrictFilter('All');
    setQualificationFilter('All');
    setSelectedSlug(null);
    setActiveTab('jobs');
    pushUrl(newState === 'All' ? '/samvida-jobs' : `/state/${slugifyText(newState)}`);
  };

  const handleQualificationChange = (newQual: 'All' | QualificationLevel) => {
    setQualificationFilter(newQual);
    setSelectedSlug(null);
    setActiveTab('jobs');
    setQuickListMode('all');
    pushUrl(newQual === 'All' ? '/samvida-jobs' : buildQualificationPath(newQual));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDistrictChange = (newDist: string) => {
    setDistrictFilter(newDist);
    setSelectedSlug(null);
    setActiveTab('jobs');
    setQuickListMode('all');
    pushUrl(newDist === 'All' ? '/samvida-jobs' : buildDistrictPath(newDist));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleUpdateJob = async (updated: SamvidaJob) => {
    setJobs((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
    try {
      await fetch(`/api/jobs/${encodeURIComponent(updated.id)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ job: updated }),
      });
    } catch {
      // Keep optimistic state
    }
    showToast(lang === 'hi' ? 'विवरण और SEO डेटा अपडेट हो गया।' : 'Vacancy details & SEO metadata updated.');
  };

  const handleSyncComplete = (payload: {
    jobs: SamvidaJob[];
    addedJobs: SamvidaJob[];
    sources: GroundingSource[];
    syncStatus: AutoSyncStatus;
    rateLimited?: boolean;
    notice?: string | null;
  }) => {
    setJobs(payload.jobs);
    setSyncStatus(payload.syncStatus);
    if (payload.rateLimited) {
      showToast(
        lang === 'hi'
          ? `लाइव AI सर्च कोटा अभी पूरा है — 1–2 मिनट बाद फिर कोशिश करें। सभी ${payload.jobs.length} सत्यापित भर्तियाँ नीचे लाइव हैं।`
          : payload.notice || `Live AI search quota is temporarily full. All ${payload.jobs.length} verified jobs remain live.`
      );
      return;
    }
    showToast(
      lang === 'hi'
        ? `${payload.addedJobs.length} नई असली संविदा भर्तियाँ लाइव जोड़ी गईं।`
        : `Synced ${payload.addedJobs.length} new real Samvida jobs with unique SEO URLs.`
    );
  };

  const handleQuickLiveSync = async () => {
    if (quickSyncing) return;
    setQuickSyncing(true);
    try {
      const res = await fetch('/api/sync-live-jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sector: sectorFilter === 'All' ? 'All Fields' : sectorFilter,
          state: stateFilter === 'All' ? 'All India' : stateFilter,
          limit: 4,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Live sync failed.');
      handleSyncComplete({
        jobs: data.jobs,
        addedJobs: data.addedJobs || [],
        sources: data.sources || [],
        syncStatus: data.syncStatus,
        rateLimited: Boolean(data.rateLimited),
        notice: data.notice || null,
      });
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Live job sync failed.');
    } finally {
      setQuickSyncing(false);
    }
  };

  const handleUpdateAutoConfig = async (enabled: boolean, intervalHours: number) => {
    const res = await fetch('/api/auto-sync/config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ enabled, intervalHours }),
    });
    const data = await res.json();
    if (res.ok && data.syncStatus) {
      setSyncStatus(data.syncStatus);
      showToast(
        enabled
          ? `Live sync enabled (every ${intervalHours}h)`
          : 'Background sync paused.'
      );
    }
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setStateFilter('All');
    setSectorFilter('All');
    setQualificationFilter('All');
    setDistrictFilter('All');
    setQuickListMode('all');
    setZeroFeeOnly(false);
    setWalkInOnly(false);
    setShowExpiredArchive(false);
    setSortMode('default');
    pushUrl('/samvida-jobs');
  };

  const heroHeading = useMemo(() => {
    if (qualificationFilter !== 'All') {
      const qLabel = lang === 'hi' ? QUALIFICATION_LABELS_HI[qualificationFilter] : qualificationFilter;
      return lang === 'hi'
        ? `${qLabel} संविदा नौकरियां 2026`
        : `${qLabel} Samvida & Contractual Jobs 2026`;
    }
    if (districtFilter !== 'All') {
      return lang === 'hi'
        ? `${districtFilter} जिला संविदा भर्तियाँ 2026`
        : `${districtFilter} District Samvida Jobs 2026`;
    }
    if (stateFilter !== 'All') {
      return `${stateFilter} ${lang === 'hi' ? 'संविदा नौकरियां 2026' : 'Samvida & Contractual Jobs 2026'}`;
    }
    return lang === 'hi'
      ? 'संविदा नौकरियां — अंतिम तिथि, शुल्क व सीधा Apply फॉर्म'
      : 'All-India Samvida Jobs — Extracted Dates, Fees & Direct Apply';
  }, [qualificationFilter, districtFilter, stateFilter, lang]);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-[#060b16] dark:text-slate-100">
      {/* Strict 3-Zone Top Bar (Hidden in Clean ?embed=1 Section Mode) */}
      {!isEmbedMode && <Header activeTab={activeTab} onNavigate={handleNavigate} lang={lang} />}

      {/* Secondary Workspace Utility Bar (Hidden in Clean ?embed=1 Section Mode) */}
      {!isEmbedMode && (
      <div className="border-b border-slate-200 dark:border-[#142036] bg-slate-100/70 dark:bg-[#08101e]">
        <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-slate-600 dark:text-slate-400">
            <span className="font-semibold text-slate-900 dark:text-slate-200">
              {lang === 'hi' ? 'ऑल-इंडिया सरकारी व संविदा पोर्टल' : 'All-India Recruitment Portal'}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setLang((prev) => (prev === 'en' ? 'hi' : 'en'))}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-slate-300 dark:border-[#243656] bg-white dark:bg-[#0d1626] text-slate-800 dark:text-slate-200 hover:border-cyan-500 transition-colors font-medium whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Languages className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
              <span>{lang === 'en' ? 'हिंदी' : 'English'}</span>
            </button>

            <button
              type="button"
              onClick={() => setDarkMode((prev) => !prev)}
              aria-label={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-slate-300 dark:border-[#243656] bg-white dark:bg-[#0d1626] text-slate-800 dark:text-slate-200 hover:border-cyan-500 transition-colors font-medium whitespace-nowrap shrink-0 cursor-pointer"
            >
              {darkMode ? (
                <>
                  <Sun className="w-3.5 h-3.5 text-amber-400" />
                  <span className="hidden sm:inline">{lang === 'hi' ? 'लाइट' : 'Light'}</span>
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5 text-slate-700" />
                  <span className="hidden sm:inline">{lang === 'hi' ? 'डार्क' : 'Dark'}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
      )}

      {/* Compact Language Toggle inside Clean ?embed=1 Section Mode */}
      {isEmbedMode && (
        <div className="max-w-7xl w-full mx-auto px-3.5 sm:px-6 lg:px-8 pt-3 flex items-center justify-end gap-2 text-xs">
          <button
            type="button"
            onClick={() => setLang((prev) => (prev === 'en' ? 'hi' : 'en'))}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-slate-300 dark:border-[#243656] bg-white dark:bg-[#0d1626] text-slate-800 dark:text-slate-200 hover:border-cyan-500 transition-colors font-medium cursor-pointer"
          >
            <Languages className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
            <span>{lang === 'en' ? 'हिंदी' : 'English'}</span>
          </button>
          <button
            type="button"
            onClick={() => setDarkMode((prev) => !prev)}
            aria-label={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-slate-300 dark:border-[#243656] bg-white dark:bg-[#0d1626] text-slate-800 dark:text-slate-200 hover:border-cyan-500 transition-colors font-medium cursor-pointer"
          >
            {darkMode ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5 text-slate-700" />}
          </button>
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full min-w-0 mx-auto px-3.5 sm:px-6 lg:px-8 py-5 sm:py-8">
        {!isEmbedMode && <UrgentDeadlineTicker jobs={jobs} lang={lang} onSelectJob={handleSelectJob} />}
        {/* Toast Notification */}
        {toastMessage && (
          <div className="mb-5 px-4 py-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-700/60 text-emerald-800 dark:text-emerald-200 text-xs sm:text-sm font-medium break-words">
            {toastMessage}
          </div>
        )}

        {/* Active View Routing */}
        <Suspense fallback={<div className="py-10 text-center text-sm text-slate-500">{lang === 'hi' ? 'पेज लोड हो रहा है…' : 'Loading page…'}</div>}>
        {activeTab === 'jobs' && selectedJob ? (
          <JobDetailView
            job={selectedJob}
            allJobs={jobs}
            lang={lang}
            isSaved={savedJobIds.includes(selectedJob.id)}
            onToggleSave={toggleSaveJob}
            onBack={handleBackToJobs}
            onSelectJob={handleSelectJob}
            onFilterQualification={(q) => handleQualificationChange(q)}
            onFilterDistrict={(d) => handleDistrictChange(d)}
            onUpdateJob={handleUpdateJob}
            onOpenOfficialPdf={(j) => setNoticeModalJob(j)}
            onOpenSyllabus={openSamvidaSyllabus}
          />
        ) : activeTab === 'permanent' ? (
          <PermanentJobsView
            lang={lang}
            onOpenPermanentAdmitCards={() => {
              setAdmitCardInitialSection('permanent');
              setActiveTab('admit-card');
              setSelectedSlug(null);
              pushUrl('/admit-card');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        ) : activeTab === 'admissions' ? (
          <AdmissionsView lang={lang} />
        ) : activeTab === 'scholarships' ? (
          <ScholarshipsView lang={lang} />
        ) : activeTab === 'admit-card' ? (
          <AdmitCardView
            jobs={jobs}
            lang={lang}
            initialSection={admitCardInitialSection}
            onSelectJob={handleSelectJob}
          />
        ) : activeTab === 'results' ? (
          <ResultsMeritView
            jobs={jobs}
            lang={lang}
            onSelectJob={handleSelectJob}
          />
        ) : activeTab === 'answer-keys' ? (
          <AnswerKeysView
            jobs={jobs}
            lang={lang}
            onSelectJob={handleSelectJob}
          />
        ) : activeTab === 'syllabus' ? (
          <SyllabusHubView
            lang={lang}
          />
        ) : activeTab === 'seo' ? (
          <AutoSyncSeoHub
            jobs={jobs}
            syncStatus={syncStatus}
            lang={lang}
            onSyncComplete={handleSyncComplete}
            onUpdateAutoConfig={handleUpdateAutoConfig}
            onSelectJob={handleSelectJob}
            onFilterByState={handleStateChange}
          />
        ) : (
          /* Primary View: Samvida Jobs Listing */
          <div className="space-y-5 sm:space-y-6 min-w-0">
            {/* Hero Intro & Primary Focal Anchor */}
            <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 sm:gap-6 pb-5 sm:pb-6 border-b border-slate-200 dark:border-[#18243b]">
              <div className="max-w-3xl min-w-0">
                <p className="text-xs font-semibold text-cyan-700 dark:text-cyan-400 mb-1.5">
                  {stateFilter !== 'All'
                    ? `${stateFilter} · ${lang === 'hi' ? 'राज्यवार संविदा भर्ती पोर्टल' : 'State-Wise Samvida Jobs'}`
                    : qualificationFilter !== 'All'
                      ? `${qualificationFilter} · ${lang === 'hi' ? 'योग्यता अनुसार संविदा भर्ती' : 'Qualification-Wise Samvida Jobs'}`
                      : districtFilter !== 'All'
                        ? `${districtFilter} · ${lang === 'hi' ? 'जिलावार संविदा भर्ती' : 'District-Wise Samvida Jobs'}`
                        : lang === 'hi'
                          ? 'अस्पताल, NHM, रेलवे, बिजली, पंचायत, IT व सरकारी संविदा भर्ती'
                          : 'Hospital, NHM, AIIMS, SSC, Railways, Power, Teaching & IT'}
                </p>
                <h1 className="text-2xl sm:text-4xl font-bold text-slate-900 dark:text-white tracking-tight mb-2.5 leading-tight">
                  {heroHeading}
                </h1>
                <p className="text-xs sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                  {lang === 'hi'
                    ? 'अस्पताल से लेकर बिजली विभाग, पंचायत, रेलवे, SSC और IT तक सभी असली संविदा भर्तियाँ अपने आप अपडेट होती हैं। योग्यता, जिला और आयु कैलकुलेटर के साथ सीधा Apply Online लिंक पाएं।'
                    : 'Real contractual vacancies across Hospital, NHM, Power, Panchayat, Railways, SSC, and IT auto-synced with qualification & district pages, age eligibility checker, and direct Apply Online links.'}
                </p>
              </div>

              {showLocalSync && (
                <div className="flex items-center gap-3 shrink-0">
                  <button
                    type="button"
                    onClick={handleQuickLiveSync}
                    disabled={quickSyncing}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <RefreshCw className={`w-4 h-4 shrink-0 ${quickSyncing ? 'animate-spin' : ''}`} />
                    <span>
                      {quickSyncing
                        ? lang === 'hi'
                          ? 'लाइव भर्ती खोज रहा है...'
                          : 'Fetching Real Jobs...'
                        : lang === 'hi'
                          ? 'लाइव नई भर्तियाँ सिंक करें (Local)'
                          : 'Sync Live Real Jobs (Local)'}
                    </span>
                  </button>
                </div>
              )}
            </section>

            {/* Quick Status Tabs (All / Closing Soon / Saved Jobs) + Qualification Finder */}
            <section className="space-y-3 sm:space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                {/* Quick Mode Tabs */}
                <div className="grid grid-cols-3 sm:inline-flex items-center gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-[#0d1626] border border-slate-200 dark:border-[#1c2a44]">
                  <button
                    type="button"
                    onClick={() => setQuickListMode('all')}
                    className={`px-2.5 sm:px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      quickListMode === 'all'
                        ? 'bg-white dark:bg-[#162642] text-cyan-700 dark:text-cyan-300 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {lang === 'hi' ? `सभी (${activeJobs.length})` : `Active (${activeJobs.length})`}
                  </button>

                  <button
                    type="button"
                    onClick={() => setQuickListMode('closing-soon')}
                    className={`inline-flex items-center justify-center gap-1 px-2.5 sm:px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      quickListMode === 'closing-soon'
                        ? 'bg-white dark:bg-[#162642] text-amber-600 dark:text-amber-300 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <Clock className="w-3.5 h-3.5 shrink-0" />
                    <span>{lang === 'hi' ? `जल्द बंद (${closingSoonCount})` : `Closing Soon (${closingSoonCount})`}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setQuickListMode('saved')}
                    className={`inline-flex items-center justify-center gap-1 px-2.5 sm:px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      quickListMode === 'saved'
                        ? 'bg-white dark:bg-[#162642] text-cyan-700 dark:text-cyan-300 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <Bookmark className="w-3.5 h-3.5 shrink-0" />
                    <span>{lang === 'hi' ? `सेव (${savedJobIds.length})` : `Saved (${savedJobIds.length})`}</span>
                  </button>
                </div>

                {/* View Mode Toggle + Sort */}
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative flex-1 sm:flex-initial">
                    <ArrowUpDown className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <select
                      aria-label="Sort Samvida Jobs"
                      value={sortMode}
                      onChange={(e) => setSortMode(e.target.value as JobSortMode)}
                      className="w-full sm:w-auto pl-8 pr-3 py-1.5 rounded-xl bg-white dark:bg-[#0d1626] border border-slate-200 dark:border-[#1c2a44] text-xs font-semibold text-slate-700 dark:text-slate-200 focus:outline-none focus:border-cyan-500 cursor-pointer"
                    >
                      <option value="default">
                        {lang === 'hi' ? 'क्रम: नवीनतम पहले' : 'Sort: Latest First'}
                      </option>
                      <option value="closing-soon">
                        {lang === 'hi' ? 'अंतिम तिथि सबसे करीब' : 'Sort: Closing Soonest'}
                      </option>
                      <option value="highest-salary">
                        {lang === 'hi' ? 'सबसे अधिक वेतन (₹)' : 'Sort: Highest Salary'}
                      </option>
                      <option value="most-vacancies">
                        {lang === 'hi' ? 'सबसे अधिक पद' : 'Sort: Most Vacancies'}
                      </option>
                    </select>
                  </div>

                  <div className="grid grid-cols-2 sm:inline-flex items-center gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-[#0d1626] border border-slate-200 dark:border-[#1c2a44]">
                    <button
                      type="button"
                      onClick={() => setViewMode('cards')}
                      className={`inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                        viewMode === 'cards'
                          ? 'bg-white dark:bg-[#162642] text-cyan-700 dark:text-cyan-300 shadow-xs'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      <LayoutList className="w-3.5 h-3.5" />
                      <span>{lang === 'hi' ? 'कार्ड व्यू' : 'Card View'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode('table')}
                      className={`inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                        viewMode === 'table'
                          ? 'bg-white dark:bg-[#162642] text-cyan-700 dark:text-cyan-300 shadow-xs'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      <TableProperties className="w-3.5 h-3.5" />
                      <span>{lang === 'hi' ? 'लिस्ट व्यू' : 'Quick List'}</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Zero-Fee (₹0) & Walk-in / No-Exam Quick Toggles */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setZeroFeeOnly((v) => !v)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                    zeroFeeOnly
                      ? 'bg-emerald-600 border-emerald-600 text-white'
                      : 'bg-white dark:bg-[#0d1626] border-slate-200 dark:border-[#1c2a44] text-slate-700 dark:text-slate-300 hover:border-emerald-500/70'
                  }`}
                >
                  <IndianRupee className="w-3.5 h-3.5" />
                  <span>
                    {lang === 'hi'
                      ? `निःशुल्क फॉर्म ₹0 (${zeroFeeCount})`
                      : `Zero Fee ₹0 (${zeroFeeCount})`}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setWalkInOnly((v) => !v)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                    walkInOnly
                      ? 'bg-cyan-600 border-cyan-600 text-white'
                      : 'bg-white dark:bg-[#0d1626] border-slate-200 dark:border-[#1c2a44] text-slate-700 dark:text-slate-300 hover:border-cyan-500/70'
                  }`}
                >
                  <UserCheck className="w-3.5 h-3.5" />
                  <span>
                    {lang === 'hi'
                      ? `बिना परीक्षा / वॉक-इन (${walkInCount})`
                      : `Walk-in / No Exam (${walkInCount})`}
                  </span>
                </button>

                {expiredJobsCount > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowExpiredArchive((v) => !v)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                      showExpiredArchive
                        ? 'bg-slate-700 border-slate-700 text-white'
                        : 'bg-white dark:bg-[#0d1626] border-slate-200 dark:border-[#1c2a44] text-slate-600 dark:text-slate-400 hover:border-slate-400'
                    }`}
                  >
                    <span>
                      {showExpiredArchive
                        ? lang === 'hi'
                          ? 'समाप्त तिथियाँ छिपाएं'
                          : 'Hide Expired'
                        : lang === 'hi'
                          ? `समाप्त आर्काइव (${expiredJobsCount})`
                          : `Expired Archive (${expiredJobsCount})`}
                    </span>
                  </button>
                )}

                <span className="text-xs text-slate-500 dark:text-slate-400 ml-auto tabular-nums">
                  {lang === 'hi'
                    ? `${filteredJobs.length} सक्रिय संविदा भर्तियाँ`
                    : `Showing ${samvidaCatalog.total} active Samvida jobs`}
                </span>
              </div>

              {/* Search + State + District + Qualification Dropdowns (Zero Mobile Side-Scroll) */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 sm:gap-3">
                {/* Search Input */}
                <div className="md:col-span-4 relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={
                      lang === 'hi'
                        ? 'पद, अस्पताल, जिला या विभाग खोजें...'
                        : 'Search Hospital, NHM, District, Nurse...'
                    }
                    className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-white dark:bg-[#0d1626] border border-slate-300 dark:border-[#213250] text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-cyan-500"
                  />
                </div>

                {/* Qualification Finder Select */}
                <div className="md:col-span-3 relative">
                  <GraduationCap className="w-4 h-4 text-cyan-600 dark:text-cyan-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <select
                    aria-label="Filter by Qualification"
                    value={qualificationFilter}
                    onChange={(e) => handleQualificationChange(e.target.value as 'All' | QualificationLevel)}
                    className="w-full min-w-0 pl-9 pr-3 py-2.5 rounded-lg bg-white dark:bg-[#0d1626] border border-slate-300 dark:border-[#213250] text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500 cursor-pointer"
                  >
                    <option value="All">
                      {lang === 'hi' ? 'सभी योग्यता (10वीं / 12वीं / नर्सिंग...)' : 'All Qualifications (10th, 12th, Grad...)'}
                    </option>
                    {QUALIFICATION_LEVELS.map((qual) => (
                      <option key={qual} value={qual}>
                        {lang === 'hi' ? QUALIFICATION_LABELS_HI[qual] : qual}
                      </option>
                    ))}
                  </select>
                </div>

                {/* State & District Side-by-Side on Mobile */}
                <div className="grid grid-cols-2 md:col-span-5 gap-2">
                  <select
                    aria-label="Filter by State"
                    value={stateFilter}
                    onChange={(e) => handleStateChange(e.target.value)}
                    className="w-full min-w-0 px-3 py-2.5 rounded-lg bg-white dark:bg-[#0d1626] border border-slate-300 dark:border-[#213250] text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500 cursor-pointer"
                  >
                    {uniqueStates.map((st) => (
                      <option key={st} value={st}>
                        {st === 'All' ? (lang === 'hi' ? 'सभी राज्य' : 'All States') : st}
                      </option>
                    ))}
                  </select>

                  <div className="relative min-w-0">
                    <MapPin className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <select
                      aria-label="Filter by District"
                      value={districtFilter}
                      onChange={(e) => handleDistrictChange(e.target.value)}
                      className="w-full min-w-0 pl-8 pr-2.5 py-2.5 rounded-lg bg-white dark:bg-[#0d1626] border border-slate-300 dark:border-[#213250] text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500 cursor-pointer"
                    >
                      {uniqueDistricts.map((dist) => (
                        <option key={dist} value={dist}>
                          {dist === 'All' ? (lang === 'hi' ? 'सभी जिले / शहर' : 'All Districts / Cities') : dist}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Mobile Sector Dropdown (Zero Horizontal Scrollbar) */}
              <div className="sm:hidden">
                <select
                  aria-label="Filter by Field"
                  value={sectorFilter}
                  onChange={(e) => setSectorFilter(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-lg bg-white dark:bg-[#0d1626] border border-slate-300 dark:border-[#213250] text-xs text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500 cursor-pointer"
                >
                  {sectors.map((sec) => (
                    <option key={sec} value={sec}>
                      {sec === 'All' ? (lang === 'hi' ? 'सभी विभाग / क्षेत्र' : 'All Fields / Sectors') : sec}
                    </option>
                  ))}
                </select>
              </div>

              {/* Desktop / Tablet Wrapped Qualification + Sector Filter Controls */}
              <div className="hidden sm:flex flex-wrap items-center gap-2">
                {sectors.map((sec) => {
                  const active = sectorFilter === sec;
                  return (
                    <button
                      key={sec}
                      type="button"
                      onClick={() => setSectorFilter(sec)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                        active
                          ? 'bg-cyan-600 border-cyan-600 text-white'
                          : 'bg-white dark:bg-[#0d1626] border-slate-200 dark:border-[#1c2a44] text-slate-700 dark:text-slate-300 hover:border-cyan-500/60'
                      }`}
                    >
                      {sec === 'All' ? (lang === 'hi' ? 'सभी क्षेत्र' : 'All Fields') : sec}
                    </button>
                  );
                })}
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium text-rose-600 dark:text-rose-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer ml-auto"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{lang === 'hi' ? 'फ़िल्टर हटाएं' : 'Reset'}</span>
                  </button>
                )}
              </div>

              {/* Mobile Reset Link */}
              {hasActiveFilters && (
                <div className="sm:hidden flex justify-end">
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="inline-flex items-center gap-1 text-xs font-medium text-rose-600 dark:text-rose-400 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{lang === 'hi' ? 'सभी फ़िल्टर हटाएं' : 'Reset Filters'}</span>
                  </button>
                </div>
              )}
            </section>

            {/* Results Section */}
            {filteredJobs.length === 0 && samvidaCatalog.loading ? (
              <div className="rounded-2xl border border-slate-200 dark:border-[#1c2a44] p-8 text-center text-sm text-slate-500">
                {lang === 'hi' ? 'भर्तियाँ लोड हो रही हैं…' : 'Loading vacancies…'}
              </div>
            ) : filteredJobs.length === 0 ? (
              <div className="bg-white dark:bg-[#0d1626] border border-slate-200 dark:border-[#1c2a44] rounded-2xl p-8 sm:p-10 text-center">
                <p className="text-base font-semibold text-slate-900 dark:text-white mb-2">
                  {quickListMode === 'saved'
                    ? lang === 'hi'
                      ? 'आपने अभी कोई संविदा नौकरी सेव नहीं की है'
                      : 'No saved Samvida jobs yet'
                    : lang === 'hi'
                      ? 'इस फ़िल्टर में अभी कोई संविदा भर्ती नहीं है'
                      : 'No Samvida vacancies in this filter yet'}
                </p>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mb-5">
                  {quickListMode === 'saved'
                    ? lang === 'hi'
                      ? 'किसी भी भर्ती कार्ड पर बुकमार्क आइकन दबाकर उसे यहाँ सेव कर सकते हैं।'
                      : 'Tap the bookmark icon on any Samvida vacancy card to save it here for quick access.'
                    : lang === 'hi'
                      ? 'सीधे लाइव Google सर्च से इस फील्ड की असली भर्तियाँ खींचें या फ़िल्टर रीसेट करें।'
                      : 'Fetch real contractual openings for this field via Live Sync, or reset filters.'}
                </p>
                <div className="flex flex-col sm:flex-row justify-center gap-2.5 sm:gap-3">
                  {quickListMode !== 'saved' && showLocalSync && (
                    <button
                      type="button"
                      onClick={handleQuickLiveSync}
                      disabled={quickSyncing}
                      className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold cursor-pointer"
                    >
                      <RefreshCw className={`w-4 h-4 ${quickSyncing ? 'animate-spin' : ''}`} />
                      <span>{lang === 'hi' ? 'लाइव भर्ती खोजें (Local)' : 'Sync Live Jobs (Local)'}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="px-4 py-2.5 rounded-lg border border-slate-300 dark:border-[#2a3b5a] text-sm font-semibold text-slate-800 dark:text-slate-200 cursor-pointer"
                  >
                    {lang === 'hi' ? 'सभी भर्तियाँ दिखाएं' : 'Show All Jobs'}
                  </button>
                </div>
              </div>
            ) : viewMode === 'cards' ? (
              <div className="grid gap-3.5 sm:gap-4 min-w-0">
                {filteredJobs.map((job) => (
                  <JobCard
                    key={job.id}
                    job={job}
                    lang={lang}
                    isSaved={savedJobIds.includes(job.id)}
                    onToggleSave={toggleSaveJob}
                    onSelect={handleSelectJob}
                    onOpenOfficialPdf={(j) => setNoticeModalJob(j)}
                    onOpenSyllabus={openSamvidaSyllabus}
                  />
                ))}
              </div>
            ) : (
              /* Sarkari Result Style Fast 1-Click List: Mobile Compact Stack + Desktop 7-Column Table */
              <div className="bg-white dark:bg-[#0d1626] border border-slate-200 dark:border-[#1c2a44] rounded-2xl overflow-hidden">
                {/* Mobile Native Compact List (Zero Side-Scroll) */}
                <div className="md:hidden divide-y divide-slate-100 dark:divide-[#152238]">
                  {filteredJobs.map((job) => {
                    const jobPath = buildJobPath(job.slug);
                    const isSaved = savedJobIds.includes(job.id);
                    return (
                      <div key={job.id} className="p-4 space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <a
                            href={jobPath}
                            onClick={(e) => {
                              if (e.metaKey || e.ctrlKey) return;
                              e.preventDefault();
                              handleSelectJob(job);
                            }}
                            className="block text-sm font-bold text-cyan-700 dark:text-cyan-300 leading-snug break-words"
                          >
                            {lang === 'hi' ? job.titleHi || job.titleEn : job.titleEn}
                          </a>
                          <button
                            type="button"
                            onClick={() => toggleSaveJob(job.id)}
                            aria-label="Save job"
                            className={`p-1 rounded shrink-0 cursor-pointer ${
                              isSaved ? 'text-amber-500' : 'text-slate-400'
                            }`}
                          >
                            <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
                          </button>
                        </div>
                        <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                          <span>{job.state} · {job.totalVacancies}</span>
                          <span className="text-amber-700 dark:text-amber-300 font-semibold text-right">
                            {lang === 'hi' ? 'अंतिम:' : 'Last:'} {job.dates.lastDate}
                          </span>
                          <span>{lang === 'hi' ? 'प्रारंभ:' : 'Start:'} {job.dates.startDate}</span>
                          <span className="text-right truncate">{job.fees.summary}</span>
                        </div>
                        <div className="grid grid-cols-3 gap-1.5 pt-1">
                          <a
                            href={sanitizeExternalUrl(job.applyOnlineUrl)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center justify-center gap-1 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
                          >
                            <span>{lang === 'hi' ? 'Apply' : 'Apply'}</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                          <button
                            type="button"
                            onClick={() => setNoticeModalJob(job)}
                            className="inline-flex items-center justify-center gap-1 py-2 rounded-lg border border-slate-300 dark:border-[#2a3b5a] text-slate-700 dark:text-slate-200 text-xs font-semibold cursor-pointer"
                          >
                            <FileText className="w-3 h-3 text-blue-600 dark:text-blue-400" />
                            <span>PDF</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => openSamvidaSyllabus(job)}
                            className="inline-flex items-center justify-center gap-1 py-2 rounded-lg bg-[#163570] hover:bg-[#0f295c] text-white text-xs font-semibold cursor-pointer"
                          >
                            <BookOpenCheck className="w-3 h-3 text-emerald-300" />
                            <span>{lang === 'hi' ? 'सिलेबस' : 'Syllabus'}</span>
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
                        <th className="py-3 px-5 font-semibold">
                          {lang === 'hi' ? 'संविदा भर्ती का नाम (क्लिक करके खोलें)' : 'Samvida Vacancy Title (Click to Open)'}
                        </th>
                        <th className="py-3 px-4 font-semibold whitespace-nowrap">{lang === 'hi' ? 'राज्य' : 'State'}</th>
                        <th className="py-3 px-4 font-semibold whitespace-nowrap">{lang === 'hi' ? 'पद' : 'Posts'}</th>
                        <th className="py-3 px-4 font-semibold whitespace-nowrap">{lang === 'hi' ? 'प्रारंभ तिथि' : 'Start Date'}</th>
                        <th className="py-3 px-4 font-semibold whitespace-nowrap">{lang === 'hi' ? 'अंतिम तिथि' : 'Last Date'}</th>
                        <th className="py-3 px-4 font-semibold whitespace-nowrap">{lang === 'hi' ? 'शुल्क' : 'Fee'}</th>
                        <th className="py-3 px-5 font-semibold text-right whitespace-nowrap">{lang === 'hi' ? 'सीधा लिंक' : 'Direct Links'}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-[#152238]">
                      {filteredJobs.map((job) => {
                        const status = getDeadlineStatus(job.dates.isoDeadline);
                        const jobPath = buildJobPath(job.slug);
                        return (
                          <tr key={job.id} className="hover:bg-slate-50 dark:hover:bg-[#101c30] transition-colors">
                            <td className="py-3.5 px-5 max-w-md">
                              <a
                                href={jobPath}
                                onClick={(e) => {
                                  if (e.metaKey || e.ctrlKey) return;
                                  e.preventDefault();
                                  handleSelectJob(job);
                                }}
                                className="text-left font-semibold text-cyan-700 dark:text-cyan-300 hover:underline block"
                              >
                                {lang === 'hi' ? job.titleHi || job.titleEn : job.titleEn}
                              </a>
                              <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                {job.sector} · {job.departmentShort} · {lang === 'hi' ? status.labelHi : status.labelEn}
                              </div>
                            </td>
                            <td className="py-3.5 px-4 text-slate-700 dark:text-slate-300 whitespace-nowrap">
                              {job.state}
                            </td>
                            <td className="py-3.5 px-4 font-mono-tabular font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                              {job.totalVacancies}
                            </td>
                            <td className="py-3.5 px-4 font-mono-tabular text-slate-700 dark:text-slate-300 whitespace-nowrap">
                              {job.dates.startDate}
                            </td>
                            <td className="py-3.5 px-4 font-mono-tabular font-semibold text-amber-700 dark:text-amber-300 whitespace-nowrap">
                              {job.dates.lastDate}
                            </td>
                            <td className="py-3.5 px-4 font-mono-tabular text-slate-700 dark:text-slate-300 whitespace-nowrap">
                              {job.fees.summary}
                            </td>
                            <td className="py-3.5 px-5 text-right whitespace-nowrap">
                              <div className="inline-flex items-center gap-2">
                                <a
                                  href={sanitizeExternalUrl(job.applyOnlineUrl)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
                                >
                                  <span>Apply</span>
                                  <ExternalLink className="w-3 h-3" />
                                </a>
                                <button
                                  type="button"
                                  onClick={() => setNoticeModalJob(job)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-300 dark:border-[#2a3b5a] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#14223a] text-xs font-semibold cursor-pointer"
                                >
                                  <FileText className="w-3 h-3 text-blue-600 dark:text-blue-400" />
                                  <span>PDF</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => openSamvidaSyllabus(job)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#163570] hover:bg-[#0f295c] text-white text-xs font-semibold cursor-pointer"
                                >
                                  <BookOpenCheck className="w-3 h-3 text-emerald-300" />
                                  <span>{lang === 'hi' ? 'सिलेबस' : 'Syllabus'}</span>
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {samvidaCatalog.error && (
              <div role="alert" className="rounded-xl border border-rose-300/40 bg-rose-50 p-4 text-sm text-rose-700 dark:bg-rose-950/20 dark:text-rose-300">
                <span>{samvidaCatalog.error}</span>
                <button type="button" onClick={samvidaCatalog.retry} className="ml-3 font-semibold underline">
                  {lang === 'hi' ? 'फिर से कोशिश करें' : 'Retry'}
                </button>
              </div>
            )}
            {samvidaCatalog.hasMore && (
              <>
                <div ref={samvidaCatalog.sentinelRef} className="h-2" aria-hidden="true" />
                {typeof IntersectionObserver === 'undefined' && (
                  <button type="button" onClick={samvidaCatalog.loadMore} className="mx-auto block rounded-lg border px-4 py-2 text-sm">
                    {lang === 'hi' ? 'और भर्तियाँ लोड करें' : 'Load more vacancies'}
                  </button>
                )}
              </>
            )}
            {samvidaCatalog.loading && filteredJobs.length > 0 && (
              <p className="py-3 text-center text-xs text-slate-500">
                {lang === 'hi' ? 'अगली भर्तियाँ लोड हो रही हैं…' : 'Loading more vacancies…'}
              </p>
            )}

            {/* Crawlable Programmatic SEO Directory: By Qualification & Major Districts */}
            <section className="pt-4 border-t border-slate-200 dark:border-[#18243b] grid md:grid-cols-2 gap-4">
              <div className="bg-white dark:bg-[#0d1626] border border-slate-200 dark:border-[#1c2a44] rounded-xl p-4 sm:p-5">
                <h2 className="text-sm font-bold text-slate-900 dark:text-white mb-2.5">
                  {lang === 'hi' ? 'योग्यता के अनुसार संविदा नौकरियां' : 'Browse Samvida Jobs by Qualification'}
                </h2>
                <div className="flex flex-wrap gap-x-3 gap-y-2 text-xs">
                  {QUALIFICATION_LEVELS.map((q) => (
                    <a
                      key={q}
                      href={buildQualificationPath(q)}
                      onClick={(e) => {
                        e.preventDefault();
                        handleQualificationChange(q);
                      }}
                      className="text-cyan-700 dark:text-cyan-400 hover:underline font-medium"
                    >
                      {lang === 'hi' ? QUALIFICATION_LABELS_HI[q] : q}
                    </a>
                  ))}
                </div>
              </div>

              <div className="bg-white dark:bg-[#0d1626] border border-slate-200 dark:border-[#1c2a44] rounded-xl p-4 sm:p-5">
                <h2 className="text-sm font-bold text-slate-900 dark:text-white mb-2.5">
                  {lang === 'hi' ? 'प्रमुख जिलों की संविदा भर्तियाँ' : 'Browse by Major District / City'}
                </h2>
                <div className="flex flex-wrap gap-x-3 gap-y-2 text-xs">
                  {uniqueDistricts
                    .filter((d) => d !== 'All')
                    .slice(0, 14)
                    .map((d) => (
                      <a
                        key={d}
                        href={buildDistrictPath(d)}
                        onClick={(e) => {
                          e.preventDefault();
                          handleDistrictChange(d);
                        }}
                        className="text-cyan-700 dark:text-cyan-400 hover:underline font-medium"
                      >
                        {d}
                      </a>
                    ))}
                </div>
              </div>
            </section>
          </div>
        )}
        </Suspense>
      </main>

      {/* Official Notification Sheet & PDF Modal */}
      {noticeModalJob && (
        <Suspense fallback={null}>
          <OfficialNoticeModal
            job={noticeModalJob}
            lang={lang}
            onClose={() => setNoticeModalJob(null)}
          />
        </Suspense>
      )}

      {/* Official Syllabus & Exam Pattern Modal (Live Govt PDF Fetch) */}
      {syllabusTarget && (
        <Suspense fallback={null}>
          <SyllabusModal
            target={syllabusTarget}
            lang={lang}
            onClose={() => setSyllabusTarget(null)}
          />
        </Suspense>
      )}

      {/* Clean SEO Footer with Crawl Links (Hidden in Clean ?embed=1 Section Mode) */}
      {!isEmbedMode && (
      <footer className="mt-12 border-t border-slate-200 dark:border-[#152036] bg-white dark:bg-[#060b16]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <p className="text-center sm:text-left">
            © 2026 fillupo.in ·{' '}
            {lang === 'hi'
              ? 'आधिकारिक नोटिस ही अंतिम स्रोत है। आवेदन से पहले आधिकारिक PDF अवश्य जांचें।'
              : 'Official notice is the final source. Always verify dates, fees, and eligibility on the official PDF.'}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <a
              href="/portal"
              className="hover:text-amber-600 dark:hover:text-amber-400 font-semibold"
            >
              {lang === 'hi' ? 'जन सेवा पोर्टल' : 'Jan Seva Portal'}
            </a>
            <a
              href="/permanent-jobs"
              onClick={(e) => {
                e.preventDefault();
                handleNavigate('permanent');
              }}
              className="hover:text-emerald-600 dark:hover:text-emerald-400 font-medium"
            >
              {lang === 'hi' ? 'परमानेंट नौकरियां' : 'Permanent Jobs'}
            </a>
            <a
              href="/admissions"
              onClick={(e) => {
                e.preventDefault();
                handleNavigate('admissions');
              }}
              className="hover:text-blue-600 dark:hover:text-blue-400 font-medium"
            >
              {lang === 'hi' ? 'एडमिशन व प्रवेश' : 'Admissions'}
            </a>
            <a
              href="/scholarships"
              onClick={(e) => {
                e.preventDefault();
                handleNavigate('scholarships');
              }}
              className="hover:text-blue-600 dark:hover:text-blue-400 font-medium"
            >
              {lang === 'hi' ? 'छात्रवृत्तियाँ' : 'Scholarships'}
            </a>
            <a
              href="/admit-card"
              onClick={(e) => {
                e.preventDefault();
                handleNavigate('admit-card');
              }}
              className="hover:text-cyan-600 dark:hover:text-cyan-400"
            >
              {lang === 'hi' ? 'एडमिट कार्ड' : 'Admit Card'}
            </a>
            <a
              href="/results-merit"
              onClick={(e) => {
                e.preventDefault();
                handleNavigate('results');
              }}
              className="hover:text-cyan-600 dark:hover:text-cyan-400"
            >
              {lang === 'hi' ? 'रिजल्ट व मेरिट' : 'Results & Merit'}
            </a>



            {showLocalSync && (
              <a
                href="/seo-hub"
                onClick={(e) => {
                  e.preventDefault();
                  handleNavigate('seo');
                }}
                className="hover:text-cyan-600 dark:hover:text-cyan-400"
              >
                {lang === 'hi' ? 'ऑटो-सिंक व SEO हब (Local)' : 'Auto-Sync & SEO Hub (Local)'}
              </a>
            )}
          </div>
        </div>
      </footer>
      )}
    </div>
  );
}
