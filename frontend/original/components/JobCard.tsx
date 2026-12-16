import React, { useState } from 'react';
import {
  ExternalLink,
  FileText,
  Share2,
  Check,
  ArrowRight,
  Bookmark,
  BookOpenCheck,
} from 'lucide-react';
import type { LanguageMode, SamvidaJob } from '../types/job';
import {
  buildShareMessage,
  getDeadlineStatus,
  getJobDistricts,
  getJobQualifications,
  QUALIFICATION_LABELS_HI,
  sanitizeExternalUrl,
} from '../utils/jobHelpers';
import { buildJobPath } from '../utils/seoManager';
import { FormFillButton } from './FormFillButton';

interface JobCardProps {
  job: SamvidaJob;
  lang: LanguageMode;
  isSaved: boolean;
  onToggleSave: (jobId: string) => void;
  onSelect: (job: SamvidaJob) => void;
  onOpenOfficialPdf: (job: SamvidaJob) => void;
  onOpenSyllabus: (job: SamvidaJob) => void;
}

export function JobCard({
  job,
  lang,
  isSaved,
  onToggleSave,
  onSelect,
  onOpenOfficialPdf,
  onOpenSyllabus,
}: JobCardProps) {
  const [copied, setCopied] = useState(false);
  const deadline = getDeadlineStatus(job.dates.isoDeadline);
  const jobPath = buildJobPath(job.slug);
  const quals = getJobQualifications(job);
  const districts = getJobDistricts(job);

  const title = lang === 'hi' ? job.titleHi || job.titleEn : job.titleEn;
  const summary = lang === 'hi' ? job.shortSummaryHi || job.shortSummaryEn : job.shortSummaryEn;

  const handleShare = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const message = `${buildShareMessage(job, lang)}\n🔗 ${window.location.origin}${jobPath}`;
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  const handleOpenDetails = (e: React.MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    onSelect(job);
  };

  const statusTextColor =
    deadline.tone === 'urgent'
      ? 'text-amber-600 dark:text-amber-400 font-semibold'
      : deadline.tone === 'closed'
        ? 'text-rose-600 dark:text-rose-400 font-semibold'
        : 'text-emerald-700 dark:text-emerald-400 font-medium';

  return (
    <article className="w-full min-w-0 bg-white dark:bg-[#0d1626] border border-slate-200 dark:border-[#1c2a44] rounded-xl p-4 sm:p-6 transition-colors hover:border-cyan-500/60 dark:hover:border-cyan-500/50">
      {/* Unboxed Metadata Kicker + Bookmark Toggle */}
      <div className="flex items-start justify-between gap-2 text-xs mb-2">
        <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-slate-500 dark:text-slate-400 min-w-0">
          <span className="font-semibold text-cyan-700 dark:text-cyan-400">
            {lang === 'hi' ? 'संविदा भर्ती' : 'Samvida Jobs'}
          </span>
          <span aria-hidden="true">·</span>
          <span>{job.departmentShort}</span>
          <span aria-hidden="true">·</span>
          <span>{job.state}</span>
          {districts.length > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span className="truncate max-w-[140px] sm:max-w-none">
                {districts.slice(0, 2).join(', ')}
              </span>
            </>
          )}
          {job.sourceMethod === 'ai-ocr-extracted' && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-violet-600 dark:text-violet-400 font-medium">
                {lang === 'hi' ? 'PDF एक्सट्रैक्टेड' : 'PDF Extracted'}
              </span>
            </>
          )}
          {job.sourceMethod === 'live-web-sync' && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                {lang === 'hi' ? 'लाइव अपडेट' : 'Live Synced'}
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className={`tabular-nums ${statusTextColor}`}>
            {lang === 'hi' ? deadline.labelHi : deadline.labelEn}
          </span>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleSave(job.id);
            }}
            aria-label={isSaved ? 'Remove from saved jobs' : 'Save job'}
            title={isSaved ? (lang === 'hi' ? 'सेव से हटाएं' : 'Saved') : (lang === 'hi' ? 'नौकरी सेव करें' : 'Save Job')}
            className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
              isSaved
                ? 'bg-amber-500/15 border-amber-500/40 text-amber-600 dark:text-amber-400'
                : 'border-slate-200 dark:border-[#243656] text-slate-500 dark:text-slate-400 hover:text-cyan-600 dark:hover:text-cyan-400'
            }`}
          >
            <Bookmark className={`w-3.5 h-3.5 ${isSaved ? 'fill-current' : ''}`} />
          </button>
        </div>
      </div>

      {/* Crawlable SEO Anchor Title — Opens Sarkari Result Detail Page at /samvida-jobs/:slug */}
      <h3 className="text-base sm:text-xl font-bold leading-snug mb-2 break-words">
        <a
          href={jobPath}
          onClick={handleOpenDetails}
          className="text-left text-slate-900 dark:text-cyan-300 hover:text-cyan-700 dark:hover:text-cyan-200 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400 rounded"
        >
          {title}
        </a>
      </h3>

      {/* Concise Summary */}
      <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed mb-3.5 line-clamp-2 break-words">
        {summary}
      </p>

      {/* First-Page Extracted Data Strip (Start Date, Last Date, Vacancies, Fee) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-3 gap-y-2.5 py-3 border-y border-slate-100 dark:border-[#18253d] mb-3.5">
        <div className="min-w-0">
          <span className="block text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 mb-0.5">
            {lang === 'hi' ? 'आवेदन प्रारंभ' : 'Start Date'}
          </span>
          <span className="block text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100 tabular-nums break-words">
            {job.dates.startDate}
          </span>
        </div>

        <div className="min-w-0">
          <span className="block text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 mb-0.5">
            {lang === 'hi' ? 'अंतिम तिथि' : 'Last Date'}
          </span>
          <span className="block text-xs sm:text-sm font-semibold text-amber-700 dark:text-amber-300 tabular-nums break-words">
            {job.dates.lastDate}
          </span>
        </div>

        <div className="min-w-0">
          <span className="block text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 mb-0.5">
            {lang === 'hi' ? 'कुल पद' : 'Total Vacancies'}
          </span>
          <span className="block text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100 tabular-nums break-words">
            {job.totalVacancies}
          </span>
        </div>

        <div className="min-w-0">
          <span className="block text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 mb-0.5">
            {lang === 'hi' ? 'आवेदन शुल्क' : 'Application Fee'}
          </span>
          <span className="block text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100 tabular-nums break-words">
            {job.fees.summary}
          </span>
        </div>
      </div>

      {/* Qualification & Source Line */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 text-xs text-slate-500 dark:text-slate-400 mb-4 min-w-0">
        <span className="break-words line-clamp-2 sm:line-clamp-1">
          <strong className="font-medium text-slate-700 dark:text-slate-300">
            {lang === 'hi' ? 'योग्यता:' : 'Eligibility:'}
          </strong>{' '}
          {job.qualificationSummary}
        </span>
        <span className="text-[11px] sm:text-xs sm:whitespace-nowrap shrink-0 text-cyan-700 dark:text-cyan-400 font-medium">
          {quals.slice(0, 2).map((q) => (lang === 'hi' ? QUALIFICATION_LABELS_HI[q] : q)).join(' · ')}
        </span>
      </div>

      {/* Action Buttons: Clean 2x2 Grid on Mobile, Inline Row on Desktop */}
      <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 sm:gap-2.5">
        <a
          href={jobPath}
          onClick={handleOpenDetails}
          className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 sm:px-4 sm:py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap"
        >
          <span>{lang === 'hi' ? 'पूरी जानकारी' : 'View Details'}</span>
          <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
        </a>

        <a
          href={sanitizeExternalUrl(job.applyOnlineUrl)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 sm:px-4 sm:py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap"
        >
          <span>{lang === 'hi' ? 'Apply फॉर्म' : 'Apply Online'}</span>
          <ExternalLink className="w-3.5 h-3.5 shrink-0" />
        </a>

        <FormFillButton
          lang={lang}
          name={job.titleEn}
          slug={job.slug}
          className="col-span-2 sm:col-span-1 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 sm:px-4 sm:py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs sm:text-sm font-bold transition-colors whitespace-nowrap"
        />

        {(() => {
          const pdf = /\.pdf(\?|#|$)/i.test(job.officialPdfUrl || '') ? job.officialPdfUrl : '';
          const label = pdf ? 'Official PDF' : (job.officialPdfUrl ? 'Official Notice' : 'Official Website');
          const cls = "inline-flex items-center justify-center gap-1.5 px-3 py-2.5 sm:px-3.5 sm:py-2 rounded-lg border border-slate-300 dark:border-[#2a3b5a] text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#14223a] text-xs sm:text-sm font-medium transition-colors whitespace-nowrap cursor-pointer";
          return pdf ? (
            <a
              href={job.officialPdfUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className={cls}
            >
              <FileText className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 text-blue-600 dark:text-blue-400" />
              <span>{label}</span>
            </a>
          ) : (
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); onOpenOfficialPdf(job); }}
              className={cls}
            >
              <FileText className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 text-blue-600 dark:text-blue-400" />
              <span>{label}</span>
            </button>
          );
        })()}

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onOpenSyllabus(job);
          }}
          className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 sm:px-3.5 sm:py-2 rounded-lg bg-[#163570] hover:bg-[#0f295c] text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
        >
          <BookOpenCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 text-emerald-300" />
          <span>{lang === 'hi' ? 'सिलेबस (Syllabus)' : 'Syllabus'}</span>
        </button>

        <button
          type="button"
          onClick={handleShare}
          className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 sm:px-3.5 sm:py-2 rounded-lg border border-slate-300 dark:border-[#2a3b5a] text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#14223a] text-xs sm:text-sm font-medium transition-colors whitespace-nowrap cursor-pointer"
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-500 shrink-0" />
              <span className="text-emerald-600 dark:text-emerald-400">
                {lang === 'hi' ? 'कॉपी हुआ' : 'Copied'}
              </span>
            </>
          ) : (
            <>
              <Share2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              <span>{lang === 'hi' ? 'शेयर' : 'Share'}</span>
            </>
          )}
        </button>

      </div>
    </article>
  );
}

