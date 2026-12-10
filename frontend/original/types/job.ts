export type LanguageMode = 'en' | 'hi';

export type JobSector =
  | 'Health & NHM'
  | 'Hospital & Medical'
  | 'Central Govt & SSC'
  | 'IT & Data Entry'
  | 'Teaching & Education'
  | 'Railways & Transport'
  | 'Electricity & Engineering'
  | 'Municipal & Panchayat'
  | 'Banking & PSU'
  | 'Medical & AIIMS'
  | 'Anganwadi & ICDS'
  | 'Outsourcing (Sewayojan / HKRN / UPNL)'
  | 'Defence & ECHS Hospital'
  | 'Court & Legal (DLSA)'
  | 'Agriculture & Pashupalan'
  | 'State Administration';

export interface VacancyBreakdownRow {
  postName: string;
  totalPosts: string;
  qualification: string;
  salary: string;
}

export interface ApplicationFeeDetail {
  summary: string;
  generalObc: string;
  scStPwd: string;
  female: string;
  paymentMode: string;
}

export interface AgeLimitDetail {
  minAge: string;
  maxAge: string;
  asOnDate: string;
  relaxation: string;
}

export interface ImportantDatesDetail {
  notificationDate: string;
  startDate: string;
  lastDate: string;
  feeLastDate: string;
  examOrInterviewDate: string;
  isoDeadline?: string;
}

export type QualificationLevel =
  | '10th Pass'
  | '12th Pass'
  | 'ITI / Diploma'
  | 'ANM / GNM / Nursing'
  | 'Graduation'
  | 'Post Graduate / Medical';

export interface SalaryBreakdownDetail {
  basicMonthly: string;
  allowancesOrIncentive: string;
  deductionsEstimate: string;
  estimatedInHand: string;
  notes?: string;
}

export interface GroundingSource {
  title: string;
  uri: string;
}

export interface SamvidaJob {
  id: string;
  slug: string;
  titleEn: string;
  titleHi: string;
  shortSummaryEn: string;
  shortSummaryHi: string;
  department: string;
  departmentShort: string;
  state: string;
  sector: JobSector;
  employmentType: string;
  totalVacancies: string;
  qualificationSummary: string;
  salarySummary: string;
  dates: ImportantDatesDetail;
  fees: ApplicationFeeDetail;
  ageLimit: AgeLimitDetail;
  selectionProcess: string;
  syllabus: string;
  officialWebsiteUrl: string;
  officialPdfUrl: string;
  applyOnlineUrl: string;
  applyMode: 'Online' | 'Offline / Email' | 'Walk-in + Online';
  vacancyBreakdown: VacancyBreakdownRow[];
  importantInstructions: string[];
  lastChecked: string;
  isNew?: boolean;
  sourceMethod?: 'verified-catalog' | 'ai-ocr-extracted' | 'live-web-sync' | 'manual-entry';
  groundingSources?: GroundingSource[];
  seoKeywords?: string[];
  qualificationLevels?: QualificationLevel[];
  districts?: string[];
  salaryBreakdown?: SalaryBreakdownDetail;
  requiredDocuments?: string[];
  howToApplySteps?: string[];
}

export interface AutoSyncStatus {
  enabled: boolean;
  intervalHours: number;
  lastSyncedAt: string | null;
  lastAddedCount: number;
  lastSectorSynced: string;
  lastStateSynced: string;
  recentSources: GroundingSource[];
}

export interface NoticeExtractionPayload {
  mode: 'file' | 'url' | 'text';
  fileBase64?: string;
  mimeType?: string;
  fileName?: string;
  noticeUrl?: string;
  rawText?: string;
  fallbackOfficialWebsite?: string;
  fallbackApplyUrl?: string;
  fallbackPdfUrl?: string;
}

export type ApplicationTrackerStatus = 'saved' | 'applied' | 'interview' | 'completed';

export interface ApplicationTrackerEntry {
  status: ApplicationTrackerStatus;
  applicationNo: string;
  interviewDate: string;
  note: string;
  updatedAt: string;
}

export type JobSortMode = 'default' | 'closing-soon' | 'highest-salary' | 'most-vacancies';

