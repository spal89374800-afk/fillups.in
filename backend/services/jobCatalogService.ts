import { INITIAL_SAMVIDA_JOBS } from '../../frontend/original/data/samvidaJobs.ts';
import { PERMANENT_GOVT_JOBS } from '../../frontend/original/data/permanentJobs.ts';
import {
  getGovernmentNoticeBySlug,
  listGovernmentNotices,
  type GovernmentNoticePublic,
} from './governmentNoticeService.ts';
import { isMongoConnected } from '../config/db.ts';
import { STATES_LOCATIONS } from '../data/locations.ts';
import type { QualificationLevel, SamvidaJob } from '../../frontend/original/types/job.ts';
import type { PermanentGovtJob, PermanentQualTag } from '../../frontend/original/data/permanentJobs.ts';

let cachedLiveJobs: SamvidaJob[] = [];
let liveJobsCachedAt = 0;
const LIVE_JOBS_CACHE_MS = 60_000;

function deadlineDaysLeft(date?: string): number | null {
  if (!date) return null;
  const parsed = new Date(`${date}T23:59:59`);
  if (Number.isNaN(parsed.getTime())) return null;
  const now = new Date();
  const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.ceil((parsed.getTime() - todayMidnight.getTime()) / 86_400_000);
}

function isExpired(date?: string): boolean {
  const daysLeft = deadlineDaysLeft(date);
  return daysLeft !== null && daysLeft < 0;
}

function getQualifications(job: SamvidaJob): QualificationLevel[] {
  if (job.qualificationLevels?.length) return job.qualificationLevels;
  const text = [
    job.qualificationSummary,
    job.titleEn,
    ...job.vacancyBreakdown.map(row => `${row.postName} ${row.qualification}`),
  ].join(' ').toLowerCase();
  const found = new Set<QualificationLevel>();
  if (/\b(10th|matric|high school|ward attendant|dresser|lineman)\b/.test(text)) found.add('10th Pass');
  if (/\b(12th|10\+2|intermediate|higher secondary|deo|data entry|gram rozgar)\b/.test(text)) found.add('12th Pass');
  if (/\b(iti|diploma|dmlt|dca|adca|pgdca|polytechnic|radiology|ot tech|d\.el\.ed|wireman|electrician)\b/.test(text)) found.add('ITI / Diploma');
  if (/\b(anm|gnm|nursing|staff nurse|cho|cch|midwifery|nurse)\b/.test(text)) found.add('ANM / GNM / Nursing');
  if (/\b(graduat|b\.sc|b\.com|b\.tech|b\.e\.|bca|b\.ed|officer|accountant|consultant|degree)\b/.test(text)) found.add('Graduation');
  if (/\b(mbbs|md|ms|post graduate|master|pgt|m\.sc|mca|m\.com|pg degree|medical officer|doctor)\b/.test(text)) found.add('Post Graduate / Medical');
  return found.size ? Array.from(found) : ['Graduation'];
}

function getDistricts(job: SamvidaJob): string[] {
  const stateDistricts = STATES_LOCATIONS.find(location => location.state === job.state)?.districts;
  if (job.districts?.length) {
    if (job.districts.length >= 3 && stateDistricts && job.state !== 'All India') {
      return Array.from(new Set([...job.districts, ...stateDistricts]));
    }
    return job.districts;
  }
  return stateDistricts || [job.state === 'All India' ? 'New Delhi' : job.state];
}

function isZeroFee(job: SamvidaJob): boolean {
  return /₹\s*0\b|\brs\.?\s*0\b|\bfree\b|no\s*(application\s*)?fee|\bnil\b|निःशुल्क|कोई शुल्क नहीं/i.test(
    `${job.fees.summary || ''} ${job.fees.generalObc || ''}`
  );
}

function isWalkIn(job: SamvidaJob): boolean {
  return job.applyMode === 'Walk-in + Online' ||
    /walk[\s-]?in|no\s+written\s+exam|direct\s+merit|merit\s+list|merit[\s-]?based|interview\s+only/i.test(
      `${job.selectionProcess || ''} ${job.syllabus || ''} ${job.dates.examOrInterviewDate || ''}`
    );
}

function maxSalary(job: SamvidaJob): number {
  const values = [`${job.salarySummary || ''}`, ...job.vacancyBreakdown.map(row => row.salary || '')]
    .join(' ')
    .matchAll(/₹\s?([\d,]+)/g);
  return Math.max(0, ...Array.from(values, match => Number(match[1].replace(/,/g, ''))).filter(value => value >= 3000 && value <= 350000));
}

function vacancyCount(job: SamvidaJob): number {
  const value = Number((job.totalVacancies || '').replace(/,/g, '').match(/\d+/)?.[0] || 0);
  return Number.isFinite(value) ? value : 0;
}

function safeUrl(value?: string | null): string {
  if (!value) return '';
  try {
    const url = new URL(value.trim());
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.toString() : '';
  } catch {
    return '';
  }
}

function mapLiveNotice(notice: GovernmentNoticePublic): SamvidaJob | null {
  const title = (notice.title || '').trim();
  const sourceUrl = safeUrl(notice.sourceUrl);
  const website = safeUrl(notice.websiteUrl) || sourceUrl;
  const apply = safeUrl(notice.applicationUrl) || safeUrl(notice.applyUrl) || website;
  const host = new URL(sourceUrl || website || 'https://invalid.local').hostname.toLowerCase();
  if (
    title.length < 18 ||
    /[\u0900-\u0AFF]/.test(title) ||
    /\b(webshell|trav2|test|demo|lorem|dummy|placeholder)\b/i.test(title) ||
    /^(important\s+)?(notice|update|information|circular|order)$/i.test(title) ||
    !(host.endsWith('.gov.in') || host.endsWith('.nic.in') || host.endsWith('.gov')) ||
    !(notice.lastDate || notice.vacancyCount || notice.qualification || notice.applicationFee || notice.applicationStartDate)
  ) return null;
  const isoDeadline = notice.lastDate && !Number.isNaN(new Date(notice.lastDate).getTime())
    ? new Date(notice.lastDate).toISOString().slice(0, 10)
    : undefined;
  const missing = 'Not mentioned in the official notice';
  const sourceName = (notice.sourceName || 'Official source').trim();
  const formattedDate = (value?: string | null) => {
    if (!value || Number.isNaN(new Date(value).getTime())) return missing;
    return new Date(value).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  };
  const slug = `live-${notice.slug}`;
  return {
    id: `live-${notice.id || notice.slug}`,
    slug,
    titleEn: title,
    titleHi: notice.titleHi?.trim() || title,
    shortSummaryEn: notice.description || 'New vacancy published by the official source.',
    shortSummaryHi: notice.description || 'आधिकारिक स्रोत द्वारा जारी नई भर्ती।',
    department: sourceName,
    departmentShort: sourceName.replace(/\([^)]*\)/g, '').trim().slice(0, 28),
    state: notice.state || 'All India',
    sector: 'Central Govt & SSC',
    employmentType: 'Contractual (Samvida)',
    totalVacancies: notice.vacancyCount ? `${notice.vacancyCount.toLocaleString('en-IN')} Posts` : missing,
    qualificationSummary: notice.qualification || missing,
    salarySummary: missing,
    dates: {
      notificationDate: formattedDate(notice.publishedAt),
      startDate: formattedDate(notice.applicationStartDate),
      lastDate: formattedDate(notice.lastDate),
      feeLastDate: formattedDate(notice.lastDate),
      examOrInterviewDate: missing,
      isoDeadline,
    },
    fees: {
      summary: notice.applicationFee || missing,
      generalObc: missing,
      scStPwd: missing,
      female: missing,
      paymentMode: missing,
    },
    ageLimit: { minAge: missing, maxAge: notice.ageLimit || missing, asOnDate: missing, relaxation: missing },
    selectionProcess: missing,
    syllabus: missing,
    officialWebsiteUrl: website || apply || 'https://www.india.gov.in/',
    officialPdfUrl: safeUrl(notice.applyUrl) || website || apply || 'https://www.india.gov.in/',
    applyOnlineUrl: apply || website || 'https://www.india.gov.in/',
    applyMode: 'Online',
    vacancyBreakdown: [],
    importantInstructions: ['Verify all details on the official notice before applying.'],
    lastChecked: formattedDate(new Date().toISOString()),
    isNew: true,
    sourceMethod: 'live-web-sync',
    groundingSources: sourceUrl ? [{ title: sourceName, uri: sourceUrl }] : undefined,
  };
}

function mergeLiveJobs(base: SamvidaJob[], liveJobs: SamvidaJob[]): SamvidaJob[] {
  const knownSlugs = new Set(base.map(job => job.slug));
  const knownTitles = new Set(base.flatMap(job => [job.titleEn, job.titleHi].map(title => title.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ''))));
  const live = liveJobs.filter(job => {
    if (knownSlugs.has(job.slug)) return false;
    const title = job.titleEn.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
    if (knownTitles.has(title)) return false;
    knownSlugs.add(job.slug);
    knownTitles.add(title);
    return true;
  });
  return [...live, ...base];
}

export interface SamvidaCatalogFilters {
  query?: string;
  state?: string;
  sector?: string;
  qualification?: string;
  district?: string;
  quickListMode?: 'all' | 'closing-soon' | 'saved';
  savedIds?: string[];
  zeroFeeOnly?: boolean;
  walkInOnly?: boolean;
  showExpiredArchive?: boolean;
  sortMode?: 'default' | 'closing-soon' | 'highest-salary' | 'most-vacancies';
}

export interface PermanentCatalogFilters {
  query?: string;
  regionScope?: 'all' | 'central' | 'state' | 'ut';
  category?: string;
  state?: string;
  qualification?: string;
  latestOnly?: boolean;
  showArchived?: boolean;
}

export interface CatalogPage<T> {
  items: T[];
  total: number;
  offset: number;
  limit: number;
  hasMore: boolean;
  summary?: Record<string, unknown> | SamvidaCatalogSummary;
}

export interface SamvidaCatalogSummary {
  activeCount: number;
  expiredCount: number;
  closingSoonCount: number;
  zeroFeeCount: number;
  walkInCount: number;
  vacancyCount: number;
}

function paginate<T>(items: T[], offset: number, limit: number): CatalogPage<T> {
  const pageItems = items.slice(offset, offset + limit);
  return {
    items: pageItems,
    total: items.length,
    offset,
    limit,
    hasMore: offset + pageItems.length < items.length,
  };
}

function matchesSamvida(job: SamvidaJob, filters: SamvidaCatalogFilters): boolean {
  if (!filters.showExpiredArchive && filters.quickListMode !== 'saved' && isExpired(job.dates.isoDeadline)) return false;
  if (filters.quickListMode === 'saved' && !filters.savedIds?.includes(job.id)) return false;
  if (filters.quickListMode === 'closing-soon') {
    const daysLeft = deadlineDaysLeft(job.dates.isoDeadline);
    if (daysLeft === null || daysLeft < 0 || daysLeft > 10) return false;
  }
  if (filters.zeroFeeOnly && !isZeroFee(job)) return false;
  if (filters.walkInOnly && !isWalkIn(job)) return false;
  if (filters.state && filters.state !== 'All' && job.state !== filters.state) return false;
  if (filters.sector && filters.sector !== 'All' && job.sector !== filters.sector) return false;
  if (
    filters.qualification &&
    filters.qualification !== 'All' &&
    !getQualifications(job).includes(filters.qualification as QualificationLevel)
  ) return false;
  if (filters.district && filters.district !== 'All' && !getDistricts(job).includes(filters.district)) return false;
  const query = filters.query?.trim().toLowerCase();
  if (query) {
    const searchable = [
      job.titleEn,
      job.titleHi,
      job.department,
      job.departmentShort,
      job.state,
      job.qualificationSummary,
      job.sector,
      ...getDistricts(job),
    ].join(' ').toLowerCase();
    if (!searchable.includes(query)) return false;
  }
  return true;
}

function sortSamvida(jobs: SamvidaJob[], sortMode: SamvidaCatalogFilters['sortMode']): SamvidaJob[] {
  if (sortMode === 'closing-soon') {
    return [...jobs].sort((a, b) => {
      const deadline = (job: SamvidaJob) => {
        const days = deadlineDaysLeft(job.dates.isoDeadline) ?? 9999;
        return days < 0 ? 9999 + Math.abs(days) : days;
      };
      return deadline(a) - deadline(b);
    });
  }
  if (sortMode === 'highest-salary') return [...jobs].sort((a, b) => maxSalary(b) - maxSalary(a));
  if (sortMode === 'most-vacancies') return [...jobs].sort((a, b) => vacancyCount(b) - vacancyCount(a));
  return jobs;
}

function matchesPermanent(job: PermanentGovtJob, filters: PermanentCatalogFilters): boolean {
  if (!filters.showArchived && isExpired(job.isoLastDate)) return false;
  if (filters.regionScope && filters.regionScope !== 'all' && job.regionType !== filters.regionScope) return false;
  if (filters.category && filters.category !== 'all' && job.category !== filters.category) return false;
  if (filters.state && filters.state !== 'All' && job.state !== filters.state) return false;
  if (filters.qualification && filters.qualification !== 'All' && !job.qualificationTags.includes(filters.qualification as PermanentQualTag)) return false;
  if (filters.latestOnly && !job.isNew && (!job.sourceMethod || job.sourceMethod === 'verified-catalog')) return false;
  const query = filters.query?.trim().toLowerCase();
  if (!query) return true;
  return [
    job.titleEn,
    job.titleHi,
    job.board,
    job.boardShort,
    job.state,
    job.majorExamsEn,
    job.majorExamsHi,
    job.qualificationEn,
  ].join(' ').toLowerCase().includes(query);
}

export async function getSamvidaCatalogPage(
  offset: number,
  limit: number,
  filters: SamvidaCatalogFilters = {}
): Promise<CatalogPage<SamvidaJob>> {
  let catalog = INITIAL_SAMVIDA_JOBS;
  if (isMongoConnected()) {
    if (Date.now() - liveJobsCachedAt >= LIVE_JOBS_CACHE_MS) {
      const { notices } = await listGovernmentNotices({ category: 'job', samvida: true, limit: 1000 });
      cachedLiveJobs = notices.flatMap(notice => {
        const job = mapLiveNotice(notice);
        return job ? [job] : [];
      });
      liveJobsCachedAt = Date.now();
    }
    catalog = mergeLiveJobs(catalog, cachedLiveJobs);
  }
  const filtered = sortSamvida(catalog.filter(job => matchesSamvida(job, filters)), filters.sortMode);
  const activeJobs = catalog.filter(job => !isExpired(job.dates.isoDeadline));
  const summary: SamvidaCatalogSummary = {
    activeCount: activeJobs.length,
    expiredCount: catalog.length - activeJobs.length,
    closingSoonCount: activeJobs.filter(job => {
      const daysLeft = deadlineDaysLeft(job.dates.isoDeadline);
      return daysLeft !== null && daysLeft >= 0 && daysLeft <= 10;
    }).length,
    zeroFeeCount: activeJobs.filter(isZeroFee).length,
    walkInCount: activeJobs.filter(isWalkIn).length,
    vacancyCount: activeJobs.reduce((total, job) => total + vacancyCount(job), 0),
  };
  return { ...paginate(filtered, offset, limit), summary };
}

export function getPermanentCatalogPage(
  offset: number,
  limit: number,
  filters: PermanentCatalogFilters = {}
): CatalogPage<PermanentGovtJob> {
  const source = filters.showArchived
    ? PERMANENT_GOVT_JOBS
    : PERMANENT_GOVT_JOBS.filter(job => !isExpired(job.isoLastDate));
  const filtered = source.filter(job => matchesPermanent(job, filters));
  const stateJobs = source.filter(job => job.regionType === 'state');
  const utJobs = source.filter(job => job.regionType === 'ut');
  const summary = {
    regionCounts: {
      all: source.length,
      central: source.filter(job => job.regionType === 'central').length,
      state: stateJobs.length,
      ut: utJobs.length,
      uniqueStates: new Set(stateJobs.map(job => job.state)).size,
      uniqueUts: new Set(utJobs.map(job => job.state)).size,
    },
    states: ['All', 'All India', ...Array.from(new Set(source.map(job => job.state).filter(state => state !== 'All India'))).sort()],
    expiredCount: PERMANENT_GOVT_JOBS.length - PERMANENT_GOVT_JOBS.filter(job => !isExpired(job.isoLastDate)).length,
    latestLiveJobs: PERMANENT_GOVT_JOBS
      .filter(job => !isExpired(job.isoLastDate) && (job.isNew || (job.sourceMethod && job.sourceMethod !== 'verified-catalog')))
      .slice(0, 3),
  };
  return { ...paginate(filtered, offset, limit), summary };
}

export async function findSamvidaCatalogJob(slug: string): Promise<SamvidaJob | undefined> {
  const catalogJob = INITIAL_SAMVIDA_JOBS.find(job => job.slug === slug || job.id === slug);
  if (catalogJob) return catalogJob;
  if (!isMongoConnected()) return undefined;
  const { notice } = await getGovernmentNoticeBySlug(slug.replace(/^live-/, ''));
  if (!notice || !notice.samvida) return undefined;
  return mapLiveNotice(notice) || undefined;
}
