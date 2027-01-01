export type CategoryType =
  | 'yojna'
  | 'samvida'
  | 'permanent'
  | 'private-jobs'
  | 'admission'
  | 'scholarship'
  | 'admit-card'
  | 'samvida-admit-card'
  | 'result'
  | 'answer-key'
  | 'syllabus';

export type SectorTheme =
  | 'women'
  | 'kisan'
  | 'education'
  | 'solar'
  | 'housing'
  | 'artisan'
  | 'enterprise'
  | 'health'
  | 'railway'
  | 'welfare';

export type DeadlineType = 'ongoing' | 'fixed';

export type LifecycleStatus = 'active' | 'closing_soon' | 'closed';

export type LanguageType = 'en' | 'hi';

export interface StateEntry {
  name: string;
  nameHi: string;
  slug: string;
  type: 'central' | 'state' | 'ut';
  officialPortal: string;
}

export interface VerificationReport {
  level1SourceDomain: string;
  level2DateSanity: 'passed' | 'expired' | 'year_mismatch_blocked';
  level3PortalReachable: 'verified_live' | 'unchecked' | 'unreachable';
  level4YearSanityPass: boolean;
  verifiedAt: string;
  note: string;
  verifiedSources?: string[];
  corroborationCount?: number;
  autoDiscovered?: boolean;
  officialFeedSource?: boolean;
  securityTrack?: 'govt_4_level' | 'institutional_4_level';
  zeroMiddlemanFeeCheck?: 'passed' | 'blocked';
  pdfExtractedFields?: string[];
  pdfExtractedAt?: string;
}

export interface PostVacancyDetail {
  postName: string;
  vacancies: string;
  qualification: string;
  salary?: string;
  ageLimit?: string;
}

export interface FeeBreakdown {
  general?: string;
  obc?: string;
  ews?: string;
  scSt?: string;
  femalePwbd?: string;
  paymentMode?: string;
}

export interface PortalItem {
  id: string;
  category: CategoryType;
  sectorTheme: SectorTheme;
  securityTrack?: 'govt_4_level' | 'institutional_4_level';
  institutionType?: 'govt_hospital' | 'trust_private_hospital' | 'autonomous_university' | 'reputed_private_corporate';
  advertisementNo?: string;
  title: {
    en: string;
    hi: string;
  };
  organization: {
    en: string;
    hi: string;
  };
  state: string;
  stateSlug: string;
  sector: string;
  qualification: string;
  ageLimit?: string;
  deadlineType: DeadlineType;
  startDate: string; // YYYY-MM-DD
  lastDate?: string; // YYYY-MM-DD (required for fixed-date items; omitted/verified for ongoing schemes)
  feePaymentLastDate?: string;
  examOrInterviewDate?: string;
  noticeYear: number; // Explicit year of official notification (e.g. 2024, 2025, 2026)
  districtsCovered?: string;
  ageCutoffDate?: string;
  minAge?: number;
  maxAge?: number;
  ageRelaxation?: {
    en: string;
    hi: string;
  };
  description: {
    en: string;
    hi: string;
  };
  benefits: {
    en: string;
    hi: string;
  };
  salaryDetails?: {
    en: string;
    hi: string;
  };
  salaryBreakdown?: {
    basicPay: string;
    allowances: string;
    deductions: string;
    netInHand: string;
  };
  eligibility: {
    en: string[];
    hi: string[];
  };
  documentsRequired: {
    en: string[];
    hi: string[];
  };
  postBreakdown?: PostVacancyDetail[];
  feeBreakdown?: FeeBreakdown;
  selectionProcess?: {
    en: string[];
    hi: string[];
  };
  syllabusOverview?: {
    en: string[];
    hi: string[];
  };
  syllabusUrl?: string;
  howToApply?: {
    en: string[];
    hi: string[];
  };
  importantInstructions?: {
    en: string[];
    hi: string[];
  };
  faqs?: Array<{
    q: { en: string; hi: string };
    a: { en: string; hi: string };
  }>;
  applyUrl: string;
  otrUrl?: string;
  officialUrl: string;
  notificationPdfUrl?: string;
  slug: string;
  totalPosts?: string;
  fee: string;
  imageUrl: string;
  // Computed by server verification engine:
  lifecycleStatus?: LifecycleStatus;
  daysRemaining?: number | null;
  verification?: VerificationReport;
}

export interface SyncRunSummary {
  lastSyncedAt: string;
  nextSyncAt?: string;
  autoSyncIntervalMinutes?: number;
  istTime: string;
  totalScanned: number;
  activeCount: number;
  closingSoonCount: number;
  closedBlockedCount: number;
  liveFeedItemsFetched: number;
  newlyDiscoveredCount?: number;
  pdfEnrichedCount?: number;
  sourcesChecked: string[];
}
