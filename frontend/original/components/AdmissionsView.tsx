import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Search,
  ExternalLink,
  BookOpenCheck,
  Bookmark,
  Calendar,
  IndianRupee,
  GraduationCap,
  ShieldCheck,
  RotateCcw,
  LayoutGrid,
  TableProperties,
  LogIn,
  Building2,
  X,
  CheckCircle2,
  FileText,
} from 'lucide-react';
import type { LanguageMode } from '../types/job';
import {
  ALL_INDIA_ADMISSIONS,
  type AdmissionCategory,
  type AdmissionExamItem,
  type AdmissionLevel,
} from '../data/admissions';
import { sanitizeExternalUrl } from '../utils/jobHelpers';
import { SyllabusModal } from './SyllabusModal';
import { FormFillButton } from './FormFillButton';

interface AdmissionsViewProps {
  lang: LanguageMode;
}

const SAVED_ADMISSIONS_KEY = 'fillupo_saved_admissions_v1';

const CATEGORY_TABS: Array<{
  id: 'all' | AdmissionCategory | 'saved';
  en: string;
  hi: string;
}> = [
  { id: 'all', en: 'All Admissions', hi: 'सभी एडमिशन' },
  { id: 'university-ug-pg', en: 'CUET / Universities', hi: 'CUET / यूनिवर्सिटी' },
  { id: 'medical-nursing', en: 'NEET / Nursing / Medical', hi: 'NEET / नर्सिंग / मेडिकल' },
  { id: 'engineering-iti-poly', en: 'JEE / Polytechnic / ITI', hi: 'JEE / पॉलिटेक्निक / ITI' },
  { id: 'teaching-bed-deled', en: 'B.Ed / D.El.Ed / CTET', hi: 'B.Ed / BTC / CTET' },
  { id: 'school-navodaya-sainik', en: 'Navodaya / Sainik / KVS', hi: 'नवोदय / सैनिक / KVS' },
  { id: 'law-mba-skill', en: 'CLAT / CAT / CCC / CITS', hi: 'CLAT / CAT / CCC / CITS' },
  { id: 'saved', en: 'Saved', hi: 'सेव किए गए' },
];

const LEVEL_OPTIONS: Array<'All' | AdmissionLevel> = [
  'All',
  'School (Class 1–11)',
  '10th / ITI / Diploma',
  '12th Pass / UG Entrance',
  'Graduation / PG / B.Ed',
];

function extractHost(url: string): string {
  try {
    return new URL(sanitizeExternalUrl(url)).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

function getCategoryLabel(cat: AdmissionCategory, lang: LanguageMode): string {
  switch (cat) {
    case 'university-ug-pg':
      return lang === 'hi' ? 'विश्वविद्यालय / CUET' : 'University / CUET';
    case 'medical-nursing':
      return lang === 'hi' ? 'मेडिकल / नर्सिंग' : 'Medical & Nursing';
    case 'engineering-iti-poly':
      return lang === 'hi' ? 'इंजीनियरिंग / पॉलिटेक्निक / ITI' : 'Engg / Polytechnic / ITI';
    case 'teaching-bed-deled':
      return lang === 'hi' ? 'B.Ed / D.El.Ed / TET' : 'B.Ed / D.El.Ed / TET';
    case 'school-navodaya-sainik':
      return lang === 'hi' ? 'स्कूल प्रवेश (नवोदय / सैनिक)' : 'School Entrance';
    case 'law-mba-skill':
      return lang === 'hi' ? 'Law / MBA / CCC / Skill' : 'Law / MBA / CCC / Skill';
  }
}

export function AdmissionsView({ lang }: AdmissionsViewProps) {
  const [activeCat, setActiveCat] = useState<'all' | AdmissionCategory | 'saved'>('all');
  const [levelFilter, setLevelFilter] = useState<'All' | AdmissionLevel>('All');
  const [query, setQuery] = useState('');
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');
  const [detailExam, setDetailExam] = useState<AdmissionExamItem | null>(null);
  const [syllabusExam, setSyllabusExam] = useState<AdmissionExamItem | null>(null);

  const [savedIds, setSavedIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(SAVED_ADMISSIONS_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const toggleSave = (id: string) => {
    setSavedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [id, ...prev];
      try {
        localStorage.setItem(SAVED_ADMISSIONS_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage error
      }
      return next;
    });
  };

  const tabCounts = useMemo(() => {
    return {
      all: ALL_INDIA_ADMISSIONS.length,
      'university-ug-pg': ALL_INDIA_ADMISSIONS.filter((a) => a.category === 'university-ug-pg').length,
      'medical-nursing': ALL_INDIA_ADMISSIONS.filter((a) => a.category === 'medical-nursing').length,
      'engineering-iti-poly': ALL_INDIA_ADMISSIONS.filter((a) => a.category === 'engineering-iti-poly').length,
      'teaching-bed-deled': ALL_INDIA_ADMISSIONS.filter((a) => a.category === 'teaching-bed-deled').length,
      'school-navodaya-sainik': ALL_INDIA_ADMISSIONS.filter((a) => a.category === 'school-navodaya-sainik').length,
      'law-mba-skill': ALL_INDIA_ADMISSIONS.filter((a) => a.category === 'law-mba-skill').length,
      saved: savedIds.length,
    };
  }, [savedIds.length]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ALL_INDIA_ADMISSIONS.filter((item) => {
      if (activeCat === 'saved') {
        if (!savedIds.includes(item.id)) return false;
      } else if (activeCat !== 'all' && item.category !== activeCat) {
        return false;
      }
      if (levelFilter !== 'All' && item.level !== levelFilter) return false;
      if (!q) return true;
      const hay = [
        item.nameEn,
        item.nameHi,
        item.conductingBody,
        item.state,
        item.coursesCovered,
        item.eligibilitySummary,
        item.examPatternSummary,
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [activeCat, savedIds, levelFilter, query]);

  const hasFilters = Boolean(activeCat !== 'all' || levelFilter !== 'All' || query.trim());

  const resetAll = () => {
    setActiveCat('all');
    setLevelFilter('All');
    setQuery('');
  };

  return (
    <div className="space-y-6 min-w-0">
      {/* Institutional Deep Royal Navy Hero Banner */}
      <section className="rounded-2xl overflow-hidden border border-slate-200 dark:border-[#1c2b47] bg-white dark:bg-[#0c1424] shadow-sm">
        <div className="bg-[#0f295c] dark:bg-[#091c40] text-white px-5 py-6 sm:px-7 sm:py-7">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div className="max-w-3xl min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wider text-blue-200 mb-1.5 flex items-center gap-1.5">
                <BookOpen className="w-4 h-4 text-emerald-300 shrink-0" />
                <span>
                  {lang === 'hi'
                    ? 'अखिल भारतीय प्रवेश परीक्षा एवं कॉलेज/स्कूल एडमिशन 2026–27'
                    : 'All-India Entrance Exams & Admissions Portal 2026–27'}
                </span>
              </p>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight leading-tight text-white">
                {lang === 'hi'
                  ? 'एडमिशन व प्रवेश परीक्षाएं — CUET, NEET, JEE, B.Ed, पॉलिटेक्निक, ITI, नवोदय व सैनिक स्कूल'
                  : 'Admission & Entrance Forms — CUET, NEET, JEE, B.Ed, Polytechnic, ITI, Navodaya & More'}
              </h1>
              <p className="text-xs sm:text-sm text-blue-100/90 mt-2 leading-relaxed">
                {lang === 'hi'
                  ? 'देश की सभी राष्ट्रीय और राज्य स्तरीय प्रवेश परीक्षाओं (NTA, IIT, AIIMS, UP/Bihar/Rajasthan B.Ed, D.El.Ed, ITI, Polytechnic, Navodaya, Sainik School, KVS, CLAT, CAT, NIELIT CCC) के सीधे आधिकारिक फॉर्म और सिलेबस PDF एक जगह।'
                  : 'Direct official registration forms, exam pattern summaries, and live official Syllabus PDFs for India’s major University, Medical, Engineering, Polytechnic, ITI, B.Ed, D.El.Ed, Navodaya, Sainik School, Law, MBA & NIELIT admissions.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <a
                href="https://exams.nta.nic.in/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-bold transition-colors whitespace-nowrap"
              >
                <LogIn className="w-4 h-4 shrink-0" />
                <span>{lang === 'hi' ? 'NTA आधिकारिक एग्जाम पोर्टल' : 'NTA Official Portal'}</span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              </a>
            </div>
          </div>
        </div>

        {/* 4-Box Summary Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 divide-x divide-slate-200 dark:divide-[#1c2b47] bg-slate-50/90 dark:bg-[#091222]">
          <div className="px-4 py-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              {lang === 'hi' ? 'कुल प्रवेश परीक्षाएं' : 'Entrance & Admissions'}
            </p>
            <p className="text-base sm:text-lg font-bold text-[#0f295c] dark:text-white mt-0.5 tabular-nums">
              {ALL_INDIA_ADMISSIONS.length} {lang === 'hi' ? 'प्रमुख एडमिशन' : 'Major Portals'}
            </p>
          </div>
          <div className="px-4 py-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              {lang === 'hi' ? 'कवरेज स्तर' : 'Education Stages'}
            </p>
            <p className="text-base sm:text-lg font-bold text-emerald-700 dark:text-emerald-400 mt-0.5">
              {lang === 'hi' ? 'कक्षा 1 से PG / PhD / ITI' : 'Class 1 to PG / ITI / B.Ed'}
            </p>
          </div>
          <div className="px-4 py-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              {lang === 'hi' ? 'सिलेबस व पैटर्न' : 'Syllabus & Pattern'}
            </p>
            <p className="text-base sm:text-lg font-bold text-blue-700 dark:text-blue-400 mt-0.5">
              {lang === 'hi' ? 'आधिकारिक साइट से लाइव PDF' : 'Live Official PDF Scan'}
            </p>
          </div>
          <div className="px-4 py-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              {lang === 'hi' ? 'फॉर्म लिंक' : 'Application Mode'}
            </p>
            <p className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100 mt-0.5">
              {lang === 'hi' ? '100% सीधा सरकारी पोर्टल' : '100% Direct Official Forms'}
            </p>
          </div>
        </div>
      </section>

      {/* Category Filter Tabs + View Switcher */}
      <section className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {CATEGORY_TABS.map((tab) => {
            const active = activeCat === tab.id;
            const count = tabCounts[tab.id];
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveCat(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs sm:text-sm font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#0f295c] dark:bg-blue-700 text-white border-[#0f295c] dark:border-blue-600'
                    : 'bg-white dark:bg-[#0d1626] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-[#1c2b47] hover:border-blue-600/60'
                }`}
              >
                {tab.id === 'saved' && <Bookmark className="w-3.5 h-3.5 shrink-0" />}
                <span>{lang === 'hi' ? tab.hi : tab.en}</span>
                <span
                  className={`text-[11px] tabular-nums ${
                    active ? 'text-blue-200' : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  ({count})
                </span>
              </button>
            );
          })}
        </div>

        <div className="inline-flex items-center p-1 rounded-lg bg-slate-200/80 dark:bg-[#0d1626] border border-slate-200 dark:border-[#1c2b47]">
          <button
            type="button"
            onClick={() => setViewMode('cards')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
              viewMode === 'cards'
                ? 'bg-white dark:bg-[#163570] text-[#0f295c] dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>{lang === 'hi' ? 'कार्ड व्यू' : 'Cards'}</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('table')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
              viewMode === 'table'
                ? 'bg-white dark:bg-[#163570] text-[#0f295c] dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <TableProperties className="w-3.5 h-3.5" />
            <span>{lang === 'hi' ? 'टेबल व्यू' : 'Table'}</span>
          </button>
        </div>
      </section>

      {/* Search & Qualification Level Bar */}
      <section className="rounded-xl border border-slate-200 dark:border-[#1c2b47] bg-white dark:bg-[#0c1424] p-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              lang === 'hi'
                ? 'खोजें (CUET, NEET, JEE, B.Ed, JEECUP, ITI, Navodaya, Sainik, CCC, Nursing...)'
                : 'Search (CUET, NEET, JEE, B.Ed, JEECUP, ITI, Navodaya, Sainik, CCC, GATE...)'
            }
            className="w-full pl-9 pr-3 py-2 rounded-lg bg-slate-50 dark:bg-[#091222] border border-slate-300 dark:border-[#243554] text-xs sm:text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-blue-600"
          />
        </div>

        <div className="relative sm:w-64">
          <GraduationCap className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <select
            aria-label="Filter by Education Stage"
            value={levelFilter}
            onChange={(e) => setLevelFilter(e.target.value as 'All' | AdmissionLevel)}
            className="w-full pl-9 pr-3 py-2 rounded-lg bg-slate-50 dark:bg-[#091222] border border-slate-300 dark:border-[#243554] text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:border-blue-600 cursor-pointer"
          >
            {LEVEL_OPTIONS.map((lvl) => (
              <option key={lvl} value={lvl}>
                {lvl === 'All' ? (lang === 'hi' ? 'सभी योग्यता स्तर' : 'All Qualification Stages') : lvl}
              </option>
            ))}
          </select>
        </div>

        {hasFilters && (
          <button
            type="button"
            onClick={resetAll}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{lang === 'hi' ? 'रीसेट' : 'Reset'}</span>
          </button>
        )}
      </section>

      {/* Results Listing */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-200 dark:border-[#1c2b47] bg-white dark:bg-[#0c1424] p-10 text-center space-y-3">
          <BookOpen className="w-9 h-9 text-slate-400 mx-auto" />
          <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
            {lang === 'hi'
              ? 'इस फ़िल्टर में कोई एडमिशन या प्रवेश परीक्षा नहीं मिली।'
              : 'No entrance exams or admissions matched your filter.'}
          </p>
          <button
            type="button"
            onClick={resetAll}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0f295c] text-white text-xs font-semibold cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{lang === 'hi' ? 'सभी एडमिशन दिखाएं' : 'Show All Admissions'}</span>
          </button>
        </div>
      ) : viewMode === 'table' ? (
        <section className="rounded-xl border border-slate-200 dark:border-[#1c2b47] bg-white dark:bg-[#0c1424] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="bg-[#163570] dark:bg-[#10254f] text-white">
                  <th className="px-4 py-3 font-semibold">{lang === 'hi' ? 'प्रवेश परीक्षा / एडमिशन' : 'Admission / Entrance Exam'}</th>
                  <th className="px-4 py-3 font-semibold">{lang === 'hi' ? 'योग्यता व स्तर' : 'Level & Eligibility'}</th>
                  <th className="px-4 py-3 font-semibold">{lang === 'hi' ? 'आवेदन व परीक्षा समय' : 'Form & Exam Window'}</th>
                  <th className="px-4 py-3 font-semibold">{lang === 'hi' ? 'आवेदन शुल्क' : 'Form Fee'}</th>
                  <th className="px-4 py-3 font-semibold text-right">{lang === 'hi' ? 'सीधे लिंक' : 'Direct Links'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-[#1c2b47]">
                {filtered.map((item, idx) => (
                  <tr
                    key={item.id}
                    className={
                      idx % 2 === 0
                        ? 'bg-white dark:bg-[#0c1424] hover:bg-blue-50/50 dark:hover:bg-[#111f38]'
                        : 'bg-slate-50/70 dark:bg-[#091222] hover:bg-blue-50/50 dark:hover:bg-[#111f38]'
                    }
                  >
                    <td className="px-4 py-3 align-top max-w-sm">
                      <button
                        type="button"
                        onClick={() => setDetailExam(item)}
                        className="text-left font-bold text-[#0f295c] dark:text-blue-300 hover:underline cursor-pointer"
                      >
                        {lang === 'hi' ? item.nameHi : item.nameEn}
                      </button>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        {item.conductingBody} · {item.state}
                      </div>
                    </td>
                    <td className="px-4 py-3 align-top max-w-xs">
                      <div className="font-semibold text-slate-800 dark:text-slate-200">{item.level}</div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2">
                        {item.eligibilitySummary}
                      </div>
                    </td>
                    <td className="px-4 py-3 align-top whitespace-nowrap">
                      <div className="font-semibold text-slate-800 dark:text-slate-200">{item.applicationWindow}</div>
                      <div className="text-[11px] text-amber-700 dark:text-amber-300 mt-0.5">{item.examSchedule}</div>
                    </td>
                    <td className="px-4 py-3 align-top text-slate-700 dark:text-slate-300 max-w-[180px]">
                      {item.feeSummary}
                    </td>
                    <td className="px-4 py-3 align-top text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <a
                          href={sanitizeExternalUrl(item.applyUrl)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
                        >
                          <span>Apply</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                        <FormFillButton
                          lang={lang}
                          name={item.nameEn}
                          slug={item.id}
                          compact
                        />
                        <button
                          type="button"
                          onClick={() => setSyllabusExam(item)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#163570] hover:bg-[#0f295c] text-white text-xs font-semibold cursor-pointer"
                        >
                          <BookOpenCheck className="w-3 h-3 text-emerald-300" />
                          <span>{lang === 'hi' ? 'सिलेबस' : 'Syllabus'}</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : (
        <section className="grid md:grid-cols-2 gap-4">
          {filtered.map((item) => {
            const isSaved = savedIds.includes(item.id);
            const host = extractHost(item.applyUrl);
            return (
              <article
                key={item.id}
                className="rounded-xl border border-slate-200 dark:border-[#1c2b47] bg-white dark:bg-[#0c1424] hover:border-blue-600/60 transition-colors flex flex-col justify-between overflow-hidden"
              >
                <div className="p-4 sm:p-5 space-y-3">
                  {/* Top Metadata Strip */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="text-[11px] font-semibold flex flex-wrap items-center gap-x-2 gap-y-0.5 text-slate-500 dark:text-slate-400">
                      <span className="text-[#0f295c] dark:text-blue-300 font-bold uppercase tracking-wide">
                        {getCategoryLabel(item.category, lang)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="text-slate-700 dark:text-slate-300 font-semibold">{item.state}</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-emerald-700 dark:text-emerald-400 font-semibold">{item.level}</span>
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleSave(item.id)}
                      aria-label={isSaved ? 'Remove saved admission' : 'Save admission'}
                      className={`p-1.5 rounded-md border transition-colors cursor-pointer shrink-0 ${
                        isSaved
                          ? 'bg-amber-50 dark:bg-amber-950/50 border-amber-400 text-amber-600 dark:text-amber-300'
                          : 'border-slate-200 dark:border-[#243554] text-slate-400 hover:text-slate-700 dark:hover:text-white'
                      }`}
                    >
                      <Bookmark className={`w-3.5 h-3.5 ${isSaved ? 'fill-current' : ''}`} />
                    </button>
                  </div>

                  {/* Title & Conducting Authority */}
                  <div>
                    <h2 className="text-base font-bold text-slate-900 dark:text-white leading-snug">
                      <button
                        type="button"
                        onClick={() => setDetailExam(item)}
                        className="text-left hover:text-[#0f295c] dark:hover:text-blue-300 transition-colors cursor-pointer"
                      >
                        {lang === 'hi' ? item.nameHi : item.nameEn}
                      </button>
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-1.5">
                      <Building2 className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{item.conductingBody}</span>
                    </p>
                  </div>

                  {/* Key Facts Table */}
                  <div className="rounded-lg bg-slate-50 dark:bg-[#091222] border border-slate-200/80 dark:border-[#1c2b47] divide-y divide-slate-200/70 dark:divide-[#16233a] text-xs">
                    <div className="px-3 py-2 flex items-start justify-between gap-3">
                      <span className="text-slate-500 dark:text-slate-400 shrink-0 font-medium">
                        {lang === 'hi' ? 'प्रमुख कोर्स' : 'Courses'}
                      </span>
                      <span className="font-semibold text-slate-800 dark:text-slate-200 text-right">
                        {item.coursesCovered}
                      </span>
                    </div>
                    <div className="px-3 py-2 flex items-start justify-between gap-3">
                      <span className="text-slate-500 dark:text-slate-400 shrink-0 font-medium">
                        {lang === 'hi' ? 'आवेदन व परीक्षा' : 'Form & Exam'}
                      </span>
                      <span className="font-semibold text-amber-700 dark:text-amber-300 text-right">
                        {item.applicationWindow} · {item.examSchedule}
                      </span>
                    </div>
                    <div className="px-3 py-2 flex items-start justify-between gap-3">
                      <span className="text-slate-500 dark:text-slate-400 shrink-0 font-medium">
                        {lang === 'hi' ? 'आवेदन शुल्क' : 'Form Fee'}
                      </span>
                      <span className="font-semibold text-emerald-700 dark:text-emerald-400 text-right">
                        {item.feeSummary}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Action Footer: View Details + Apply Online + Official Syllabus PDF */}
                <div className="px-4 py-3 sm:px-5 bg-slate-50/70 dark:bg-[#091222] border-t border-slate-200 dark:border-[#1c2b47] flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate max-w-[130px]">
                    {host}
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5 ml-auto">
                    <button
                      type="button"
                      onClick={() => setDetailExam(item)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-[#243554] bg-white dark:bg-[#0d1626] text-slate-800 dark:text-slate-200 hover:border-blue-600 text-xs font-semibold cursor-pointer"
                    >
                      <FileText className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
                      <span>{lang === 'hi' ? 'विवरण' : 'Details'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setSyllabusExam(item)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#163570] hover:bg-[#0f295c] text-white text-xs font-semibold cursor-pointer transition-colors"
                    >
                      <BookOpenCheck className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                      <span>{lang === 'hi' ? 'सिलेबस' : 'Syllabus'}</span>
                    </button>

                    <a
                      href={sanitizeExternalUrl(item.applyUrl)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors"
                    >
                      <span>{lang === 'hi' ? 'Apply Online' : 'Apply Online'}</span>
                      <ExternalLink className="w-3 h-3 shrink-0" />
                    </a>

                    <FormFillButton
                      lang={lang}
                      name={item.nameEn}
                      slug={item.id}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition-colors"
                    />
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      )}

      {/* Admission Detail Modal */}
      {detailExam && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5"
          role="dialog"
          aria-modal="true"
          onClick={() => setDetailExam(null)}
        >
          <div
            className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white dark:bg-[#0c1424] border border-slate-200 dark:border-[#1c2b47] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 z-10 bg-[#0f295c] dark:bg-[#091c40] text-white px-5 py-4 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-blue-200">
                  {getCategoryLabel(detailExam.category, lang)} · {detailExam.state}
                </p>
                <h2 className="text-base sm:text-lg font-bold leading-snug mt-0.5">
                  {lang === 'hi' ? detailExam.nameHi : detailExam.nameEn}
                </h2>
                <p className="text-xs text-blue-100/80 mt-0.5">{detailExam.conductingBody}</p>
              </div>
              <button
                type="button"
                onClick={() => setDetailExam(null)}
                aria-label="Close admission details"
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Key Dates & Fee Strip */}
            <div className="grid sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 dark:divide-[#1c2b47] bg-slate-50 dark:bg-[#091222] border-b border-slate-200 dark:border-[#1c2b47] text-xs">
              <div className="p-4 space-y-2">
                <div className="flex items-start gap-2">
                  <Calendar className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="text-slate-500 dark:text-slate-400 block">
                      {lang === 'hi' ? 'आवेदन व परीक्षा शेड्यूल' : 'Application & Exam Schedule'}
                    </span>
                    <span className="font-bold text-slate-900 dark:text-white">
                      {detailExam.applicationWindow} · {detailExam.examSchedule}
                    </span>
                  </div>
                </div>
              </div>
              <div className="p-4 space-y-2">
                <div className="flex items-start gap-2">
                  <IndianRupee className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="text-slate-500 dark:text-slate-400 block">
                      {lang === 'hi' ? 'आवेदन शुल्क (Application Fee)' : 'Application Fee'}
                    </span>
                    <span className="font-bold text-emerald-700 dark:text-emerald-400">
                      {detailExam.feeSummary}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* IMPORTANT OFFICIAL LINKS — Placed Directly Below Dates & Fee */}
            <div className="border-b border-slate-200 dark:border-[#1c2b47]">
              <div className="px-5 py-2.5 bg-[#0f4c3a] dark:bg-[#0b3a2c] text-white text-xs sm:text-sm font-bold">
                {lang === 'hi'
                  ? 'महत्वपूर्ण आधिकारिक लिंक (Important Official Links)'
                  : 'Important Official Links — Direct Registration & Syllabus PDF'}
              </div>
              <div className="p-5 flex flex-wrap items-center gap-2.5 bg-emerald-50/30 dark:bg-emerald-950/10">
                <a
                  href={sanitizeExternalUrl(detailExam.applyUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-bold transition-colors"
                >
                  <LogIn className="w-4 h-4 shrink-0" />
                  <span>{lang === 'hi' ? 'Apply Online / Registration' : 'Apply Online / Registration'}</span>
                  <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                </a>

                <FormFillButton
                  lang={lang}
                  name={detailExam.nameEn}
                  slug={detailExam.id}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs sm:text-sm font-bold transition-colors"
                />

                <button
                  type="button"
                  onClick={() => {
                    const chosen = detailExam;
                    setDetailExam(null);
                    setSyllabusExam(chosen);
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#163570] hover:bg-[#0f295c] text-white text-xs sm:text-sm font-bold cursor-pointer transition-colors"
                >
                  <BookOpenCheck className="w-4 h-4 text-emerald-300 shrink-0" />
                  <span>{lang === 'hi' ? 'आधिकारिक सिलेबस PDF देखें' : 'Official Syllabus & Pattern PDF'}</span>
                </button>

                <a
                  href={sanitizeExternalUrl(detailExam.officialPortalUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-600 text-white text-xs sm:text-sm font-bold transition-colors"
                >
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span>{lang === 'hi' ? 'आधिकारिक वेबसाइट' : 'Official Portal'}</span>
                  <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                </a>
              </div>
            </div>

            {/* Complete Eligibility, Courses & Exam Pattern */}
            <div className="p-5 space-y-4 text-sm text-slate-700 dark:text-slate-300">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#0f295c] dark:text-blue-300 mb-1">
                  {lang === 'hi' ? 'शामिल कोर्स एवं संस्थान (Courses Covered)' : 'Courses & Institutions Covered'}
                </h3>
                <p>{detailExam.coursesCovered}</p>
              </div>
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#0f295c] dark:text-blue-300 mb-1">
                  {lang === 'hi' ? 'योग्यता (Eligibility Criteria)' : 'Eligibility Criteria'}
                </h3>
                <p>{detailExam.eligibilitySummary}</p>
              </div>
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#0f295c] dark:text-blue-300 mb-1">
                  {lang === 'hi' ? 'परीक्षा पैटर्न / चयन प्रक्रिया' : 'Exam Pattern / Selection Mode'}
                </h3>
                <p>{detailExam.examPatternSummary}</p>
              </div>
              <div className="pt-3 border-t border-slate-200 dark:border-[#1c2b47] flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>
                  {lang === 'hi'
                    ? 'फॉर्म भरने से पहले आधिकारिक वेबसाइट पर Information Bulletin / Prospectus अवश्य पढ़ें।'
                    : 'Always verify exact dates and eligibility in the official Information Bulletin before applying.'}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Live Official Syllabus PDF & Pattern Modal */}
      <SyllabusModal
        target={
          syllabusExam
            ? {
                itemId: syllabusExam.id,
                title: lang === 'hi' ? syllabusExam.nameHi : syllabusExam.nameEn,
                englishTitle: syllabusExam.nameEn,
                department: syllabusExam.conductingBody,
                state: syllabusExam.state,
                portalUrl: syllabusExam.officialPortalUrl || syllabusExam.applyUrl,
                sectorOrCategory: `${syllabusExam.category} ${syllabusExam.coursesCovered}`,
                selectionText: syllabusExam.examPatternSummary,
                qualificationText: syllabusExam.eligibilitySummary,
                isPermanent: false,
                mode: 'admission',
              }
            : null
        }
        lang={lang}
        onClose={() => setSyllabusExam(null)}
      />
    </div>
  );
}
