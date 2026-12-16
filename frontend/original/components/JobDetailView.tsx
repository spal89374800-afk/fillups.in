import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ExternalLink,
  FileText,
  Globe,
  Share2,
  Check,
  Pencil,
  Save,
  X,
  Bookmark,
  CalendarPlus,
  Wallet,
  ClipboardCheck,
  ListChecks,
  ArrowRight,
  MapPin,
  BookOpenCheck,
} from 'lucide-react';
import type {
  LanguageMode,
  QualificationLevel,
  SamvidaJob,
} from '../types/job';
import {
  buildGoogleCalendarUrl,
  buildShareMessage,
  getDeadlineStatus,
  getJobApplySteps,
  getJobDistricts,
  getJobDocuments,
  getJobQualifications,
  getJobSalaryBreakdown,
  getRelatedJobs,
  QUALIFICATION_LABELS_HI,
  sanitizeExternalUrl,
} from '../utils/jobHelpers';
import { buildDistrictPath, buildJobPath, buildQualificationPath } from '../utils/seoManager';
import { isLocalhostAdmin } from '../utils/adminEnv';
import { AgeEligibilityCalculator } from './AgeEligibilityCalculator';
import { FormFillButton } from './FormFillButton';

interface JobDetailViewProps {
  job: SamvidaJob;
  allJobs: SamvidaJob[];
  lang: LanguageMode;
  isSaved: boolean;
  onToggleSave: (jobId: string) => void;
  onBack: () => void;
  onSelectJob: (job: SamvidaJob) => void;
  onFilterQualification: (qual: QualificationLevel) => void;
  onFilterDistrict: (district: string) => void;
  onUpdateJob: (updated: SamvidaJob) => void;
  onOpenOfficialPdf: (job: SamvidaJob) => void;
  onOpenSyllabus: (job: SamvidaJob) => void;
}

export function JobDetailView({
  job,
  allJobs,
  lang,
  isSaved,
  onToggleSave,
  onBack,
  onSelectJob,
  onFilterQualification,
  onFilterDistrict,
  onUpdateJob,
  onOpenOfficialPdf,
  onOpenSyllabus,
}: JobDetailViewProps) {
  const [copied, setCopied] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<SamvidaJob>(job);
  const [checkedDocs, setCheckedDocs] = useState<Record<number, boolean>>({});
  const showLocalEdit = isLocalhostAdmin();

  const deadline = getDeadlineStatus(job.dates.isoDeadline);
  const title = lang === 'hi' ? job.titleHi || job.titleEn : job.titleEn;
  const summary = lang === 'hi' ? job.shortSummaryHi || job.shortSummaryEn : job.shortSummaryEn;
  const salaryBreakdown = useMemo(() => getJobSalaryBreakdown(job), [job]);
  const documents = useMemo(() => getJobDocuments(job), [job]);
  const applySteps = useMemo(() => getJobApplySteps(job, lang), [job, lang]);
  const relatedJobs = useMemo(() => getRelatedJobs(job, allJobs, 4), [job, allJobs]);
  const qualifications = useMemo(() => getJobQualifications(job), [job]);
  const districts = useMemo(() => getJobDistricts(job), [job]);
  const googleCalUrl = useMemo(() => buildGoogleCalendarUrl(job), [job]);

  useEffect(() => {
    setDraft(job);
    setEditing(false);
    try {
      const saved = localStorage.getItem(`fillupo_doc_check_${job.id}`);
      setCheckedDocs(saved ? JSON.parse(saved) : {});
    } catch {
      setCheckedDocs({});
    }
  }, [job]);

  const toggleDoc = (idx: number) => {
    setCheckedDocs((prev) => {
      const next = { ...prev, [idx]: !prev[idx] };
      try {
        localStorage.setItem(`fillupo_doc_check_${job.id}`, JSON.stringify(next));
      } catch {
        // Ignore storage quota issues
      }
      return next;
    });
  };

  const completedDocsCount = documents.filter((_, idx) => checkedDocs[idx]).length;

  const handleShare = async () => {
    try {
      const url = `${window.location.origin}${buildJobPath(job.slug)}`;
      await navigator.clipboard.writeText(`${buildShareMessage(job, lang)}\n🔗 ${url}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    const todayFormatted = new Intl.DateTimeFormat('en-GB', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    }).format(new Date());
    onUpdateJob({ ...draft, lastChecked: todayFormatted });
    setEditing(false);
  };

  const startEdit = () => {
    setDraft(job);
    setEditing(true);
  };

  return (
    <div className="max-w-5xl mx-auto min-w-0">
      {/* Top Breadcrumb Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-semibold text-cyan-700 dark:text-cyan-400 hover:text-cyan-600 dark:hover:text-cyan-300 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{lang === 'hi' ? 'संविदा नौकरियों पर वापस जाएं' : 'Back to Samvida Jobs'}</span>
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onToggleSave(job.id)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
              isSaved
                ? 'bg-amber-500/15 border-amber-500/40 text-amber-600 dark:text-amber-400'
                : 'border-slate-300 dark:border-[#2a3b5a] text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#14223a]'
            }`}
          >
            <Bookmark className={`w-3.5 h-3.5 ${isSaved ? 'fill-current' : ''}`} />
            <span>{isSaved ? (lang === 'hi' ? 'सेव किया गया' : 'Saved') : (lang === 'hi' ? 'सेव करें' : 'Save Job')}</span>
          </button>

          {showLocalEdit && (
            <button
              type="button"
              onClick={editing ? () => setEditing(false) : startEdit}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-[#2a3b5a] text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#14223a] cursor-pointer"
            >
              {editing ? <X className="w-3.5 h-3.5" /> : <Pencil className="w-3.5 h-3.5" />}
              <span>{editing ? (lang === 'hi' ? 'रद्द करें' : 'Cancel') : (lang === 'hi' ? 'विवरण सुधारें' : 'Edit')}</span>
            </button>
          )}
        </div>
      </div>

      {/* Inline Admin Quick Editor */}
      {editing && (
        <form
          onSubmit={handleSaveEdit}
          className="mb-6 bg-white dark:bg-[#0d1626] border border-cyan-500/60 rounded-xl p-5 sm:p-6 space-y-4"
        >
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-[#1c2a44] pb-3">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              {lang === 'hi' ? 'तिथि, शुल्क, पद और लिंक अपडेट करें' : 'Update Dates, Fees, Vacancies & Official Links'}
            </h2>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{lang === 'hi' ? 'सेव करें' : 'Save Changes'}</span>
            </button>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
            <label className="block sm:col-span-2 lg:col-span-3">
              <span className="block text-xs text-slate-500 dark:text-slate-400 mb-1">Post Title (English)</span>
              <input
                type="text"
                value={draft.titleEn}
                onChange={(e) => setDraft({ ...draft, titleEn: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#08101e] border border-slate-300 dark:border-[#243554] text-slate-900 dark:text-white"
              />
            </label>
            <label className="block">
              <span className="block text-xs text-slate-500 dark:text-slate-400 mb-1">Start Date</span>
              <input
                type="text"
                value={draft.dates.startDate}
                onChange={(e) => setDraft({ ...draft, dates: { ...draft.dates, startDate: e.target.value } })}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#08101e] border border-slate-300 dark:border-[#243554] text-slate-900 dark:text-white"
              />
            </label>
            <label className="block">
              <span className="block text-xs text-slate-500 dark:text-slate-400 mb-1">Last Date</span>
              <input
                type="text"
                value={draft.dates.lastDate}
                onChange={(e) => setDraft({ ...draft, dates: { ...draft.dates, lastDate: e.target.value } })}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#08101e] border border-slate-300 dark:border-[#243554] text-slate-900 dark:text-white"
              />
            </label>
            <label className="block">
              <span className="block text-xs text-slate-500 dark:text-slate-400 mb-1">Total Vacancies</span>
              <input
                type="text"
                value={draft.totalVacancies}
                onChange={(e) => setDraft({ ...draft, totalVacancies: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#08101e] border border-slate-300 dark:border-[#243554] text-slate-900 dark:text-white"
              />
            </label>
            <label className="block">
              <span className="block text-xs text-slate-500 dark:text-slate-400 mb-1">Fee Summary (First Page)</span>
              <input
                type="text"
                value={draft.fees.summary}
                onChange={(e) => setDraft({ ...draft, fees: { ...draft.fees, summary: e.target.value } })}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#08101e] border border-slate-300 dark:border-[#243554] text-slate-900 dark:text-white"
              />
            </label>
            <label className="block">
              <span className="block text-xs text-slate-500 dark:text-slate-400 mb-1">General / OBC Fee</span>
              <input
                type="text"
                value={draft.fees.generalObc}
                onChange={(e) => setDraft({ ...draft, fees: { ...draft.fees, generalObc: e.target.value } })}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#08101e] border border-slate-300 dark:border-[#243554] text-slate-900 dark:text-white"
              />
            </label>
            <label className="block">
              <span className="block text-xs text-slate-500 dark:text-slate-400 mb-1">SC / ST / PwD Fee</span>
              <input
                type="text"
                value={draft.fees.scStPwd}
                onChange={(e) => setDraft({ ...draft, fees: { ...draft.fees, scStPwd: e.target.value } })}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#08101e] border border-slate-300 dark:border-[#243554] text-slate-900 dark:text-white"
              />
            </label>
            <label className="block">
              <span className="block text-xs text-slate-500 dark:text-slate-400 mb-1">Direct Apply Online URL</span>
              <input
                type="url"
                value={draft.applyOnlineUrl}
                onChange={(e) => setDraft({ ...draft, applyOnlineUrl: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#08101e] border border-slate-300 dark:border-[#243554] text-slate-900 dark:text-white"
              />
            </label>
            <label className="block">
              <span className="block text-xs text-slate-500 dark:text-slate-400 mb-1">Official PDF URL</span>
              <input
                type="url"
                value={draft.officialPdfUrl}
                onChange={(e) => setDraft({ ...draft, officialPdfUrl: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#08101e] border border-slate-300 dark:border-[#243554] text-slate-900 dark:text-white"
              />
            </label>
            <label className="block">
              <span className="block text-xs text-slate-500 dark:text-slate-400 mb-1">Official Website URL</span>
              <input
                type="url"
                value={draft.officialWebsiteUrl}
                onChange={(e) => setDraft({ ...draft, officialWebsiteUrl: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#08101e] border border-slate-300 dark:border-[#243554] text-slate-900 dark:text-white"
              />
            </label>
          </div>
        </form>
      )}

      {/* Main Official Portal Detail Container */}
      <div className="bg-white dark:bg-[#0c1526] border border-slate-200 dark:border-[#1c2b47] rounded-2xl overflow-hidden shadow-xs">
        {/* Institutional Deep Royal Navy Hero Banner */}
        <div className="bg-[#0f295c] dark:bg-[#091c40] text-white p-5 sm:p-7">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-blue-200 mb-2.5">
            <span className="font-semibold text-emerald-300">
              {lang === 'hi' ? 'संविदा / सरकारी भर्ती' : 'Samvida Govt Vacancy'}
            </span>
            <span aria-hidden="true">·</span>
            <span>{job.department}</span>
            <span aria-hidden="true">·</span>
            <span>{job.state}</span>
            <span aria-hidden="true">·</span>
            <span
              className={
                deadline.tone === 'urgent'
                  ? 'text-amber-300 font-semibold'
                  : 'text-emerald-300 font-semibold'
              }
            >
              {lang === 'hi' ? deadline.labelHi : deadline.labelEn}
            </span>
          </div>

          <h1 className="text-xl sm:text-3xl font-bold text-white leading-tight mb-2.5 break-words [text-wrap:balance]">
            {title}
          </h1>

          <p className="text-xs sm:text-sm text-blue-100/90 leading-relaxed mb-5 max-w-3xl break-words">
            {summary}
          </p>

          {/* 4-Column At-a-Glance Official Summary Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-white/15 rounded-xl overflow-hidden border border-white/15">
            <div className="bg-[#14346f] dark:bg-[#0d2450] px-3.5 py-3">
              <span className="block text-[11px] text-blue-200">
                {lang === 'hi' ? 'कुल पद (Vacancies)' : 'Total Vacancies'}
              </span>
              <span className="block text-sm sm:text-base font-bold text-white mt-0.5 tabular-nums">
                {job.totalVacancies}
              </span>
            </div>
            <div className="bg-[#14346f] dark:bg-[#0d2450] px-3.5 py-3">
              <span className="block text-[11px] text-amber-200">
                {lang === 'hi' ? 'अंतिम तिथि (Last Date)' : 'Last Date to Apply'}
              </span>
              <span className="block text-sm sm:text-base font-bold text-amber-300 mt-0.5 tabular-nums">
                {job.dates.lastDate}
              </span>
            </div>
            <div className="bg-[#14346f] dark:bg-[#0d2450] px-3.5 py-3">
              <span className="block text-[11px] text-blue-200">
                {lang === 'hi' ? 'आवेदन शुल्क (Fee)' : 'Application Fee'}
              </span>
              <span className="block text-sm sm:text-base font-bold text-white mt-0.5 truncate">
                {job.fees.summary}
              </span>
            </div>
            <div className="bg-[#14346f] dark:bg-[#0d2450] px-3.5 py-3">
              <span className="block text-[11px] text-emerald-200">
                {lang === 'hi' ? 'अनुमानित इन-हैंड सैलरी' : 'Est. In-Hand Salary'}
              </span>
              <span className="block text-sm sm:text-base font-bold text-emerald-300 mt-0.5 tabular-nums truncate">
                {salaryBreakdown.estimatedInHand}
              </span>
            </div>
          </div>
        </div>

        {/* Sub-Hero Metadata & Quick Utility Bar */}
        <div className="px-5 py-3.5 sm:px-7 bg-slate-50 dark:bg-[#0a1324] border-b border-slate-200 dark:border-[#1c2b47] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-600 dark:text-slate-400">
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              {lang === 'hi' ? 'पात्रता:' : 'Qualification:'}
            </span>
            {qualifications.map((q, idx) => (
              <React.Fragment key={q}>
                {idx > 0 && <span aria-hidden="true">·</span>}
                <a
                  href={buildQualificationPath(q)}
                  onClick={(e) => {
                    e.preventDefault();
                    onFilterQualification(q);
                  }}
                  className="text-blue-700 dark:text-blue-400 hover:underline font-medium"
                >
                  {lang === 'hi' ? QUALIFICATION_LABELS_HI[q] : q}
                </a>
              </React.Fragment>
            ))}
            <span aria-hidden="true" className="hidden sm:inline text-slate-300 dark:text-slate-600">|</span>
            <span className="inline-flex items-center gap-1 font-semibold text-slate-800 dark:text-slate-200">
              <MapPin className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400" />
              {lang === 'hi' ? 'जिले:' : 'Districts:'}
            </span>
            {districts.slice(0, 4).map((d, idx) => (
              <React.Fragment key={d}>
                {idx > 0 && <span aria-hidden="true">·</span>}
                <a
                  href={buildDistrictPath(d)}
                  onClick={(e) => {
                    e.preventDefault();
                    onFilterDistrict(d);
                  }}
                  className="text-slate-700 dark:text-slate-300 hover:text-blue-700 dark:hover:text-blue-400 hover:underline"
                >
                  {d}
                </a>
              </React.Fragment>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href={googleCalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#111e35] border border-slate-200 dark:border-[#243656] hover:border-blue-400 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-colors whitespace-nowrap"
            >
              <CalendarPlus className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
              <span>{lang === 'hi' ? 'रिमाइंडर' : 'Reminder'}</span>
            </a>

            <button
              type="button"
              onClick={handleShare}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#111e35] border border-slate-200 dark:border-[#243656] hover:border-blue-400 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Share2 className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400" />}
              <span>{copied ? (lang === 'hi' ? 'कॉपी हुआ' : 'Copied') : (lang === 'hi' ? 'शेयर' : 'Share')}</span>
            </button>
          </div>
        </div>

        {/* SECTION 1: Important Dates & Application Fee (2-Column Official Grid) */}
        <div className="grid md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-slate-200 dark:divide-[#1c2b47] border-b border-slate-200 dark:border-[#1c2b47]">
          {/* Important Dates */}
          <section>
            <div className="px-5 py-3 bg-[#163570] dark:bg-[#10254f] text-white">
              <h2 className="text-sm sm:text-base font-bold tracking-tight">
                {lang === 'hi' ? 'महत्वपूर्ण तिथियाँ (Important Dates)' : 'Important Dates'}
              </h2>
            </div>
            <dl className="p-5 sm:p-6 space-y-3 text-sm">
              <div className="flex justify-between gap-4 pb-2.5 border-b border-slate-100 dark:border-[#16233a]">
                <dt className="text-slate-600 dark:text-slate-400">
                  {lang === 'hi' ? 'नोटिफिकेशन जारी:' : 'Notification Released:'}
                </dt>
                <dd className="font-semibold text-slate-900 dark:text-slate-100 tabular-nums text-right">
                  {job.dates.notificationDate}
                </dd>
              </div>
              <div className="flex justify-between gap-4 pb-2.5 border-b border-slate-100 dark:border-[#16233a]">
                <dt className="text-slate-600 dark:text-slate-400">
                  {lang === 'hi' ? 'आवेदन प्रारंभ तिथि:' : 'Application Start Date:'}
                </dt>
                <dd className="font-bold text-emerald-700 dark:text-emerald-400 tabular-nums text-right">
                  {job.dates.startDate}
                </dd>
              </div>
              <div className="flex justify-between gap-4 pb-2.5 border-b border-slate-100 dark:border-[#16233a]">
                <dt className="font-semibold text-slate-800 dark:text-slate-200">
                  {lang === 'hi' ? 'आवेदन की अंतिम तिथि:' : 'Last Date to Apply:'}
                </dt>
                <dd className="font-bold text-rose-700 dark:text-amber-300 tabular-nums text-right">
                  {job.dates.lastDate}
                </dd>
              </div>
              <div className="flex justify-between gap-4 pb-2.5 border-b border-slate-100 dark:border-[#16233a]">
                <dt className="text-slate-600 dark:text-slate-400">
                  {lang === 'hi' ? 'शुल्क जमा अंतिम तिथि:' : 'Fee Payment Last Date:'}
                </dt>
                <dd className="font-medium text-slate-800 dark:text-slate-200 tabular-nums text-right">
                  {job.dates.feeLastDate}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-600 dark:text-slate-400">
                  {lang === 'hi' ? 'परीक्षा / इंटरव्यू तिथि:' : 'Exam / Interview Date:'}
                </dt>
                <dd className="font-medium text-slate-800 dark:text-slate-200 text-right">
                  {job.dates.examOrInterviewDate}
                </dd>
              </div>
            </dl>
          </section>

          {/* Application Fee */}
          <section>
            <div className="px-5 py-3 bg-[#163570] dark:bg-[#10254f] text-white">
              <h2 className="text-sm sm:text-base font-bold tracking-tight">
                {lang === 'hi' ? 'आवेदन शुल्क (Application Fee)' : 'Application Fee'}
              </h2>
            </div>
            <dl className="p-5 sm:p-6 space-y-3 text-sm">
              <div className="flex justify-between gap-4 pb-2.5 border-b border-slate-100 dark:border-[#16233a]">
                <dt className="text-slate-600 dark:text-slate-400">General / UR / OBC:</dt>
                <dd className="font-bold text-slate-900 dark:text-slate-100 tabular-nums text-right">
                  {job.fees.generalObc}
                </dd>
              </div>
              <div className="flex justify-between gap-4 pb-2.5 border-b border-slate-100 dark:border-[#16233a]">
                <dt className="text-slate-600 dark:text-slate-400">SC / ST / PwD:</dt>
                <dd className="font-bold text-emerald-700 dark:text-emerald-400 tabular-nums text-right">
                  {job.fees.scStPwd}
                </dd>
              </div>
              <div className="flex justify-between gap-4 pb-2.5 border-b border-slate-100 dark:border-[#16233a]">
                <dt className="text-slate-600 dark:text-slate-400">
                  {lang === 'hi' ? 'महिला उम्मीदवार (Female):' : 'All Female Candidates:'}
                </dt>
                <dd className="font-bold text-emerald-700 dark:text-emerald-400 tabular-nums text-right">
                  {job.fees.female}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-600 dark:text-slate-400">
                  {lang === 'hi' ? 'भुगतान माध्यम:' : 'Payment Mode:'}
                </dt>
                <dd className="font-medium text-slate-800 dark:text-slate-200 text-right">
                  {job.fees.paymentMode}
                </dd>
              </div>
            </dl>
          </section>
        </div>

        {/* SECTION 2: IMPORTANT OFFICIAL LINKS — Placed Directly Below Application Fee */}
        <section className="border-b border-slate-200 dark:border-[#1c2b47] bg-emerald-50/40 dark:bg-[#081524]">
          <div className="px-5 py-3 bg-[#0f4c3a] dark:bg-[#0b3a2c] text-white flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm sm:text-base font-bold tracking-tight">
              {lang === 'hi'
                ? 'महत्वपूर्ण आधिकारिक लिंक (Important Official Links)'
                : 'Important Official Links — Apply & Notification PDF'}
            </h2>
            <span className="text-[11px] font-medium text-emerald-200">
              {lang === 'hi' ? 'सीधा लॉगिन / असली PDF लिंक' : 'Direct Verified Govt Portals'}
            </span>
          </div>

          <div className="divide-y divide-slate-200 dark:divide-[#1c2b47]">
            {/* Row 1: Apply Online (Emerald Green Primary CTA) */}
            <div className="px-5 py-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-[#0c1526] hover:bg-emerald-50/40 dark:hover:bg-[#101e33] transition-colors">
              <div className="min-w-0">
                <div className="font-bold text-slate-900 dark:text-white text-sm">
                  {lang === 'hi'
                    ? 'ऑनलाइन आवेदन फॉर्म (Apply Online — Login / Registration)'
                    : 'Apply Online (Direct Candidate Login / Registration)'}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {lang === 'hi'
                    ? `अंतिम तिथि: ${job.dates.lastDate} · माध्यम: ${job.applyMode}`
                    : `Last Date: ${job.dates.lastDate} · Mode: ${job.applyMode}`}
                </div>
              </div>
              <a
                href={sanitizeExternalUrl(job.applyOnlineUrl)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-bold whitespace-nowrap shrink-0 transition-colors"
              >
                <span>{lang === 'hi' ? 'Click Here — Apply Online' : 'Click Here — Apply Online'}</span>
                <ExternalLink className="w-4 h-4" />
              </a>
            </div>

            {/* Row 1.5: Jan Seva assisted form filling (Amber CTA) */}
            <div className="px-5 py-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-amber-50/50 dark:bg-amber-950/10 hover:bg-amber-50 dark:hover:bg-[#101e33] transition-colors">
              <div className="min-w-0">
                <div className="font-bold text-slate-900 dark:text-white text-sm">
                  {lang === 'hi'
                    ? 'फॉर्म ऑनलाइन भरवाएं (जन सेवा सहायता)'
                    : 'Get the Form Filled Online (Jan Seva Assistance)'}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {lang === 'hi'
                    ? 'सत्यापित जन सेवा ऑपरेटर से यह आवेदन फॉर्म सही तरीके से भरवाएं'
                    : 'Our verified Jan Seva operators fill this application form for you'}
                </div>
              </div>
              <FormFillButton
                lang={lang}
                name={job.titleEn}
                slug={job.slug}
                className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-sm font-bold whitespace-nowrap shrink-0 transition-colors"
              />
            </div>

            {/* Row 2: Official Notification PDF (Royal Blue CTA) */}
            <div className="px-5 py-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/60 dark:bg-[#091222] hover:bg-blue-50/40 dark:hover:bg-[#101e33] transition-colors">
              <div className="min-w-0">
                <div className="font-bold text-slate-900 dark:text-white text-sm">
                  {lang === 'hi'
                    ? 'आधिकारिक नोटिफिकेशन PDF डाउनलोड करें (Official Notification)'
                    : 'Download Official Notification PDF (Live Verified)'}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {lang === 'hi'
                    ? 'असली सरकारी PDF नोटिस, विस्तृत योग्यता और नियम देखें'
                    : 'View live official .gov.in PDF notices, rules & eligibility'}
                </div>
              </div>
              {(() => {
                const pdf = /\.pdf(\?|#|$)/i.test(job.officialPdfUrl || '') ? job.officialPdfUrl : '';
                const label = pdf
                  ? (lang === 'hi' ? 'सीधा Official PDF खोलें' : 'Open Official PDF')
                  : (job.officialPdfUrl
                    ? (lang === 'hi' ? 'आधिकारिक सूचना पेज खोलें' : 'Open Official Notice')
                    : (lang === 'hi' ? 'आधिकारिक वेबसाइट खोलें' : 'Open Official Website'));
                const cls = "inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-600 text-white text-sm font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors";
                return pdf ? (
                  <a href={pdf} target="_blank" rel="noopener noreferrer" className={cls}>
                    <FileText className="w-4 h-4" />
                    <span>{label}</span>
                  </a>
                ) : (
                  <button type="button" onClick={() => onOpenOfficialPdf(job)} className={cls}>
                    <FileText className="w-4 h-4" />
                    <span>{label}</span>
                  </button>
                );
              })()}
            </div>

            {/* Row 3: Official Syllabus & Exam Pattern (Deep Navy CTA) */}
            <div className="px-5 py-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-[#0c1526] hover:bg-blue-50/40 dark:hover:bg-[#101e33] transition-colors">
              <div className="min-w-0">
                <div className="font-bold text-slate-900 dark:text-white text-sm">
                  {lang === 'hi'
                    ? 'आधिकारिक सिलेबस व परीक्षा पैटर्न (Syllabus & Exam Pattern PDF)'
                    : 'Official Syllabus & Exam Pattern (Live Govt PDF Fetch)'}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {lang === 'hi'
                    ? 'परीक्षा में क्या-क्या आएगा, विषयवार टॉपिक्स व आधिकारिक वेबसाइट का असली सिलेबस PDF'
                    : 'Subject-wise topics, exam/selection pattern & live official website Syllabus PDF'}
                </div>
              </div>
              <button
                type="button"
                onClick={() => onOpenSyllabus(job)}
                className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-lg bg-[#163570] hover:bg-[#0f295c] text-white text-sm font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                <BookOpenCheck className="w-4 h-4 text-emerald-300" />
                <span>{lang === 'hi' ? 'Click Here — Syllabus PDF' : 'Click Here — View Syllabus'}</span>
              </button>
            </div>

            {/* Row 4: Official Website (Clean Navy/Slate Outline CTA) */}
            <div className="px-5 py-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-[#0c1526] hover:bg-slate-50 dark:hover:bg-[#101e33] transition-colors">
              <div className="min-w-0">
                <div className="font-bold text-slate-900 dark:text-white text-sm">
                  {lang === 'hi' ? 'विभाग की आधिकारिक वेबसाइट (Official Website)' : 'Official Department Website'}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 truncate max-w-xs sm:max-w-md mt-0.5">
                  {job.officialWebsiteUrl}
                </div>
              </div>
              <a
                href={sanitizeExternalUrl(job.officialWebsiteUrl)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-lg border border-slate-300 dark:border-[#2c3f63] text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-[#15243e] text-sm font-semibold whitespace-nowrap shrink-0 transition-colors"
              >
                <Globe className="w-4 h-4 text-blue-700 dark:text-blue-400" />
                <span>{lang === 'hi' ? 'Official Website खोलें' : 'Open Official Website'}</span>
              </a>
            </div>
          </div>
        </section>

        {/* SECTION 3: Vacancy Details, Qualification & Age Limit Table */}
        <section className="border-b border-slate-200 dark:border-[#1c2b47]">
          <div className="px-5 py-3 bg-[#163570] dark:bg-[#10254f] text-white flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm sm:text-base font-bold tracking-tight">
              {lang === 'hi'
                ? `रिक्ति विवरण, योग्यता व आयु सीमा — कुल ${job.totalVacancies}`
                : `Vacancy Details, Qualification & Age Limit — Total ${job.totalVacancies}`}
            </h2>
            <span className="text-xs text-blue-200 tabular-nums">
              {lang === 'hi' ? 'आयु सीमा:' : 'Age Limit:'} {job.ageLimit.minAge} – {job.ageLimit.maxAge} ({job.ageLimit.asOnDate})
            </span>
          </div>

          <div className="p-5 sm:p-6">
            {/* Mobile Stacked Breakdown (Zero Side-Scroll) */}
            <div className="md:hidden divide-y divide-slate-200 dark:divide-[#16233a]">
              {job.vacancyBreakdown.map((row, idx) => (
                <div key={idx} className="py-3.5 first:pt-0 last:pb-0 space-y-1.5 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-bold text-sm text-slate-900 dark:text-slate-100 break-words">
                      {row.postName}
                    </span>
                    <span className="font-mono-tabular font-bold text-blue-700 dark:text-blue-300 shrink-0">
                      {row.totalPosts}
                    </span>
                  </div>
                  <p className="text-slate-600 dark:text-slate-300 break-words">
                    <strong className="text-slate-800 dark:text-slate-200">
                      {lang === 'hi' ? 'योग्यता:' : 'Qualification:'}
                    </strong>{' '}
                    {row.qualification}
                  </p>
                  <p className="font-mono-tabular font-semibold text-emerald-700 dark:text-emerald-400">
                    <strong className="font-sans text-slate-800 dark:text-slate-200">
                      {lang === 'hi' ? 'वेतन:' : 'Salary:'}
                    </strong>{' '}
                    {row.salary}
                  </p>
                </div>
              ))}
            </div>

            {/* Desktop Clean Zebra-Striped Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-100 dark:bg-[#101c33] border-b border-slate-200 dark:border-[#1f304d] text-xs text-slate-700 dark:text-slate-300">
                    <th className="py-2.5 px-3 font-bold">{lang === 'hi' ? 'पद का नाम' : 'Post Name'}</th>
                    <th className="py-2.5 px-3 font-bold whitespace-nowrap">{lang === 'hi' ? 'कुल पद' : 'Posts'}</th>
                    <th className="py-2.5 px-3 font-bold">{lang === 'hi' ? 'शैक्षणिक योग्यता' : 'Qualification'}</th>
                    <th className="py-2.5 px-3 font-bold whitespace-nowrap">{lang === 'hi' ? 'मासिक मानदेय / वेतन' : 'Monthly Salary'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-[#16233a]">
                  {job.vacancyBreakdown.map((row, idx) => (
                    <tr
                      key={idx}
                      className="even:bg-slate-50/70 dark:even:bg-[#091222] hover:bg-blue-50/40 dark:hover:bg-[#101e33] transition-colors"
                    >
                      <td className="py-3 px-3 font-semibold text-slate-900 dark:text-slate-100">
                        {row.postName}
                      </td>
                      <td className="py-3 px-3 font-mono-tabular font-bold text-blue-700 dark:text-blue-300 whitespace-nowrap">
                        {row.totalPosts}
                      </td>
                      <td className="py-3 px-3 text-slate-700 dark:text-slate-300">
                        {row.qualification}
                      </td>
                      <td className="py-3 px-3 font-mono-tabular font-semibold text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                        {row.salary}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-100 dark:border-[#16233a] flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400">
              <span>
                <strong className="text-slate-800 dark:text-slate-200">
                  {lang === 'hi' ? 'चयन प्रक्रिया:' : 'Selection Process:'}
                </strong>{' '}
                {job.selectionProcess}
              </span>
              <span>
                <strong className="text-slate-800 dark:text-slate-200">
                  {lang === 'hi' ? 'आयु छूट:' : 'Age Relaxation:'}
                </strong>{' '}
                {job.ageLimit.relaxation}
              </span>
            </div>
          </div>
        </section>

        {/* SECTION 4: In-Hand Salary & Allowances Breakdown */}
        <section className="p-5 sm:p-6 border-b border-slate-200 dark:border-[#1c2b47] bg-slate-50/60 dark:bg-[#091222]">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <h2 className="text-sm sm:text-base font-bold text-[#0f295c] dark:text-blue-300 flex items-center gap-2">
              <Wallet className="w-4 h-4 shrink-0" />
              <span>
                {lang === 'hi'
                  ? 'इन-हैंड सैलरी और मानदेय विवरण (In-Hand Salary Breakdown)'
                  : 'In-Hand Monthly Salary & Allowances Breakdown'}
              </span>
            </h2>
            <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
              {lang === 'hi' ? 'अनुमानित इन-हैंड:' : 'Est. In-Hand:'} {salaryBreakdown.estimatedInHand}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-xl bg-white dark:bg-[#0d1626] border border-slate-200 dark:border-[#1c2b47]">
              <span className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                {lang === 'hi' ? 'मूल / एकमुश्त मानदेय' : 'Basic / Consolidated Pay'}
              </span>
              <span className="block text-sm font-bold text-slate-900 dark:text-white font-mono-tabular break-words">
                {salaryBreakdown.basicMonthly}
              </span>
            </div>

            <div className="p-3.5 rounded-xl bg-white dark:bg-[#0d1626] border border-slate-200 dark:border-[#1c2b47]">
              <span className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                {lang === 'hi' ? 'भत्ते / इंसेंटिव (PBI/HRA)' : 'Allowances / PBI / HRA'}
              </span>
              <span className="block text-xs sm:text-sm font-semibold text-blue-700 dark:text-blue-300 break-words">
                {salaryBreakdown.allowancesOrIncentive}
              </span>
            </div>

            <div className="p-3.5 rounded-xl bg-white dark:bg-[#0d1626] border border-slate-200 dark:border-[#1c2b47]">
              <span className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                {lang === 'hi' ? 'अनुमानित कटौती (EPF/ESIC)' : 'Est. Deductions (EPF/ESIC)'}
              </span>
              <span className="block text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-300 break-words">
                {salaryBreakdown.deductionsEstimate}
              </span>
            </div>

            <div className="p-3.5 rounded-xl bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60">
              <span className="block text-[11px] text-emerald-800 dark:text-emerald-300 mb-1">
                {lang === 'hi' ? 'अनुमानित मासिक इन-हैंड' : 'Estimated Net In-Hand'}
              </span>
              <span className="block text-sm font-bold text-emerald-700 dark:text-emerald-300 font-mono-tabular break-words">
                {salaryBreakdown.estimatedInHand}
              </span>
            </div>
          </div>
        </section>

        {/* SECTION 5: Step-by-Step How to Apply + Interactive Document Checklist */}
        <div className="grid md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-slate-200 dark:divide-[#1c2b47] border-b border-slate-200 dark:border-[#1c2b47]">
          {/* How to Apply Guide */}
          <section className="p-5 sm:p-6">
            <h2 className="text-sm sm:text-base font-bold text-[#0f295c] dark:text-blue-300 flex items-center gap-2 mb-4">
              <ListChecks className="w-4 h-4 shrink-0" />
              <span>
                {lang === 'hi' ? 'आवेदन कैसे करें (Step-by-Step Guide)' : 'How to Apply (Step-by-Step)'}
              </span>
            </h2>
            <ol className="space-y-3 text-sm text-slate-700 dark:text-slate-300">
              {applySteps.map((step, idx) => (
                <li key={idx} className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-blue-700/10 dark:bg-blue-500/20 text-blue-800 dark:text-blue-300 text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                    {idx + 1}
                  </span>
                  <span className="leading-relaxed break-words">{step}</span>
                </li>
              ))}
            </ol>
          </section>

          {/* Interactive Document Checklist */}
          <section className="p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2 mb-4">
              <h2 className="text-sm sm:text-base font-bold text-[#0f295c] dark:text-blue-300 flex items-center gap-2">
                <ClipboardCheck className="w-4 h-4 shrink-0" />
                <span>
                  {lang === 'hi' ? 'आवश्यक दस्तावेज़ चेकलिस्ट' : 'Required Document Checklist'}
                </span>
              </h2>
              <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                {completedDocsCount}/{documents.length} {lang === 'hi' ? 'तैयार' : 'Ready'}
              </span>
            </div>
            <div className="space-y-2">
              {documents.map((doc, idx) => {
                const isChecked = !!checkedDocs[idx];
                return (
                  <label
                    key={idx}
                    className={`flex items-start gap-2.5 p-2.5 rounded-lg border text-xs sm:text-sm cursor-pointer transition-colors ${
                      isChecked
                        ? 'bg-emerald-50/70 dark:bg-emerald-950/25 border-emerald-200 dark:border-emerald-800/50 text-slate-500 dark:text-slate-400 line-through'
                        : 'bg-slate-50/60 dark:bg-[#091120] border-slate-200 dark:border-[#1c2b47] text-slate-800 dark:text-slate-200 hover:border-blue-400'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => toggleDoc(idx)}
                      className="mt-0.5 rounded border-slate-300 text-emerald-600 focus:ring-blue-600 shrink-0"
                    />
                    <span className="break-words">{doc}</span>
                  </label>
                );
              })}
            </div>
          </section>
        </div>

        {/* SECTION 6: Important Instructions, SEO FAQs & Verification Footnote */}
        <section className="p-5 sm:p-6 space-y-6 border-b border-slate-200 dark:border-[#1c2b47]">
          <div>
            <h3 className="text-sm font-bold text-[#0f295c] dark:text-blue-300 mb-2.5">
              {lang === 'hi' ? 'आवेदन से पहले मुख्य निर्देश' : 'Important Instructions Before Applying'}
            </h3>
            <ul className="list-disc pl-5 space-y-1.5 text-sm text-slate-600 dark:text-slate-300">
              {job.importantInstructions.map((note, idx) => (
                <li key={idx} className="break-words">{note}</li>
              ))}
            </ul>
          </div>

          {/* SEO FAQ Block */}
          <div className="pt-5 border-t border-slate-100 dark:border-[#16233a]">
            <h3 className="text-sm font-bold text-[#0f295c] dark:text-blue-300 mb-3">
              {lang === 'hi' ? 'अक्सर पूछे जाने वाले प्रश्न (FAQs)' : 'Frequently Asked Questions'}
            </h3>
            <div className="space-y-3 text-sm">
              <div>
                <p className="font-semibold text-slate-800 dark:text-slate-200">
                  {lang === 'hi'
                    ? `प्रश्न: ${job.departmentShort} संविदा भर्ती की आवेदन प्रारंभ और अंतिम तिथि क्या है?`
                    : `Q: What are the start date and last date for ${job.departmentShort} Samvida recruitment?`}
                </p>
                <p className="text-slate-600 dark:text-slate-400 mt-0.5">
                  {lang === 'hi'
                    ? `आवेदन ${job.dates.startDate} से प्रारंभ हैं और अंतिम तिथि ${job.dates.lastDate} है।`
                    : `Applications start on ${job.dates.startDate} and close on ${job.dates.lastDate}.`}
                </p>
              </div>
              <div>
                <p className="font-semibold text-slate-800 dark:text-slate-200">
                  {lang === 'hi'
                    ? `प्रश्न: कुल कितने पद हैं और आवेदन शुल्क कितना है?`
                    : `Q: How many total vacancies are announced and what is the application fee?`}
                </p>
                <p className="text-slate-600 dark:text-slate-400 mt-0.5">
                  {lang === 'hi'
                    ? `कुल ${job.totalVacancies} हैं। आवेदन शुल्क: ${job.fees.summary} (सामान्य/ओबीसी: ${job.fees.generalObc}, एससी/एसटी: ${job.fees.scStPwd})।`
                    : `Total ${job.totalVacancies}. Application fee: ${job.fees.summary} (Gen/OBC: ${job.fees.generalObc}, SC/ST/PwD: ${job.fees.scStPwd}).`}
                </p>
              </div>
            </div>
          </div>

          {/* Grounding Sources */}
          {job.groundingSources && job.groundingSources.length > 0 && (
            <div className="pt-4 border-t border-slate-100 dark:border-[#16233a]">
              <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
                {lang === 'hi' ? 'लाइव सर्च संदर्भ लिंक:' : 'Verified Web Reference Links:'}
              </h3>
              <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs">
                {job.groundingSources.map((src, idx) => (
                  <a
                    key={`${src.uri}-${idx}`}
                    href={sanitizeExternalUrl(src.uri)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-blue-700 dark:text-blue-400 hover:underline max-w-xs truncate"
                  >
                    <span className="truncate">{src.title}</span>
                    <ExternalLink className="w-3 h-3 shrink-0" />
                  </a>
                ))}
              </div>
            </div>
          )}

          {/* Official Verification Footnote */}
          <div className="pt-4 border-t border-slate-100 dark:border-[#16233a] flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span>
              {lang === 'hi'
                ? `अंतिम जाँच: ${job.lastChecked}`
                : `Last Verified: ${job.lastChecked}`}
            </span>
            <span>
              {lang === 'hi'
                ? 'आधिकारिक नोटिस ही अंतिम स्रोत है।'
                : 'Official notice is the final authoritative source.'}
            </span>
          </div>
        </section>

        {/* SECTION 7: Interactive Age & Eligibility Calculator — Placed at Very Bottom */}
        <AgeEligibilityCalculator job={job} lang={lang} />
      </div>

      {/* Related Samvida Jobs (Internal SEO Linking) */}
      {relatedJobs.length > 0 && (
        <section className="mt-7">
          <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white mb-3.5">
            {lang === 'hi'
              ? 'इससे मिलती-जुलती अन्य संविदा भर्तियाँ (Related Samvida Jobs)'
              : 'Related Samvida & Contractual Vacancies'}
          </h2>
          <div className="grid sm:grid-cols-2 gap-3.5">
            {relatedJobs.map((rel) => {
              const relPath = buildJobPath(rel.slug);
              return (
                <a
                  key={rel.id}
                  href={relPath}
                  onClick={(e) => {
                    if (e.metaKey || e.ctrlKey) return;
                    e.preventDefault();
                    onSelectJob(rel);
                  }}
                  className="block p-4 rounded-xl bg-white dark:bg-[#0d1626] border border-slate-200 dark:border-[#1c2b47] hover:border-blue-600/60 transition-colors"
                >
                  <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">
                    <span className="font-semibold text-[#0f295c] dark:text-blue-400">{rel.departmentShort}</span>
                    {' · '}
                    <span>{rel.state}</span>
                    {' · '}
                    <span>{rel.totalVacancies}</span>
                  </div>
                  <div className="text-sm font-bold text-slate-900 dark:text-slate-100 leading-snug mb-2 line-clamp-2 break-words">
                    {lang === 'hi' ? rel.titleHi || rel.titleEn : rel.titleEn}
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-amber-700 dark:text-amber-300 font-semibold tabular-nums">
                      {lang === 'hi' ? 'अंतिम तिथि:' : 'Last Date:'} {rel.dates.lastDate}
                    </span>
                    <span className="inline-flex items-center gap-1 text-cyan-700 dark:text-cyan-400 font-semibold">
                      <span>{lang === 'hi' ? 'देखें' : 'Open'}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </a>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
