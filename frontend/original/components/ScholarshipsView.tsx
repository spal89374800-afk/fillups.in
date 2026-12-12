import React, { useMemo, useState } from 'react';
import {
  GraduationCap,
  Search,
  MapPin,
  IndianRupee,
  ExternalLink,
  Bookmark,
  CheckCircle2,
  X,
  RotateCcw,
  ShieldCheck,
  Calendar,
  FileCheck2,
  LayoutGrid,
  TableProperties,
  Building2,
  Users,
  BookOpen,
  LogIn,
  Landmark,
  Award,
  Briefcase,
} from 'lucide-react';
import type { LanguageMode } from '../types/job';
import {
  ALL_INDIA_SCHOLARSHIPS,
  SCHOLARSHIP_STATES_UTS,
  type ScholarshipCategoryTag,
  type ScholarshipItem,
  type ScholarshipLevelTag,
  type ScholarshipScope,
} from '../data/scholarships';
import { sanitizeExternalUrl } from '../utils/jobHelpers';
import { FormFillButton } from './FormFillButton';

interface ScholarshipsViewProps {
  lang: LanguageMode;
}

const SAVED_SCHOLARSHIPS_KEY = 'fillupo_saved_scholarships_v1';

const CATEGORY_OPTIONS: Array<'All' | ScholarshipCategoryTag> = [
  'All',
  'SC',
  'ST',
  'OBC / EBC',
  'General / EWS',
  'Minority',
  'Girls / Women',
  'PwD / Divyang',
  'Defence / CAPF / RPF',
];

const LEVEL_OPTIONS: Array<'All' | ScholarshipLevelTag> = [
  'All',
  'Pre-Matric (Class 1–10)',
  'Class 11–12',
  'UG / Diploma / ITI',
  'Engineering / Medical / Prof.',
  'PG / PhD / Research',
  'Study Abroad',
];

const INCOME_OPTIONS: Array<{ id: string; en: string; hi: string }> = [
  { id: 'any', en: 'Any Family Income', hi: 'कोई भी पारिवारिक आय' },
  { id: '2.5', en: 'Income ≤ ₹2.5 Lakh/yr', hi: 'आय ₹2.5 लाख तक' },
  { id: '6', en: 'Income ≤ ₹6 Lakh/yr', hi: 'आय ₹6 लाख तक' },
  { id: '8', en: 'Income ≤ ₹8 Lakh/yr', hi: 'आय ₹8 लाख तक' },
  { id: 'no-limit', en: 'No Income Limit (Merit)', hi: 'बिना आय सीमा (मेरिट)' },
];

const SCOPE_TABS: Array<{
  id: 'all' | ScholarshipScope | 'saved';
  en: string;
  hi: string;
}> = [
  { id: 'all', en: 'All Scholarships', hi: 'सभी छात्रवृत्तियाँ' },
  { id: 'central-nsp', en: 'Central Govt & NSP', hi: 'केंद्र सरकार / NSP' },
  { id: 'state-ut', en: 'All 28 States & 8 UTs', hi: 'सभी 28 राज्य व 8 UT' },
  { id: 'merit-fellowship', en: 'AICTE / UGC / Merit', hi: 'AICTE / UGC / मेरिट' },
  { id: 'private-csr', en: 'Corporate / CSR / PSU', hi: 'प्राइवेट / CSR / PSU' },
  { id: 'saved', en: 'Saved Shortlist', hi: 'सेव की गई' },
];

function extractHost(url: string): string {
  try {
    return new URL(sanitizeExternalUrl(url)).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

function getScopeLabel(scope: ScholarshipScope, lang: LanguageMode): string {
  if (scope === 'central-nsp') return lang === 'hi' ? 'केंद्र सरकार / NSP' : 'Central Govt / NSP';
  if (scope === 'state-ut') return lang === 'hi' ? 'राज्य / UT पोर्टल' : 'State / UT Portal';
  if (scope === 'merit-fellowship') return lang === 'hi' ? 'AICTE / UGC / मेरिट' : 'AICTE / UGC / Merit';
  return lang === 'hi' ? 'CSR / PSU / फाउंडेशन' : 'CSR / PSU / Foundation';
}

export function ScholarshipsView({ lang }: ScholarshipsViewProps) {
  const [scopeTab, setScopeTab] = useState<'all' | ScholarshipScope | 'saved'>('all');
  const [stateFilter, setStateFilter] = useState<string>('All India');
  const [stateOnlyMode, setStateOnlyMode] = useState<boolean>(false);
  const [categoryFilter, setCategoryFilter] = useState<'All' | ScholarshipCategoryTag>('All');
  const [levelFilter, setLevelFilter] = useState<'All' | ScholarshipLevelTag>('All');
  const [incomeFilter, setIncomeFilter] = useState<string>('any');
  const [query, setQuery] = useState<string>('');
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');
  const [selectedScholarship, setSelectedScholarship] = useState<ScholarshipItem | null>(null);
  const [checkedDocs, setCheckedDocs] = useState<Record<string, boolean>>({});

  const [savedIds, setSavedIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(SAVED_SCHOLARSHIPS_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const toggleSave = (id: string) => {
    setSavedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [id, ...prev];
      try {
        localStorage.setItem(SAVED_SCHOLARSHIPS_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  const scopeCounts = useMemo(() => {
    return {
      all: ALL_INDIA_SCHOLARSHIPS.length,
      'central-nsp': ALL_INDIA_SCHOLARSHIPS.filter((s) => s.scope === 'central-nsp').length,
      'state-ut': ALL_INDIA_SCHOLARSHIPS.filter((s) => s.scope === 'state-ut').length,
      'merit-fellowship': ALL_INDIA_SCHOLARSHIPS.filter((s) => s.scope === 'merit-fellowship').length,
      'private-csr': ALL_INDIA_SCHOLARSHIPS.filter((s) => s.scope === 'private-csr').length,
      saved: savedIds.length,
    };
  }, [savedIds.length]);

  const filteredScholarships = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ALL_INDIA_SCHOLARSHIPS.filter((item) => {
      if (scopeTab === 'saved') {
        if (!savedIds.includes(item.id)) return false;
      } else if (scopeTab !== 'all' && item.scope !== scopeTab) {
        return false;
      }

      if (stateFilter !== 'All India') {
        if (stateOnlyMode) {
          if (item.state !== stateFilter) return false;
        } else {
          // Show schemes specifically for the chosen state PLUS All-India schemes open to that state
          if (item.state !== stateFilter && item.state !== 'All India') return false;
        }
      }

      if (categoryFilter !== 'All') {
        const matchesCat =
          item.categories.includes(categoryFilter) ||
          item.categories.includes('All Categories');
        if (!matchesCat) return false;
      }

      if (levelFilter !== 'All' && !item.levels.includes(levelFilter)) {
        return false;
      }

      if (incomeFilter === 'no-limit') {
        if (item.incomeCapLakh !== null) return false;
      } else if (incomeFilter !== 'any') {
        const userIncome = Number(incomeFilter);
        // Student with income <= userIncome is eligible if scheme has no cap or cap >= userIncome
        if (item.incomeCapLakh !== null && item.incomeCapLakh < userIncome) {
          return false;
        }
      }

      if (!q) return true;
      const haystack = [
        item.nameEn,
        item.nameHi,
        item.provider,
        item.portalName,
        item.state,
        item.amountSummary,
        item.eligibilitySummary,
        item.categories.join(' '),
        item.levels.join(' '),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [scopeTab, savedIds, stateFilter, stateOnlyMode, categoryFilter, levelFilter, incomeFilter, query]);

  const hasFilters = Boolean(
    scopeTab !== 'all' ||
      stateFilter !== 'All India' ||
      stateOnlyMode ||
      categoryFilter !== 'All' ||
      levelFilter !== 'All' ||
      incomeFilter !== 'any' ||
      query.trim()
  );

  const resetAll = () => {
    setScopeTab('all');
    setStateFilter('All India');
    setStateOnlyMode(false);
    setCategoryFilter('All');
    setLevelFilter('All');
    setIncomeFilter('any');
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
                <GraduationCap className="w-4 h-4 text-emerald-300 shrink-0" />
                <span>
                  {lang === 'hi'
                    ? 'अखिल भारतीय छात्रवृत्ति पोर्टल · केंद्र + सभी 28 राज्य व 8 UT + CSR'
                    : 'All-India Official Scholarships Hub · Central + 28 States & 8 UTs + CSR'}
                </span>
              </p>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight leading-tight text-white">
                {lang === 'hi'
                  ? 'सभी सरकारी व प्राइवेट छात्रवृत्तियाँ 2026–27 (All-India Scholarships)'
                  : 'All-India Govt & Private Scholarships 2026–27 — Complete Directory'}
              </h1>
              <p className="text-xs sm:text-sm text-blue-100/90 mt-2 leading-relaxed">
                {lang === 'hi'
                  ? 'NSP (केंद्र सरकार), सभी 28 राज्यों व 8 केंद्र शासित प्रदेशों (UP, बिहार, MP, राजस्थान, महाराष्ट्र, बंगाल, गुजरात, कर्नाटक, तमिलनाडु आदि), AICTE/UGC/DST/CSIR फेलोशिप और टॉप CSR छात्रवृत्तियों के सीधे आधिकारिक Apply / Login लिंक एक ही जगह।'
                  : 'Every verified Indian scholarship in one place — National Scholarship Portal (NSP), all 28 States & 8 UTs portals, AICTE/UGC/DST/CSIR fellowships, and top Corporate CSR & PSU schemes with direct official registration links.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <a
                href="https://scholarships.gov.in/Students"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-bold transition-colors whitespace-nowrap"
              >
                <LogIn className="w-4 h-4 shrink-0" />
                <span>{lang === 'hi' ? 'NSP OTR / स्टूडेंट लॉगिन' : 'NSP OTR / Student Login'}</span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              </a>
            </div>
          </div>
        </div>

        {/* 4-Box Institutional Fact Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 divide-x divide-slate-200 dark:divide-[#1c2b47] bg-slate-50/90 dark:bg-[#091222]">
          <div className="px-4 py-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              {lang === 'hi' ? 'कुल छात्रवृत्ति योजनाएं' : 'Total Schemes Covered'}
            </p>
            <p className="text-base sm:text-lg font-bold text-[#0f295c] dark:text-white mt-0.5 tabular-nums">
              {ALL_INDIA_SCHOLARSHIPS.length}+ {lang === 'hi' ? 'सत्यापित योजनाएं' : 'Verified Schemes'}
            </p>
          </div>
          <div className="px-4 py-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              {lang === 'hi' ? 'राज्य व केंद्र शासित कवरेज' : 'National Coverage'}
            </p>
            <p className="text-base sm:text-lg font-bold text-emerald-700 dark:text-emerald-400 mt-0.5 tabular-nums">
              {lang === 'hi' ? '28 राज्य + 8 UT (100%)' : '28 States + 8 UTs (100%)'}
            </p>
          </div>
          <div className="px-4 py-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              {lang === 'hi' ? 'शिक्षा स्तर' : 'Education Coverage'}
            </p>
            <p className="text-base sm:text-lg font-bold text-blue-700 dark:text-blue-400 mt-0.5">
              {lang === 'hi' ? 'कक्षा 1 से PhD व विदेश' : 'Class 1 to PhD & Abroad'}
            </p>
          </div>
          <div className="px-4 py-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              {lang === 'hi' ? 'आवेदन पोर्टल' : 'Application Portals'}
            </p>
            <p className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100 mt-0.5">
              {lang === 'hi' ? '100% सीधा आधिकारिक लिंक' : 'Direct Official Portals'}
            </p>
          </div>
        </div>
      </section>

      {/* Scope Tabs */}
      <section className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {SCOPE_TABS.map((tab) => {
            const active = scopeTab === tab.id;
            const count = scopeCounts[tab.id];
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setScopeTab(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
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

        {/* View Toggle (Cards vs Sarkari-Result Table) */}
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

      {/* Interactive "Find My Eligible Scholarships" Filter Panel */}
      <section className="rounded-xl border border-slate-200 dark:border-[#1c2b47] bg-white dark:bg-[#0c1424] overflow-hidden">
        <div className="px-4 py-2.5 bg-[#163570] dark:bg-[#10254f] text-white flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs sm:text-sm font-bold">
            <Search className="w-4 h-4 text-emerald-300 shrink-0" />
            <span>
              {lang === 'hi'
                ? 'अपनी पात्र छात्रवृत्ति खोजें (State, Category, Class व Income चुनें)'
                : 'Find My Eligible Scholarships (Filter by State, Category, Class & Income)'}
            </span>
          </div>
          {hasFilters && (
            <button
              type="button"
              onClick={resetAll}
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-200 hover:text-white cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{lang === 'hi' ? 'फ़िल्टर रीसेट करें' : 'Reset Filters'}</span>
            </button>
          )}
        </div>

        <div className="p-4 space-y-3">
          <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {/* Search Input */}
            <div className="relative sm:col-span-2 lg:col-span-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={
                  lang === 'hi'
                    ? 'नाम खोजें (UP, NSP, NMMS, Reliance...)'
                    : 'Search (UP, Bihar, NSP, NMMS...)'
                }
                className="w-full pl-9 pr-3 py-2 rounded-lg bg-slate-50 dark:bg-[#091222] border border-slate-300 dark:border-[#243554] text-xs sm:text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-blue-600"
              />
            </div>

            {/* State / UT Filter */}
            <div className="relative">
              <MapPin className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                aria-label="Filter by State or UT"
                value={stateFilter}
                onChange={(e) => {
                  setStateFilter(e.target.value);
                  if (e.target.value === 'All India') setStateOnlyMode(false);
                }}
                className="w-full pl-8 pr-3 py-2 rounded-lg bg-slate-50 dark:bg-[#091222] border border-slate-300 dark:border-[#243554] text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:border-blue-600 cursor-pointer"
              >
                {SCHOLARSHIP_STATES_UTS.map((st) => (
                  <option key={st} value={st}>
                    {st === 'All India'
                      ? lang === 'hi'
                        ? 'सभी राज्य / All India'
                        : 'All States & UTs (India)'
                      : st}
                  </option>
                ))}
              </select>
            </div>

            {/* Category Filter */}
            <div className="relative">
              <Users className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                aria-label="Filter by Student Category"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value as 'All' | ScholarshipCategoryTag)}
                className="w-full pl-8 pr-3 py-2 rounded-lg bg-slate-50 dark:bg-[#091222] border border-slate-300 dark:border-[#243554] text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:border-blue-600 cursor-pointer"
              >
                {CATEGORY_OPTIONS.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat === 'All' ? (lang === 'hi' ? 'सभी वर्ग (Category)' : 'All Categories') : cat}
                  </option>
                ))}
              </select>
            </div>

            {/* Education Level Filter */}
            <div className="relative">
              <BookOpen className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                aria-label="Filter by Education Level"
                value={levelFilter}
                onChange={(e) => setLevelFilter(e.target.value as 'All' | ScholarshipLevelTag)}
                className="w-full pl-8 pr-3 py-2 rounded-lg bg-slate-50 dark:bg-[#091222] border border-slate-300 dark:border-[#243554] text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:border-blue-600 cursor-pointer"
              >
                {LEVEL_OPTIONS.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl === 'All' ? (lang === 'hi' ? 'सभी कक्षा / कोर्स' : 'All Education Levels') : lvl}
                  </option>
                ))}
              </select>
            </div>

            {/* Income Filter */}
            <div className="relative">
              <IndianRupee className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                aria-label="Filter by Annual Family Income"
                value={incomeFilter}
                onChange={(e) => setIncomeFilter(e.target.value)}
                className="w-full pl-8 pr-3 py-2 rounded-lg bg-slate-50 dark:bg-[#091222] border border-slate-300 dark:border-[#243554] text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:border-blue-600 cursor-pointer"
              >
                {INCOME_OPTIONS.map((inc) => (
                  <option key={inc.id} value={inc.id}>
                    {lang === 'hi' ? inc.hi : inc.en}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Results Summary + State-only toggle */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-slate-600 dark:text-slate-400">
            <span className="font-medium tabular-nums">
              {lang === 'hi'
                ? `${filteredScholarships.length} छात्रवृत्तियाँ मिलीं (कुल ${ALL_INDIA_SCHOLARSHIPS.length} में से)`
                : `Showing ${filteredScholarships.length} of ${ALL_INDIA_SCHOLARSHIPS.length} verified scholarships`}
            </span>

            {stateFilter !== 'All India' && (
              <label className="inline-flex items-center gap-2 cursor-pointer text-slate-700 dark:text-slate-300 font-medium">
                <input
                  type="checkbox"
                  checked={stateOnlyMode}
                  onChange={(e) => setStateOnlyMode(e.target.checked)}
                  className="rounded border-slate-300 text-blue-700 focus:ring-blue-600"
                />
                <span>
                  {lang === 'hi'
                    ? `सिर्फ ${stateFilter} की राज्य योजनाएं दिखाएं (केंद्र/CSR छुपाएं)`
                    : `Show ${stateFilter} state schemes only (hide All-India)`}
                </span>
              </label>
            )}
          </div>
        </div>
      </section>

      {/* Scholarships Listing: Cards OR Institutional Zebra-Striped Table */}
      {filteredScholarships.length === 0 ? (
        <div className="rounded-xl border border-slate-200 dark:border-[#1c2b47] bg-white dark:bg-[#0c1424] p-10 text-center space-y-3">
          <GraduationCap className="w-9 h-9 text-slate-400 mx-auto" />
          <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
            {lang === 'hi'
              ? 'आपके चुने गए फ़िल्टर के अनुसार कोई छात्रवृत्ति नहीं मिली।'
              : 'No scholarships matched your current filters.'}
          </p>
          <button
            type="button"
            onClick={resetAll}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0f295c] hover:bg-[#163570] text-white text-xs font-semibold cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{lang === 'hi' ? 'सभी छात्रवृत्तियाँ दिखाएं' : 'Show All Scholarships'}</span>
          </button>
        </div>
      ) : viewMode === 'table' ? (
        <section className="rounded-xl border border-slate-200 dark:border-[#1c2b47] bg-white dark:bg-[#0c1424] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="bg-[#163570] dark:bg-[#10254f] text-white">
                  <th className="px-4 py-3 font-semibold">{lang === 'hi' ? 'छात्रवृत्ति का नाम व विभाग' : 'Scholarship & Ministry / Board'}</th>
                  <th className="px-4 py-3 font-semibold">{lang === 'hi' ? 'राज्य / वर्ग' : 'State & Category'}</th>
                  <th className="px-4 py-3 font-semibold">{lang === 'hi' ? 'राशि / लाभ' : 'Amount / Benefit'}</th>
                  <th className="px-4 py-3 font-semibold">{lang === 'hi' ? 'आय सीमा' : 'Income Limit'}</th>
                  <th className="px-4 py-3 font-semibold text-right">{lang === 'hi' ? 'सीधा आवेदन' : 'Official Action'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-[#1c2b47]">
                {filteredScholarships.map((item, idx) => (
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
                        onClick={() => setSelectedScholarship(item)}
                        className="text-left font-bold text-[#0f295c] dark:text-blue-300 hover:underline cursor-pointer"
                      >
                        {lang === 'hi' ? item.nameHi : item.nameEn}
                      </button>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        {item.provider}
                      </div>
                    </td>
                    <td className="px-4 py-3 align-top whitespace-nowrap">
                      <div className="font-semibold text-slate-800 dark:text-slate-200">{item.state}</div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        {item.categories.slice(0, 3).join(', ')}
                      </div>
                    </td>
                    <td className="px-4 py-3 align-top text-emerald-700 dark:text-emerald-400 font-semibold max-w-xs">
                      {item.amountSummary}
                    </td>
                    <td className="px-4 py-3 align-top text-slate-700 dark:text-slate-300 whitespace-nowrap">
                      {item.incomeLimit}
                    </td>
                    <td className="px-4 py-3 align-top text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSelectedScholarship(item)}
                          className="px-2.5 py-1.5 rounded-md border border-blue-700/40 text-blue-700 dark:text-blue-300 text-xs font-semibold hover:bg-blue-50 dark:hover:bg-blue-950/40 cursor-pointer"
                        >
                          {lang === 'hi' ? 'विवरण' : 'Details'}
                        </button>
                        <a
                          href={sanitizeExternalUrl(item.applyUrl)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
                        >
                          <span>{lang === 'hi' ? 'Apply' : 'Apply'}</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                        <FormFillButton
                          lang={lang}
                          name={item.nameEn}
                          slug={item.id}
                          compact
                        />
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
          {filteredScholarships.map((item) => {
            const isSaved = savedIds.includes(item.id);
            const host = extractHost(item.applyUrl);
            return (
              <article
                key={item.id}
                className="rounded-xl border border-slate-200 dark:border-[#1c2b47] bg-white dark:bg-[#0c1424] hover:border-blue-600/60 transition-colors flex flex-col justify-between overflow-hidden"
              >
                <div className="p-4 sm:p-5 space-y-3">
                  {/* Top Metadata Strip (Zero-pill clean institutional text) */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="text-[11px] font-semibold flex flex-wrap items-center gap-x-2 gap-y-0.5 text-slate-500 dark:text-slate-400">
                      <span className="text-[#0f295c] dark:text-blue-300 font-bold uppercase tracking-wide">
                        {getScopeLabel(item.scope, lang)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="text-slate-700 dark:text-slate-300 font-semibold">{item.state}</span>
                      {item.isOtrBased && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-emerald-700 dark:text-emerald-400 font-semibold">NSP OTR</span>
                        </>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleSave(item.id)}
                      aria-label={isSaved ? 'Remove from saved scholarships' : 'Save scholarship'}
                      className={`p-1.5 rounded-md border transition-colors cursor-pointer shrink-0 ${
                        isSaved
                          ? 'bg-amber-50 dark:bg-amber-950/50 border-amber-400 text-amber-600 dark:text-amber-300'
                          : 'border-slate-200 dark:border-[#243554] text-slate-400 hover:text-slate-700 dark:hover:text-white'
                      }`}
                    >
                      <Bookmark className={`w-3.5 h-3.5 ${isSaved ? 'fill-current' : ''}`} />
                    </button>
                  </div>

                  {/* Title & Provider */}
                  <div>
                    <h2 className="text-base font-bold text-slate-900 dark:text-white leading-snug">
                      <button
                        type="button"
                        onClick={() => setSelectedScholarship(item)}
                        className="text-left hover:text-[#0f295c] dark:hover:text-blue-300 transition-colors cursor-pointer"
                      >
                        {lang === 'hi' ? item.nameHi : item.nameEn}
                      </button>
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-1.5">
                      <Building2 className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{item.provider}</span>
                    </p>
                  </div>

                  {/* Key Structured Facts Box */}
                  <div className="rounded-lg bg-slate-50 dark:bg-[#091222] border border-slate-200/80 dark:border-[#1c2b47] divide-y divide-slate-200/70 dark:divide-[#16233a] text-xs">
                    <div className="px-3 py-2 flex items-start justify-between gap-3">
                      <span className="text-slate-500 dark:text-slate-400 shrink-0 font-medium">
                        {lang === 'hi' ? 'छात्रवृत्ति राशि' : 'Benefit / Amount'}
                      </span>
                      <span className="font-bold text-emerald-700 dark:text-emerald-400 text-right">
                        {item.amountSummary}
                      </span>
                    </div>
                    <div className="px-3 py-2 flex items-start justify-between gap-3">
                      <span className="text-slate-500 dark:text-slate-400 shrink-0 font-medium">
                        {lang === 'hi' ? 'आय सीमा' : 'Income Limit'}
                      </span>
                      <span className="font-semibold text-slate-800 dark:text-slate-200 text-right">
                        {item.incomeLimit}
                      </span>
                    </div>
                    <div className="px-3 py-2 flex items-start justify-between gap-3">
                      <span className="text-slate-500 dark:text-slate-400 shrink-0 font-medium">
                        {lang === 'hi' ? 'पात्र वर्ग व स्तर' : 'Category & Level'}
                      </span>
                      <span className="text-slate-700 dark:text-slate-300 text-right">
                        {item.categories.slice(0, 3).join(', ')} · {item.levels.slice(0, 2).join(', ')}
                      </span>
                    </div>
                    <div className="px-3 py-2 flex items-start justify-between gap-3">
                      <span className="text-slate-500 dark:text-slate-400 shrink-0 font-medium">
                        {lang === 'hi' ? 'आवेदन समय' : 'Window'}
                      </span>
                      <span className="text-slate-700 dark:text-slate-300 text-right">
                        {item.applicationWindow}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Action Footer — Institutional Emerald Apply + Royal Blue Details */}
                <div className="px-4 py-3 sm:px-5 bg-slate-50/70 dark:bg-[#091222] border-t border-slate-200 dark:border-[#1c2b47] flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate max-w-[170px]">
                    {host}
                  </span>
                  <div className="flex items-center gap-2 ml-auto">
                    <button
                      type="button"
                      onClick={() => setSelectedScholarship(item)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-600 text-white text-xs font-semibold transition-colors cursor-pointer"
                    >
                      <FileCheck2 className="w-3.5 h-3.5 shrink-0" />
                      <span>{lang === 'hi' ? 'पात्रता व दस्तावेज' : 'Eligibility & Docs'}</span>
                    </button>
                    <a
                      href={sanitizeExternalUrl(item.applyUrl)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors"
                    >
                      <span>{lang === 'hi' ? 'Apply Online' : 'Apply Online'}</span>
                      <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                    </a>
                    <FormFillButton
                      lang={lang}
                      name={item.nameEn}
                      slug={item.id}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition-colors"
                    />
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      )}

      {/* Essential Student Readiness Strip (NSP OTR & Aadhaar NPCI DBT) */}
      <section className="rounded-xl border border-slate-200 dark:border-[#1c2b47] bg-white dark:bg-[#0c1424] overflow-hidden">
        <div className="px-5 py-3 bg-[#163570] dark:bg-[#10254f] text-white flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-300 shrink-0" />
          <h2 className="text-sm font-bold">
            {lang === 'hi'
              ? 'छात्रवृत्ति फॉर्म रिजेक्ट होने से कैसे बचाएं? (जरूरी 4 नियम)'
              : 'Mandatory 4-Point Scholarship Readiness Checklist (Avoid Rejection)'}
          </h2>
        </div>
        <div className="p-5 grid sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-[#091222] border border-slate-200 dark:border-[#1c2b47]">
            <div className="font-bold text-[#0f295c] dark:text-blue-300 flex items-center gap-1.5 mb-1">
              <Landmark className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>1. Aadhaar NPCI / DBT Seeding</span>
            </div>
            <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
              {lang === 'hi'
                ? 'सरकारी छात्रवृत्ति का पैसा सीधे Aadhaar-Seeded (NPCI Mapped) बैंक खाते में आता है। बैंक या myAadhaar पर DBT स्टेटस जरूर जांचें।'
                : 'All NSP & State scholarships transfer via Aadhaar-based DBT. Verify NPCI Bank Seeding status before submitting.'}
            </p>
          </div>
          <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-[#091222] border border-slate-200 dark:border-[#1c2b47]">
            <div className="font-bold text-[#0f295c] dark:text-blue-300 flex items-center gap-1.5 mb-1">
              <Award className="w-4 h-4 text-blue-600 shrink-0" />
              <span>2. NSP OTR (One Time Registration)</span>
            </div>
            <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
              {lang === 'hi'
                ? 'केंद्र सरकार की सभी NSP छात्रवृत्तियों के लिए 14-अंकों का NSP OTR और Aadhaar Face Auth अनिवार्य है।'
                : 'A 14-digit NSP OTR with Aadhaar Face Authentication is mandatory for all Central & NSP State schemes.'}
            </p>
          </div>
          <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-[#091222] border border-slate-200 dark:border-[#1c2b47]">
            <div className="font-bold text-[#0f295c] dark:text-blue-300 flex items-center gap-1.5 mb-1">
              <FileCheck2 className="w-4 h-4 text-amber-600 shrink-0" />
              <span>3. Fresh Income & Caste Cert.</span>
            </div>
            <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
              {lang === 'hi'
                ? 'आय प्रमाण पत्र (Income Certificate) 3 वर्ष से पुराना न हो और तहसीलदार/e-District से ऑनलाइन सत्यापित होना चाहिए।'
                : 'Ensure your Income, Caste & Domicile certificates are digitally verifiable on your State e-District portal.'}
            </p>
          </div>
          <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-[#091222] border border-slate-200 dark:border-[#1c2b47]">
            <div className="font-bold text-[#0f295c] dark:text-blue-300 flex items-center gap-1.5 mb-1">
              <Briefcase className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>4. Institute Hard Copy / Verification</span>
            </div>
            <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
              {lang === 'hi'
                ? 'फाइनल सबमिट के बाद प्रिंटआउट और दस्तावेज अपने स्कूल/कॉलेज के नोडल ऑफिसर के पास समय से जमा कर वेरिफाई कराएं।'
                : 'Submit the printed application to your school/college Nodal Officer for Level-1 institute verification before deadline.'}
            </p>
          </div>
        </div>
      </section>

      {/* Full Institutional Scholarship Detail Modal */}
      {selectedScholarship && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5"
          role="dialog"
          aria-modal="true"
          onClick={() => setSelectedScholarship(null)}
        >
          <div
            className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white dark:bg-[#0c1424] border border-slate-200 dark:border-[#1c2b47] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Deep Royal Navy Header */}
            <div className="sticky top-0 z-10 bg-[#0f295c] dark:bg-[#091c40] text-white px-5 py-4 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-blue-200">
                  {getScopeLabel(selectedScholarship.scope, lang)} · {selectedScholarship.state}
                </p>
                <h2 className="text-base sm:text-lg font-bold leading-snug mt-0.5">
                  {lang === 'hi' ? selectedScholarship.nameHi : selectedScholarship.nameEn}
                </h2>
                <p className="text-xs text-blue-100/80 mt-0.5">{selectedScholarship.provider}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedScholarship(null)}
                aria-label="Close scholarship details"
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* 4-Box Quick Fact Strip */}
            <div className="grid sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 dark:divide-[#1c2b47] bg-slate-50 dark:bg-[#091222] border-b border-slate-200 dark:border-[#1c2b47] text-xs">
              <div className="p-4 space-y-2">
                <div>
                  <span className="text-slate-500 dark:text-slate-400 font-medium block">
                    {lang === 'hi' ? 'छात्रवृत्ति राशि / लाभ' : 'Scholarship Benefit / Amount'}
                  </span>
                  <span className="font-bold text-emerald-700 dark:text-emerald-400 text-sm">
                    {selectedScholarship.amountSummary}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 dark:text-slate-400 font-medium block">
                    {lang === 'hi' ? 'वार्षिक पारिवारिक आय सीमा' : 'Annual Family Income Limit'}
                  </span>
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {selectedScholarship.incomeLimit}
                  </span>
                </div>
              </div>
              <div className="p-4 space-y-2">
                <div>
                  <span className="text-slate-500 dark:text-slate-400 font-medium block">
                    {lang === 'hi' ? 'आवेदन समय (Application Window)' : 'Application Window'}
                  </span>
                  <span className="font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                    <span>{selectedScholarship.applicationWindow}</span>
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 dark:text-slate-400 font-medium block">
                    {lang === 'hi' ? 'पात्र वर्ग व शिक्षा स्तर' : 'Categories & Levels'}
                  </span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    {selectedScholarship.categories.join(', ')} · {selectedScholarship.levels.join(', ')}
                  </span>
                </div>
              </div>
            </div>

            {/* IMPORTANT OFFICIAL LINKS — Directly below Key Details! */}
            <div className="border-b border-slate-200 dark:border-[#1c2b47]">
              <div className="px-5 py-2.5 bg-[#0f4c3a] dark:bg-[#0b3a2c] text-white text-xs sm:text-sm font-bold flex items-center justify-between">
                <span>
                  {lang === 'hi'
                    ? 'महत्वपूर्ण आधिकारिक लिंक (Important Official Links)'
                    : 'Important Official Links (Direct Registration & Portal)'}
                </span>
                <span className="text-[11px] font-normal text-emerald-200">
                  {selectedScholarship.portalName}
                </span>
              </div>
              <div className="p-5 flex flex-wrap items-center gap-3 bg-emerald-50/30 dark:bg-emerald-950/10">
                <a
                  href={sanitizeExternalUrl(selectedScholarship.applyUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-bold transition-colors"
                >
                  <LogIn className="w-4 h-4 shrink-0" />
                  <span>
                    {lang === 'hi'
                      ? 'Apply Online / Student Login (सीधा फॉर्म)'
                      : 'Apply Online / Student Login'}
                  </span>
                  <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                </a>

                <FormFillButton
                  lang={lang}
                  name={selectedScholarship.nameEn}
                  slug={selectedScholarship.id}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs sm:text-sm font-bold transition-colors"
                />

                <a
                  href={sanitizeExternalUrl(selectedScholarship.officialSiteUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-600 text-white text-xs sm:text-sm font-bold transition-colors"
                >
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span>
                    {lang === 'hi' ? 'आधिकारिक वेबसाइट व गाइडलाइन' : 'Official Portal & Guidelines'}
                  </span>
                  <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                </a>

                <button
                  type="button"
                  onClick={() => toggleSave(selectedScholarship.id)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-[#243554] bg-white dark:bg-[#0d1626] text-slate-800 dark:text-slate-200 text-xs font-semibold cursor-pointer"
                >
                  <Bookmark
                    className={`w-4 h-4 ${
                      savedIds.includes(selectedScholarship.id) ? 'fill-amber-500 text-amber-500' : ''
                    }`}
                  />
                  <span>
                    {savedIds.includes(selectedScholarship.id)
                      ? lang === 'hi'
                        ? 'सेव किया गया'
                        : 'Saved'
                      : lang === 'hi'
                        ? 'सेव करें'
                        : 'Save Scheme'}
                  </span>
                </button>
              </div>
            </div>

            {/* Eligibility & Interactive Document Checklist */}
            <div className="p-5 space-y-5 text-sm">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#0f295c] dark:text-blue-300 mb-1.5">
                  {lang === 'hi' ? 'पात्रता मानदंड (Eligibility Criteria)' : 'Eligibility Criteria'}
                </h3>
                <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                  {selectedScholarship.eligibilitySummary}
                </p>
              </div>

              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#0f295c] dark:text-blue-300 mb-2">
                  {lang === 'hi'
                    ? 'आवश्यक दस्तावेज चेकलिस्ट (टिक लगाकर तैयार करें)'
                    : 'Required Documents Checklist (Tick as you prepare)'}
                </h3>
                <div className="grid sm:grid-cols-2 gap-2">
                  {selectedScholarship.documentsRequired.map((doc, idx) => {
                    const key = `${selectedScholarship.id}-${idx}`;
                    const checked = Boolean(checkedDocs[key]);
                    return (
                      <label
                        key={key}
                        className={`flex items-start gap-2.5 p-2.5 rounded-lg border text-xs cursor-pointer transition-colors ${
                          checked
                            ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-700/60 text-emerald-900 dark:text-emerald-200'
                            : 'bg-slate-50 dark:bg-[#091222] border-slate-200 dark:border-[#1c2b47] text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setCheckedDocs((prev) => ({ ...prev, [key]: !prev[key] }))
                          }
                          className="mt-0.5 rounded border-slate-300 text-emerald-600 focus:ring-blue-600 shrink-0"
                        />
                        <span>{doc}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200 dark:border-[#1c2b47] flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>
                  {lang === 'hi'
                    ? 'आवेदन हमेशा सीधे ऊपर दिए गए आधिकारिक सरकारी/फाउंडेशन पोर्टल से करें। कोई भी एजेंट या अनधिकृत शुल्क न दें।'
                    : 'Always apply directly on the verified official portal above. Government scholarships never charge registration fees.'}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
