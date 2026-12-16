import React, { useMemo, useState } from 'react';
import {
  X,
  FileText,
  Printer,
  ExternalLink,
  ShieldCheck,
  Calendar,
  IndianRupee,
  Users,
  CheckCircle2,
} from 'lucide-react';
import type { LanguageMode, SamvidaJob } from '../types/job';
import {
  getJobDocuments,
  getJobSalaryBreakdown,
  sanitizeExternalUrl,
} from '../utils/jobHelpers';

interface OfficialNoticeModalProps {
  job: SamvidaJob | null;
  lang: LanguageMode;
  onClose: () => void;
}

function escapeHtml(val: string): string {
  return String(val || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function extractHostname(url: string): string {
  try {
    return new URL(sanitizeExternalUrl(url)).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

export function OfficialNoticeModal({ job, lang, onClose }: OfficialNoticeModalProps) {
  const [printing, setPrinting] = useState(false);

  const docs = useMemo(() => (job ? getJobDocuments(job) : []), [job]);
  const salary = useMemo(() => (job ? getJobSalaryBreakdown(job) : null), [job]);

  if (!job) return null;

  const title = lang === 'hi' ? job.titleHi || job.titleEn : job.titleEn;
  const summary = lang === 'hi' ? job.shortSummaryHi || job.shortSummaryEn : job.shortSummaryEn;
  const isDirectPdfFile = /\.pdf(\?|#|$)/i.test(job.officialPdfUrl || '');
  const officialDomain = extractHostname(job.officialWebsiteUrl || job.officialPdfUrl);
  // Exact official document: direct PDF or official notice page. No Google search.
  const officialDocUrl = sanitizeExternalUrl(job.officialPdfUrl || job.officialWebsiteUrl || job.applyOnlineUrl);
  const officialDocLabel = isDirectPdfFile
    ? (lang === 'hi' ? 'सीधा Official PDF खोलें' : 'Open Official PDF')
    : (job.officialPdfUrl
      ? (lang === 'hi' ? 'आधिकारिक सूचना पेज खोलें' : 'Open Official Notice Page')
      : (lang === 'hi' ? `आधिकारिक पोर्टल (${officialDomain || 'Website'})` : `Official Portal (${officialDomain || 'Website'})`));

  const handlePrintOfficialSheet = () => {
    setPrinting(true);
    try {
      const html = `<!DOCTYPE html>
<html lang="${lang}">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(job.titleEn)} - Official Notification Summary | fillupo.in</title>
<style>
  * { box-sizing: border-box; }
  body { font-family: Arial, Helvetica, sans-serif; color: #0f172a; margin: 24px; line-height: 1.5; font-size: 12.5px; }
  .header { border-bottom: 2px solid #0e7490; padding-bottom: 12px; margin-bottom: 16px; }
  .dept { font-size: 11px; font-weight: bold; color: #0e7490; text-transform: uppercase; letter-spacing: 0.4px; }
  h1 { font-size: 18px; margin: 4px 0 6px; color: #0f172a; }
  .sub { font-size: 12px; color: #334155; margin: 0; }
  .grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin: 14px 0; }
  .box { border: 1px solid #cbd5e1; border-radius: 6px; padding: 8px 10px; background: #f8fafc; }
  .box .lbl { font-size: 10px; color: #64748b; text-transform: uppercase; }
  .box .val { font-size: 13px; font-weight: bold; margin-top: 2px; }
  h2 { font-size: 13.5px; color: #0e7490; border-bottom: 1px solid #e2e8f0; padding-bottom: 4px; margin: 16px 0 8px; }
  table { width: 100%; border-collapse: collapse; margin-top: 6px; font-size: 12px; }
  th, td { border: 1px solid #cbd5e1; padding: 6px 8px; text-align: left; vertical-align: top; }
  th { background: #f1f5f9; font-weight: bold; }
  ul { margin: 6px 0 0 18px; padding: 0; }
  li { margin-bottom: 4px; }
  .footer { margin-top: 20px; padding-top: 10px; border-top: 1px dashed #94a3b8; font-size: 11px; color: #475569; }
</style>
</head>
<body>
  <div class="header">
    <div class="dept">${escapeHtml(job.department)} · ${escapeHtml(job.state)} · ${escapeHtml(job.employmentType)}</div>
    <h1>${escapeHtml(job.titleEn)}</h1>
    <p class="sub">${escapeHtml(job.titleHi)}</p>
  </div>
  <p>${escapeHtml(job.shortSummaryEn)}</p>
  <div class="grid">
    <div class="box"><div class="lbl">Start Date</div><div class="val">${escapeHtml(job.dates.startDate)}</div></div>
    <div class="box"><div class="lbl">Last Date</div><div class="val">${escapeHtml(job.dates.lastDate)}</div></div>
    <div class="box"><div class="lbl">Total Vacancies</div><div class="val">${escapeHtml(job.totalVacancies)}</div></div>
    <div class="box"><div class="lbl">Application Fee</div><div class="val">${escapeHtml(job.fees.summary)}</div></div>
  </div>
  <h2>Post-Wise Vacancy &amp; Salary Breakdown</h2>
  <table>
    <thead><tr><th>Post Name</th><th>Posts</th><th>Qualification</th><th>Monthly Salary</th></tr></thead>
    <tbody>
      ${job.vacancyBreakdown
        .map(
          (row) =>
            `<tr><td>${escapeHtml(row.postName)}</td><td>${escapeHtml(row.totalPosts)}</td><td>${escapeHtml(row.qualification)}</td><td>${escapeHtml(row.salary)}</td></tr>`
        )
        .join('')}
    </tbody>
  </table>
  <h2>Eligibility, Age Limit &amp; Fee Details</h2>
  <table>
    <tbody>
      <tr><th>Age Limit</th><td>${escapeHtml(job.ageLimit.minAge)} – ${escapeHtml(job.ageLimit.maxAge)} (As on ${escapeHtml(job.ageLimit.asOnDate)}). Relaxation: ${escapeHtml(job.ageLimit.relaxation)}</td></tr>
      <tr><th>Fee Breakdown</th><td>UR/OBC: ${escapeHtml(job.fees.generalObc)} | SC/ST/PwD: ${escapeHtml(job.fees.scStPwd)} | Female: ${escapeHtml(job.fees.female)} (${escapeHtml(job.fees.paymentMode)})</td></tr>
      <tr><th>Selection Process</th><td>${escapeHtml(job.selectionProcess)}</td></tr>
      <tr><th>Exam / Interview</th><td>${escapeHtml(job.dates.examOrInterviewDate)}</td></tr>
      <tr><th>Official Portal</th><td>${escapeHtml(job.officialWebsiteUrl)}</td></tr>
    </tbody>
  </table>
  <h2>Important Instructions &amp; Required Documents</h2>
  <ul>
    ${job.importantInstructions.map((i) => `<li>${escapeHtml(i)}</li>`).join('')}
    ${docs.slice(0, 6).map((d) => `<li>Document: ${escapeHtml(d)}</li>`).join('')}
  </ul>
  <div class="footer">
    Generated via fillupo.in (All-India Samvida &amp; Contractual Govt Jobs) · Last Verified: ${escapeHtml(job.lastChecked)}. Always verify final instructions on ${escapeHtml(job.officialWebsiteUrl)}.
  </div>
</body>
</html>`;

      const iframe = document.createElement('iframe');
      iframe.style.position = 'fixed';
      iframe.style.right = '0';
      iframe.style.bottom = '0';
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
            setPrinting(false);
          }, 800);
        }, 250);
      } else {
        setPrinting(false);
      }
    } catch {
      setPrinting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl bg-white dark:bg-[#0d1626] border border-slate-200 dark:border-[#1f3152] rounded-2xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Modal Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-[#1a2842] bg-slate-50 dark:bg-[#091221] flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-cyan-700 dark:text-cyan-400">
              <FileText className="w-3.5 h-3.5 shrink-0" />
              <span>
                {lang === 'hi'
                  ? 'आधिकारिक संविदा नोटिफिकेशन शीट (Official Notice PDF)'
                  : 'Official Samvida Notification Sheet & PDF'}
              </span>
              <span className="text-slate-400">·</span>
              <span className="text-emerald-700 dark:text-emerald-400 inline-flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>{job.departmentShort}</span>
              </span>
            </div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white mt-1 leading-snug">
              {title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Official Notification"
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200/70 dark:hover:bg-[#14223a] shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Action Strip: exact official PDF/notice + official website. No Google search. */}
        <div className="px-5 py-3 border-b border-slate-200 dark:border-[#1a2842] flex flex-wrap items-center gap-2 bg-white dark:bg-[#0d1626]">
          <button
            type="button"
            onClick={handlePrintOfficialSheet}
            disabled={printing}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>
              {printing
                ? lang === 'hi'
                  ? 'PDF तैयार हो रहा है...'
                  : 'Preparing PDF...'
                : lang === 'hi'
                  ? 'नोटिस PDF सेव / प्रिंट करें'
                  : 'Save / Print Notice PDF'}
            </span>
          </button>

          <a
            href={officialDocUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>{officialDocLabel}</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>

          {job.officialWebsiteUrl && sanitizeExternalUrl(job.officialWebsiteUrl) !== officialDocUrl && (
            <a
              href={sanitizeExternalUrl(job.officialWebsiteUrl)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 dark:border-[#2a3b5a] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#14223a] text-xs font-medium transition-colors"
            >
              <span>{lang === 'hi' ? `आधिकारिक वेबसाइट (${officialDomain || 'Website'})` : `Official Website (${officialDomain || 'Website'})`}</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>

        {/* Scrollable Official Notification Sheet Body */}
        <div className="p-5 overflow-y-auto space-y-5 text-xs sm:text-sm">
          <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/5 p-4">
            <div className="flex items-start gap-3">
              <FileText className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
              <div className="min-w-0">
                <p className="text-sm font-bold text-slate-900 dark:text-white">
                  {isDirectPdfFile
                    ? (lang === 'hi' ? 'आधिकारिक PDF (सीधा लिंक)' : 'Official PDF (direct link)')
                    : (job.officialPdfUrl
                      ? (lang === 'hi' ? 'आधिकारिक सूचना पेज (सीधा लिंक)' : 'Official Notice Page (direct link)')
                      : (lang === 'hi' ? 'आधिकारिक वेबसाइट' : 'Official Website'))}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 break-all">{officialDocUrl}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <a href={officialDocUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold">
                    {officialDocLabel} <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                  {job.applyOnlineUrl && sanitizeExternalUrl(job.applyOnlineUrl) !== officialDocUrl && (
                    <a href={sanitizeExternalUrl(job.applyOnlineUrl)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold">
                      {lang === 'hi' ? 'आधिकारिक आवेदन / लॉगिन' : 'Official Apply / Login'} <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
                {!isDirectPdfFile && !job.officialPdfUrl && (
                  <p className="mt-2 text-[11px] text-amber-700 dark:text-amber-300">
                    {lang === 'hi' ? 'इस भर्ती का सीधा PDF लिंक अभी उपलब्ध नहीं है। ऊपर आधिकारिक पोर्टल/नोटिस पेज खोलें।' : 'Direct PDF link is not available for this notice yet. Open the official portal/notice page above.'}
                  </p>
                )}
              </div>
            </div>
          </div>

          <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{summary}</p>

          {/* Key Dates / Vacancies / Fee Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#08101e] border border-slate-200 dark:border-[#1c2b47]">
              <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1">
                <Calendar className="w-3 h-3 text-cyan-500" />
                <span>{lang === 'hi' ? 'आवेदन प्रारंभ' : 'Start Date'}</span>
              </div>
              <div className="font-bold text-slate-900 dark:text-white mt-1 tabular-nums">
                {job.dates.startDate}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200 dark:border-amber-800/50">
              <div className="text-[11px] text-amber-700 dark:text-amber-300 flex items-center gap-1">
                <Calendar className="w-3 h-3" />
                <span>{lang === 'hi' ? 'अंतिम तिथि' : 'Last Date'}</span>
              </div>
              <div className="font-bold text-amber-800 dark:text-amber-200 mt-1 tabular-nums">
                {job.dates.lastDate}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#08101e] border border-slate-200 dark:border-[#1c2b47]">
              <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1">
                <Users className="w-3 h-3 text-cyan-500" />
                <span>{lang === 'hi' ? 'कुल पद' : 'Total Posts'}</span>
              </div>
              <div className="font-bold text-slate-900 dark:text-white mt-1 tabular-nums">
                {job.totalVacancies}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/25 border border-emerald-200 dark:border-emerald-800/50">
              <div className="text-[11px] text-emerald-700 dark:text-emerald-300 flex items-center gap-1">
                <IndianRupee className="w-3 h-3" />
                <span>{lang === 'hi' ? 'शुल्क' : 'Fee'}</span>
              </div>
              <div className="font-bold text-emerald-800 dark:text-emerald-200 mt-1">
                {job.fees.summary}
              </div>
            </div>
          </div>

          {/* Post-wise Vacancy Table */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-cyan-700 dark:text-cyan-400 mb-2">
              {lang === 'hi' ? 'पदवार विवरण व मानदेय (Post-Wise Breakdown)' : 'Post-Wise Vacancy & Salary Breakdown'}
            </h3>
            <div className="border border-slate-200 dark:border-[#1c2b47] rounded-xl overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 dark:bg-[#091221] border-b border-slate-200 dark:border-[#1c2b47] text-slate-500 dark:text-slate-400">
                    <th className="py-2.5 px-3 font-semibold">{lang === 'hi' ? 'पद का नाम' : 'Post Name'}</th>
                    <th className="py-2.5 px-3 font-semibold whitespace-nowrap">{lang === 'hi' ? 'पद' : 'Posts'}</th>
                    <th className="py-2.5 px-3 font-semibold">{lang === 'hi' ? 'योग्यता' : 'Qualification'}</th>
                    <th className="py-2.5 px-3 font-semibold whitespace-nowrap">{lang === 'hi' ? 'वेतन' : 'Salary'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-[#152238]">
                  {job.vacancyBreakdown.map((row, idx) => (
                    <tr key={idx}>
                      <td className="py-2.5 px-3 font-semibold text-slate-900 dark:text-white">{row.postName}</td>
                      <td className="py-2.5 px-3 font-semibold tabular-nums whitespace-nowrap">{row.totalPosts}</td>
                      <td className="py-2.5 px-3 text-slate-600 dark:text-slate-300">{row.qualification}</td>
                      <td className="py-2.5 px-3 font-semibold text-emerald-700 dark:text-emerald-400 whitespace-nowrap tabular-nums">{row.salary}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Eligibility, Selection, Fee & Salary Details */}
          <div className="grid sm:grid-cols-2 gap-3 text-xs">
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#08101e] border border-slate-200 dark:border-[#1c2b47] space-y-1.5">
              <div className="font-bold text-slate-900 dark:text-white">
                {lang === 'hi' ? 'आयु सीमा व शुल्क विवरण' : 'Age Limit & Fee Details'}
              </div>
              <p className="text-slate-600 dark:text-slate-300">
                <strong>{lang === 'hi' ? 'आयु:' : 'Age:'}</strong> {job.ageLimit.minAge} – {job.ageLimit.maxAge} ({job.ageLimit.asOnDate})
              </p>
              <p className="text-slate-600 dark:text-slate-300">
                <strong>{lang === 'hi' ? 'छूट:' : 'Relaxation:'}</strong> {job.ageLimit.relaxation}
              </p>
              <p className="text-slate-600 dark:text-slate-300">
                <strong>UR/OBC:</strong> {job.fees.generalObc} · <strong>SC/ST/PwD:</strong> {job.fees.scStPwd} · <strong>Female:</strong> {job.fees.female}
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#08101e] border border-slate-200 dark:border-[#1c2b47] space-y-1.5">
              <div className="font-bold text-slate-900 dark:text-white">
                {lang === 'hi' ? 'चयन प्रक्रिया व वेतन' : 'Selection & Salary'}
              </div>
              <p className="text-slate-600 dark:text-slate-300">
                <strong>{lang === 'hi' ? 'चयन:' : 'Selection:'}</strong> {job.selectionProcess}
              </p>
              <p className="text-slate-600 dark:text-slate-300">
                <strong>{lang === 'hi' ? 'इंटरव्यू / परीक्षा:' : 'Schedule:'}</strong> {job.dates.examOrInterviewDate}
              </p>
              {salary && (
                <p className="text-emerald-700 dark:text-emerald-400 font-semibold">
                  {lang === 'hi' ? 'अनुमानित इन-हैंड:' : 'Est. In-Hand:'} {salary.estimatedInHand}
                </p>
              )}
            </div>
          </div>

          {/* Official Instructions & Documents */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-cyan-700 dark:text-cyan-400 mb-2">
              {lang === 'hi' ? 'महत्वपूर्ण निर्देश व ज़रूरी दस्तावेज़' : 'Important Official Instructions & Documents'}
            </h3>
            <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
              {job.importantInstructions.map((inst, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                  <span>{inst}</span>
                </li>
              ))}
              {docs.slice(0, 4).map((doc, idx) => (
                <li key={`doc-${idx}`} className="flex items-start gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-cyan-500 shrink-0 mt-0.5" />
                  <span>{doc}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
