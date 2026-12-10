import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpenCheck,
  X,
  ExternalLink,
  FileText,
  RefreshCw,
  ShieldCheck,
  Clock,
  CheckCircle2,
  Search,
  ListChecks,
} from 'lucide-react';
import type { LanguageMode } from '../types/job';
import { resolveSyllabusProfile } from '../data/syllabusResolver';
import { sanitizeExternalUrl } from '../utils/jobHelpers';

export interface SyllabusModalTarget {
  itemId?: string;
  title: string;
  englishTitle?: string;
  department: string;
  state: string;
  portalUrl: string;
  sectorOrCategory?: string;
  selectionText?: string;
  qualificationText?: string;
  isPermanent?: boolean;
  mode?: 'samvida' | 'permanent' | 'admission';
}

interface SyllabusModalProps {
  target: SyllabusModalTarget | null;
  lang: LanguageMode;
  onClose: () => void;
}

interface DiscoveredSyllabusPdf {
  title: string;
  url: string;
  domain: string;
  isTopMatch: boolean;
  isSyllabusSpecific: boolean;
  sourceEngine: 'direct-link' | 'live-scan' | 'search-grounding';
}

interface OfficialSyllabusApiResponse {
  ok: boolean;
  source: 'live-portal-scrape' | 'google-search-grounding' | 'portal-fallback';
  portalDomain: string;
  officialSyllabusPageUrl: string | null;
  cachedAt: string;
  pdfs: DiscoveredSyllabusPdf[];
  googleSyllabusPdfSearchUrl: string;
  error?: string;
}

export function SyllabusModal({ target, lang, onClose }: SyllabusModalProps) {
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<OfficialSyllabusApiResponse | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);

  const profile = useMemo(() => {
    if (!target) return null;
    return resolveSyllabusProfile(target);
  }, [target]);

  useEffect(() => {
    if (!target || !profile) return;
    const controller = new AbortController();
    setLoading(true);
    setData(null);

    const params = new URLSearchParams({
      portalUrl: target.portalUrl,
      title: target.englishTitle || target.title,
      board: target.department,
      state: target.state,
    });
    if (profile.officialSyllabusPageUrl && profile.officialSyllabusPageUrl !== target.portalUrl) {
      params.set('syllabusPageUrl', profile.officialSyllabusPageUrl);
    }
    if (refreshTick > 0) {
      params.set('force', '1');
    }

    fetch(`/api/official-syllabus?${params.toString()}`, { signal: controller.signal })
      .then((res) => res.json())
      .then((json: OfficialSyllabusApiResponse) => {
        if (json && json.ok) {
          setData(json);
        } else {
          setData(null);
        }
      })
      .catch(() => {
        setData(null);
      })
      .finally(() => setLoading(false));

    return () => controller.abort();
  }, [target, profile, refreshTick]);

  if (!target || !profile) return null;

  const portalHost = (() => {
    try {
      return new URL(sanitizeExternalUrl(target.portalUrl)).hostname.replace(/^www\./, '');
    } catch {
      return target.department;
    }
  })();

  const cleanSearchName = (target.englishTitle || target.department || target.title)
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 60);

  const fallbackGoogleSearch =
    data?.googleSyllabusPdfSearchUrl ||
    `https://www.google.com/search?q=${encodeURIComponent(
      `site:${portalHost} filetype:pdf syllabus OR "information bulletin" OR "exam pattern" ${cleanSearchName}`
    )}`;

  const resolvedMode = target.mode || (target.isPermanent ? 'permanent' : 'samvida');
  const headerBadgeLabel =
    resolvedMode === 'admission'
      ? lang === 'hi'
        ? 'एडमिशन / प्रवेश परीक्षा · आधिकारिक सिलेबस व पैटर्न'
        : 'Admission / Entrance · Official Syllabus & Pattern'
      : resolvedMode === 'permanent'
        ? lang === 'hi'
          ? 'परमानेंट सरकारी भर्ती · आधिकारिक सिलेबस व परीक्षा पैटर्न'
          : 'Permanent Govt · Official Syllabus & Exam Pattern'
        : lang === 'hi'
          ? 'संविदा भर्ती · आधिकारिक सिलेबस व चयन पैटर्न'
          : 'Samvida Job · Official Syllabus & Selection Pattern';

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[92vh] overflow-y-auto rounded-2xl bg-white dark:bg-[#0c1424] border border-slate-200 dark:border-[#1c2b47] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Institutional Deep Royal Navy Header */}
        <div className="sticky top-0 z-10 bg-[#0f295c] dark:bg-[#091c40] text-white px-5 py-4 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-blue-200 flex items-center gap-1.5">
              <BookOpenCheck className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
              <span>{headerBadgeLabel}</span>
            </p>
            <h2 className="text-base sm:text-lg font-bold leading-snug mt-0.5 break-words">
              {target.title}
            </h2>
            <p className="text-xs text-blue-100/80 mt-0.5">
              {target.department} · {target.state}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Syllabus Modal"
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* SECTION 1: INSTANT EXAM PATTERN SUMMARY (4-BOX STRIP — ALWAYS VISIBLE IMMEDIATELY) */}
        <section className="border-b border-slate-200 dark:border-[#1c2b47]">
          <div className="px-5 py-2.5 bg-[#163570] dark:bg-[#10254f] text-white flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs sm:text-sm font-bold flex items-center gap-2">
              <Clock className="w-4 h-4 text-blue-200 shrink-0" />
              <span>{lang === 'hi' ? profile.examNameHi : profile.examNameEn}</span>
            </h3>
            <span className="text-[11px] font-semibold text-emerald-300">
              {profile.hasWrittenExam
                ? lang === 'hi'
                  ? 'लिखित / CBT परीक्षा लागू'
                  : 'Written / CBT Exam'
                : lang === 'hi'
                  ? 'बिना लिखित परीक्षा (सीधी मेरिट / लॉटरी / इंटरव्यू)'
                  : 'No Written Exam (Direct Merit / Lottery / Interview)'}
            </span>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 divide-x divide-slate-200 dark:divide-[#1c2b47] bg-slate-50 dark:bg-[#091222] text-xs">
            <div className="p-3.5">
              <span className="block text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                {lang === 'hi' ? 'कुल प्रश्न (Questions)' : 'Total Questions'}
              </span>
              <span className="font-bold text-slate-900 dark:text-white mt-0.5 block">
                {profile.totalQuestions}
              </span>
            </div>
            <div className="p-3.5">
              <span className="block text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                {lang === 'hi' ? 'कुल अंक (Total Marks)' : 'Total Marks'}
              </span>
              <span className="font-bold text-[#0f295c] dark:text-blue-300 mt-0.5 block">
                {profile.totalMarks}
              </span>
            </div>
            <div className="p-3.5">
              <span className="block text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                {lang === 'hi' ? 'समय अवधि (Duration)' : 'Time Duration'}
              </span>
              <span className="font-bold text-slate-900 dark:text-white mt-0.5 block">
                {profile.duration}
              </span>
            </div>
            <div className="p-3.5">
              <span className="block text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                {lang === 'hi' ? 'नेगेटिव मार्किंग' : 'Negative Marking'}
              </span>
              <span className="font-bold text-amber-700 dark:text-amber-300 mt-0.5 block">
                {profile.negativeMarking}
              </span>
            </div>
          </div>

          <div className="px-5 py-2.5 bg-white dark:bg-[#0c1424] border-t border-slate-200 dark:border-[#1c2b47] text-xs text-slate-700 dark:text-slate-300">
            <strong className="text-[#0f295c] dark:text-blue-300">
              {lang === 'hi' ? 'चयन / प्रवेश प्रक्रिया (Selection Stages): ' : 'Selection / Admission Process: '}
            </strong>
            <span>{lang === 'hi' ? profile.selectionModeHi : profile.selectionModeEn}</span>
          </div>
        </section>

        {/* SECTION 2: SUBJECT-WISE DETAILED SYLLABUS (KYA-KYA AAYEGA) */}
        <section className="p-5 space-y-3.5 border-b border-slate-200 dark:border-[#1c2b47]">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm sm:text-base font-bold text-[#0f295c] dark:text-blue-300 flex items-center gap-2">
              <ListChecks className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>
                {profile.hasWrittenExam
                  ? lang === 'hi'
                    ? 'विषयवार सिलेबस — परीक्षा में क्या-क्या आएगा (Subject-wise Topics)'
                    : 'Subject-Wise Syllabus — Exact Topics Covered in Exam'
                  : lang === 'hi'
                    ? 'मेरिट गणना, इंटरव्यू व दस्तावेज़ सूची (No Written Exam)'
                    : 'Merit Formula, Selection Criteria & Document Checklist'}
              </span>
            </h3>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-[#1c2b47] overflow-hidden divide-y divide-slate-200 dark:divide-[#1c2b47]">
            {profile.subjects.map((sub, idx) => (
              <div
                key={sub.subjectEn}
                className={`p-4 ${
                  idx % 2 === 0
                    ? 'bg-white dark:bg-[#0c1424]'
                    : 'bg-slate-50/80 dark:bg-[#091222]'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                  <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                    {idx + 1}. {lang === 'hi' ? sub.subjectHi : sub.subjectEn}
                  </h4>
                  <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                    {sub.weightage}
                  </span>
                </div>
                <ul className="list-disc pl-5 space-y-1 text-xs sm:text-sm text-slate-700 dark:text-slate-300">
                  {sub.topics.map((topic, tIdx) => (
                    <li key={tIdx} className="leading-relaxed">
                      {topic}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <p className="text-xs text-slate-600 dark:text-slate-300 bg-blue-50/70 dark:bg-[#091529] border border-blue-200/80 dark:border-[#1d345c] rounded-lg px-3.5 py-2.5">
            <strong className="text-[#0f295c] dark:text-blue-300">
              {lang === 'hi' ? 'जरूरी जानकारी: ' : 'Key Exam Note: '}
            </strong>
            {lang === 'hi' ? profile.prepNoteHi : profile.prepNoteEn}
          </p>
        </section>

        {/* SECTION 3: LIVE OFFICIAL WEBSITE SYLLABUS PDF FETCHER */}
        <section>
          <div className="px-5 py-2.5 bg-[#0f4c3a] dark:bg-[#0b3a2c] text-white flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs sm:text-sm font-bold">
              <ShieldCheck className="w-4 h-4 text-emerald-300 shrink-0" />
              <span>
                {lang === 'hi'
                  ? `आधिकारिक वेबसाइट (${portalHost}) से असली सिलेबस / ब्रोशर PDF`
                  : `Official Syllabus & Information Bulletin PDFs (${portalHost})`}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setRefreshTick((n) => n + 1)}
              disabled={loading}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-200 hover:text-white disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>{lang === 'hi' ? 'फिर से जांचें' : 'Re-Scan Official Site'}</span>
            </button>
          </div>

          <div className="p-4 sm:p-5 bg-emerald-50/35 dark:bg-[#081523] space-y-3">
            {loading ? (
              <div className="flex items-center gap-2.5 text-xs sm:text-sm text-slate-700 dark:text-slate-300 py-1.5">
                <RefreshCw className="w-4 h-4 text-emerald-600 animate-spin shrink-0" />
                <span>
                  {lang === 'hi'
                    ? `${portalHost} से आधिकारिक सिलेबस / इन्फॉर्मेशन बुलेटिन PDF खोजा जा रहा है...`
                    : `Checking ${portalHost} for live official Syllabus & Bulletin PDFs...`}
                </span>
              </div>
            ) : data && data.pdfs.length > 0 ? (
              <div className="space-y-2">
                <p className="text-xs font-medium text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>
                    {lang === 'hi'
                      ? `${data.pdfs.length} असली सरकारी PDF सीधे ${data.portalDomain} से मिले — क्लिक करके खोलें:`
                      : `Found ${data.pdfs.length} verified official PDF(s) directly from ${data.portalDomain}:`}
                  </span>
                </p>

                <div className="divide-y divide-slate-200 dark:divide-[#1c2b47] rounded-xl border border-slate-200 dark:border-[#1c2b47] bg-white dark:bg-[#0c1424] overflow-hidden">
                  {data.pdfs.map((pdf, idx) => (
                    <div
                      key={`${pdf.url}-${idx}`}
                      className="px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold mb-0.5">
                          <span
                            className={
                              pdf.isSyllabusSpecific
                                ? 'text-emerald-700 dark:text-emerald-400 uppercase'
                                : 'text-blue-700 dark:text-blue-400 uppercase'
                            }
                          >
                            {pdf.isSyllabusSpecific
                              ? lang === 'hi'
                                ? 'आधिकारिक सिलेबस / बुलेटिन PDF'
                                : 'Official Syllabus / Bulletin PDF'
                              : lang === 'hi'
                                ? 'आधिकारिक नोटिफिकेशन PDF'
                                : 'Official Notice PDF'}
                          </span>
                          <span className="text-slate-400">·</span>
                          <span className="font-mono text-slate-500 dark:text-slate-400">{pdf.domain}</span>
                        </div>
                        <p className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-white break-words">
                          {pdf.title}
                        </p>
                      </div>

                      <a
                        href={sanitizeExternalUrl(pdf.url)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold text-white whitespace-nowrap shrink-0 transition-colors ${
                          idx === 0
                            ? 'bg-emerald-600 hover:bg-emerald-500'
                            : 'bg-blue-700 hover:bg-blue-600'
                        }`}
                      >
                        <FileText className="w-3.5 h-3.5 shrink-0" />
                        <span>{lang === 'hi' ? 'असली PDF खोलें' : 'Open Official PDF'}</span>
                        <ExternalLink className="w-3 h-3 shrink-0" />
                      </a>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                {lang === 'hi'
                  ? `सीधे आधिकारिक वेबसाइट (${portalHost}) से नवीनतम सिलेबस / इन्फॉर्मेशन बुलेटिन PDF डाउनलोड करने के लिए नीचे दिए सत्यापित लिंक का उपयोग करें:`
                  : `Use the verified official portal or direct PDF search below to download the latest official Syllabus / Information Bulletin PDF from ${portalHost}:`}
              </p>
            )}

            {/* Direct Official Syllabus Page + Exact Govt-Domain PDF Search Links */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <a
                href={sanitizeExternalUrl(
                  data?.officialSyllabusPageUrl || profile.officialSyllabusPageUrl || target.portalUrl
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-700 hover:bg-blue-600 text-white text-xs font-bold transition-colors"
              >
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {lang === 'hi'
                    ? `आधिकारिक पोर्टल खोलें (${portalHost})`
                    : `Open Official Portal (${portalHost})`}
                </span>
                <ExternalLink className="w-3 h-3 shrink-0" />
              </a>

              <a
                href={sanitizeExternalUrl(fallbackGoogleSearch)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-[#243554] bg-white dark:bg-[#0d1626] text-slate-800 dark:text-slate-200 hover:border-blue-600 text-xs font-semibold transition-colors"
              >
                <Search className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
                <span>
                  {lang === 'hi'
                    ? `${portalHost} पर सीधा Syllabus PDF खोजें`
                    : `Find Syllabus PDFs on ${portalHost}`}
                </span>
                <ExternalLink className="w-3 h-3 shrink-0" />
              </a>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
