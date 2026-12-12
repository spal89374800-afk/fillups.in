import React, { useMemo, useState } from 'react';
import {
  Award,
  CalendarDays,
  ExternalLink,
  FileCheck2,
  Search,
  ArrowRight,
  MapPin,
} from 'lucide-react';
import type { LanguageMode, SamvidaJob } from '../types/job';
import {
  SAMVIDA_RESULT_UPDATES,
  type SamvidaUpdateCategory,
} from '../data/samvidaUpdates';
import { isDateExpired, sanitizeExternalUrl } from '../utils/jobHelpers';
import { FormFillButton } from './FormFillButton';

interface ResultsMeritViewProps {
  jobs: SamvidaJob[];
  lang: LanguageMode;
  onSelectJob: (job: SamvidaJob) => void;
}

export function ResultsMeritView({ jobs, lang, onSelectJob }: ResultsMeritViewProps) {
  const [category, setCategory] = useState<'all' | SamvidaUpdateCategory>('all');
  const [stateFilter, setStateFilter] = useState<string>('All');
  const [query, setQuery] = useState('');

  const activeUpdates = useMemo(
    () => SAMVIDA_RESULT_UPDATES.filter((u) => !isDateExpired(u.isoExpiryDate)),
    []
  );

  const states = useMemo(() => {
    const set = new Set(activeUpdates.map((u) => u.state));
    return ['All', ...Array.from(set).sort()];
  }, [activeUpdates]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return activeUpdates.filter((item) => {
      if (category !== 'all' && item.category !== category) return false;
      if (stateFilter !== 'All' && item.state !== stateFilter) return false;
      if (!q) return true;
      return [
        item.titleEn,
        item.titleHi,
        item.department,
        item.departmentShort,
        item.state,
        item.summaryEn,
      ]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [activeUpdates, category, stateFilter, query]);

  const counts = useMemo(() => {
    return {
      all: activeUpdates.length,
      merit: activeUpdates.filter((u) => u.category === 'merit-list').length,
      walkin: activeUpdates.filter((u) => u.category === 'walk-in-schedule').length,
      admit: activeUpdates.filter((u) => u.category === 'admit-card').length,
    };
  }, [activeUpdates]);

  const categoryMeta = (cat: SamvidaUpdateCategory) => {
    if (cat === 'merit-list') {
      return {
        label: lang === 'hi' ? 'मेरिट लिस्ट / DV' : 'Merit List & DV',
        cls: 'text-emerald-700 dark:text-emerald-400',
        icon: Award,
      };
    }
    if (cat === 'walk-in-schedule') {
      return {
        label: lang === 'hi' ? 'वॉक-इन इंटरव्यू तिथि' : 'Walk-in Schedule',
        cls: 'text-amber-700 dark:text-amber-400',
        icon: CalendarDays,
      };
    }
    return {
      label: lang === 'hi' ? 'एडमिट कार्ड / कॉल लेटर' : 'Admit Card / Call Letter',
      cls: 'text-cyan-700 dark:text-cyan-400',
      icon: FileCheck2,
    };
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6 min-w-0">
      {/* Header */}
      <section className="pb-5 border-b border-slate-200 dark:border-[#18243b]">
        <p className="text-xs font-semibold text-cyan-700 dark:text-cyan-400 mb-1.5">
          {lang === 'hi'
            ? '100% संविदा परिणाम, मेरिट सूची व वॉक-इन शेड्यूल'
            : '100% Contractual Results, Merit Lists & Walk-in Schedules'}
        </p>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight mb-2">
          {lang === 'hi'
            ? 'संविदा रिजल्ट, मेरिट लिस्ट, DV व इंटरव्यू शेड्यूल 2026'
            : 'Samvida Merit Lists, Admit Cards & Walk-in Schedules 2026'}
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 max-w-3xl leading-relaxed">
          {lang === 'hi'
            ? 'UP NHM, KGMU, SGPGIMS, KGBV, Sewayojan, ESIC, BECIL, MP NHM, Bihar BELTRON और HKRN के ताज़ा संविदा परिणाम, शॉर्टलिस्ट PDF और वॉक-इन इंटरव्यू की तिथियाँ सीधे आधिकारिक पोर्टल से देखें।'
            : 'Check verified Merit Lists, Document Verification (DV) dates, Call Letters, and Walk-in Interview calendars across UP NHM, KGMU, SGPGIMS, Sewayojan, ESIC, BECIL, KVS, MP NHM, BELTRON, and HKRN.'}
        </p>
      </section>

      {/* Filter Bar */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: 'all', labelEn: `All Updates (${counts.all})`, labelHi: `सभी अपडेट (${counts.all})` },
              { id: 'merit-list', labelEn: `Merit List & DV (${counts.merit})`, labelHi: `मेरिट लिस्ट / DV (${counts.merit})` },
              { id: 'walk-in-schedule', labelEn: `Walk-in Dates (${counts.walkin})`, labelHi: `वॉक-इन शेड्यूल (${counts.walkin})` },
              { id: 'admit-card', labelEn: `Admit / Call Letter (${counts.admit})`, labelHi: `कॉल लेटर / एडमिट कार्ड (${counts.admit})` },
            ] as const
          ).map((tab) => {
            const active = category === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCategory(tab.id)}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-cyan-600 border-cyan-600 text-white'
                    : 'bg-white dark:bg-[#0d1626] border-slate-200 dark:border-[#1c2a44] text-slate-700 dark:text-slate-300 hover:border-cyan-500/60'
                }`}
              >
                {lang === 'hi' ? tab.labelHi : tab.labelEn}
              </button>
            );
          })}
        </div>

        <div className="grid sm:grid-cols-12 gap-2.5">
          <div className="sm:col-span-8 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                lang === 'hi'
                  ? 'NHM, KGMU, KGBV, Sewayojan, ESIC या विभाग खोजें...'
                  : 'Search UP NHM, KGMU, Sewayojan, ESIC, BELTRON...'
              }
              className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-white dark:bg-[#0d1626] border border-slate-300 dark:border-[#213250] text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-cyan-500"
            />
          </div>
          <div className="sm:col-span-4 relative">
            <MapPin className="w-4 h-4 text-cyan-600 dark:text-cyan-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <select
              aria-label="Filter updates by state"
              value={stateFilter}
              onChange={(e) => setStateFilter(e.target.value)}
              className="w-full pl-9 pr-3 py-2.5 rounded-lg bg-white dark:bg-[#0d1626] border border-slate-300 dark:border-[#213250] text-sm text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500 cursor-pointer"
            >
              {states.map((st) => (
                <option key={st} value={st}>
                  {st === 'All' ? (lang === 'hi' ? 'सभी राज्य' : 'All States / India') : st}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* Updates List */}
      <section className="grid gap-3.5">
        {filtered.length === 0 ? (
          <div className="bg-white dark:bg-[#0d1626] border border-slate-200 dark:border-[#1c2a44] rounded-xl p-8 text-center text-sm text-slate-500 dark:text-slate-400">
            {lang === 'hi'
              ? 'इस फ़िल्टर में कोई अपडेट नहीं मिला।'
              : 'No Samvida results or schedules match this filter.'}
          </div>
        ) : (
          filtered.map((item) => {
            const meta = categoryMeta(item.category);
            const Icon = meta.icon;
            const linkedJob = item.relatedJobSlug
              ? jobs.find((j) => j.slug === item.relatedJobSlug || j.id === item.relatedJobSlug)
              : undefined;

            return (
              <article
                key={item.id}
                className="bg-white dark:bg-[#0d1626] border border-slate-200 dark:border-[#1c2a44] hover:border-cyan-500/60 rounded-xl p-4 sm:p-5 transition-colors"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs mb-2">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className={`inline-flex items-center gap-1 font-semibold ${meta.cls}`}>
                      <Icon className="w-3.5 h-3.5" />
                      <span>{meta.label}</span>
                    </span>
                    <span className="text-slate-400">·</span>
                    <span className="font-medium text-slate-700 dark:text-slate-300">
                      {item.departmentShort}
                    </span>
                    <span className="text-slate-400">·</span>
                    <span className="text-slate-500 dark:text-slate-400">{item.state}</span>
                  </div>
                  <span className="text-slate-500 dark:text-slate-400 tabular-nums">
                    {lang === 'hi' ? 'अपडेट:' : 'Updated:'} {item.releaseDate}
                  </span>
                </div>

                <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white leading-snug mb-1.5">
                  {lang === 'hi' ? item.titleHi : item.titleEn}
                </h2>

                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed mb-3">
                  {lang === 'hi' ? item.summaryHi : item.summaryEn}
                </p>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-slate-100 dark:border-[#18253d]">
                  <div className="text-xs font-semibold text-amber-700 dark:text-amber-300">
                    {lang === 'hi' ? item.eventDateHi : item.eventDateEn}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <a
                      href={sanitizeExternalUrl(item.officialUrl)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors whitespace-nowrap"
                    >
                      <span>{lang === 'hi' ? 'आधिकारिक पोर्टल / PDF' : 'Official Portal / PDF'}</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>

                    <FormFillButton
                      lang={lang}
                      name={item.titleEn}
                      slug={item.id}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition-colors whitespace-nowrap"
                    />

                    {linkedJob && (
                      <button
                        type="button"
                        onClick={() => onSelectJob(linkedJob)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-[#2a3b5a] text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#14223a] text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <span>{lang === 'hi' ? 'भर्ती विवरण देखें' : 'View Vacancy'}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })
        )}
      </section>
    </div>
  );
}
