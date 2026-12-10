import React, { useMemo, useState } from 'react';
import { Calculator, CheckCircle2, AlertTriangle, XCircle } from 'lucide-react';
import type { LanguageMode, SamvidaJob } from '../types/job';

interface AgeEligibilityCalculatorProps {
  job: SamvidaJob;
  lang: LanguageMode;
}

type CategoryKey = 'UR' | 'OBC' | 'SCST' | 'FEMALE' | 'PWD';

const CATEGORY_RELAXATION_YEARS: Record<CategoryKey, { extra: number; labelEn: string; labelHi: string }> = {
  UR: { extra: 0, labelEn: 'General / UR / EWS', labelHi: 'सामान्य (UR / EWS)' },
  OBC: { extra: 3, labelEn: 'OBC (Non-Creamy Layer)', labelHi: 'OBC (नॉन-क्रीमी लेयर)' },
  SCST: { extra: 5, labelEn: 'SC / ST Category', labelHi: 'SC / ST वर्ग' },
  FEMALE: { extra: 5, labelEn: 'Female Candidate', labelHi: 'महिला उम्मीदवार' },
  PWD: { extra: 10, labelEn: 'PwD / Divyang', labelHi: 'दिव्यांग (PwD)' },
};

function parseAgeNumber(raw: string, fallback: number): number {
  const match = String(raw || '').match(/\d{2}/);
  return match ? Number(match[0]) : fallback;
}

function parseCutoffDate(asOnDate: string, isoDeadline?: string): Date {
  const parsed = new Date(asOnDate);
  if (!Number.isNaN(parsed.getTime()) && parsed.getFullYear() > 2000) {
    return parsed;
  }
  if (isoDeadline) {
    const dl = new Date(`${isoDeadline}T00:00:00`);
    if (!Number.isNaN(dl.getTime())) return dl;
  }
  return new Date();
}

function computeExactAge(dob: Date, ref: Date): { years: number; months: number; days: number } {
  let years = ref.getFullYear() - dob.getFullYear();
  let months = ref.getMonth() - dob.getMonth();
  let days = ref.getDate() - dob.getDate();

  if (days < 0) {
    months -= 1;
    const prevMonthLastDay = new Date(ref.getFullYear(), ref.getMonth(), 0).getDate();
    days += prevMonthLastDay;
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }
  return { years, months, days };
}

export function AgeEligibilityCalculator({ job, lang }: AgeEligibilityCalculatorProps) {
  const [dobStr, setDobStr] = useState('1998-06-15');
  const [category, setCategory] = useState<CategoryKey>('UR');

  const minAge = parseAgeNumber(job.ageLimit.minAge, 18);
  const baseMaxAge = parseAgeNumber(job.ageLimit.maxAge, 40);
  const cutoffDate = useMemo(
    () => parseCutoffDate(job.ageLimit.asOnDate, job.dates.isoDeadline),
    [job.ageLimit.asOnDate, job.dates.isoDeadline]
  );

  const result = useMemo(() => {
    if (!dobStr) return null;
    const dob = new Date(`${dobStr}T00:00:00`);
    if (Number.isNaN(dob.getTime()) || dob > cutoffDate) {
      return { invalid: true as const };
    }
    const exact = computeExactAge(dob, cutoffDate);
    const decimalAge = exact.years + exact.months / 12 + exact.days / 365.25;
    const relaxation = CATEGORY_RELAXATION_YEARS[category].extra;
    const effectiveMax = Math.min(65, baseMaxAge + relaxation);

    let status: 'eligible' | 'eligible-relaxed' | 'underage' | 'overage';
    if (exact.years < minAge) {
      status = 'underage';
    } else if (decimalAge <= baseMaxAge) {
      status = 'eligible';
    } else if (decimalAge <= effectiveMax) {
      status = 'eligible-relaxed';
    } else {
      status = 'overage';
    }

    return {
      invalid: false as const,
      exact,
      effectiveMax,
      relaxation,
      status,
    };
  }, [dobStr, cutoffDate, minAge, baseMaxAge, category]);

  return (
    <section className="bg-slate-50/70 dark:bg-[#091222]">
      <div className="px-5 py-3 bg-[#163570] dark:bg-[#10254f] text-white flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm sm:text-base font-bold flex items-center gap-2 tracking-tight">
          <Calculator className="w-4 h-4 shrink-0" />
          <span>
            {lang === 'hi'
              ? 'आयु एवं पात्रता कैलकुलेटर (Interactive Age Calculator)'
              : 'Interactive Age & Eligibility Calculator'}
          </span>
        </h2>
        <span className="text-xs text-blue-200 tabular-nums">
          {lang === 'hi' ? 'आयु सीमा:' : 'Required:'} {minAge}–{baseMaxAge} yrs ({job.ageLimit.asOnDate})
        </span>
      </div>

      <div className="p-5 sm:p-6">
      <div className="grid sm:grid-cols-2 gap-3 mb-4">
        <label className="block">
          <span className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
            {lang === 'hi' ? 'अपनी जन्म तिथि चुनें (Date of Birth)' : 'Your Date of Birth'}
          </span>
          <input
            type="date"
            value={dobStr}
            onChange={(e) => setDobStr(e.target.value)}
            max={new Date().toISOString().split('T')[0]}
            className="w-full px-3 py-2 rounded-lg bg-white dark:bg-[#0d1626] border border-slate-300 dark:border-[#243554] text-sm text-slate-900 dark:text-white focus:outline-none focus:border-blue-600 tabular-nums"
          />
        </label>

        <label className="block">
          <span className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
            {lang === 'hi' ? 'श्रेणी चुनें (Category Relaxation)' : 'Category (for Govt Relaxation)'}
          </span>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as CategoryKey)}
            className="w-full px-3 py-2 rounded-lg bg-white dark:bg-[#0d1626] border border-slate-300 dark:border-[#243554] text-sm text-slate-900 dark:text-white focus:outline-none focus:border-blue-600 cursor-pointer"
          >
            {(Object.keys(CATEGORY_RELAXATION_YEARS) as CategoryKey[]).map((key) => (
              <option key={key} value={key}>
                {lang === 'hi' ? CATEGORY_RELAXATION_YEARS[key].labelHi : CATEGORY_RELAXATION_YEARS[key].labelEn}
                {CATEGORY_RELAXATION_YEARS[key].extra > 0 ? ` (+${CATEGORY_RELAXATION_YEARS[key].extra} yrs)` : ''}
              </option>
            ))}
          </select>
        </label>
      </div>

      {result && !result.invalid && (
        <div
          className={`rounded-xl p-4 border text-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
            result.status === 'eligible' || result.status === 'eligible-relaxed'
              ? 'bg-emerald-50 dark:bg-emerald-950/35 border-emerald-200 dark:border-emerald-800/60'
              : 'bg-rose-50 dark:bg-rose-950/35 border-rose-200 dark:border-rose-800/60'
          }`}
        >
          <div className="flex items-start gap-2.5 min-w-0">
            {result.status === 'eligible' ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            ) : result.status === 'eligible-relaxed' ? (
              <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            ) : (
              <XCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
            )}
            <div className="min-w-0">
              <div className="font-bold text-slate-900 dark:text-white">
                {result.status === 'eligible' &&
                  (lang === 'hi' ? 'आप आयु सीमा के अनुसार पात्र (Eligible) हैं' : 'You are Eligible by Age Limit')}
                {result.status === 'eligible-relaxed' &&
                  (lang === 'hi'
                    ? `श्रेणी छूट (+${result.relaxation} वर्ष) के साथ पात्र (Eligible)`
                    : `Eligible with Category Relaxation (+${result.relaxation} yrs)`)}
                {result.status === 'underage' &&
                  (lang === 'hi'
                    ? `न्यूनतम आयु (${minAge} वर्ष) पूरी नहीं हुई`
                    : `Below Minimum Age (${minAge} yrs required)`)}
                {result.status === 'overage' &&
                  (lang === 'hi'
                    ? `अधिकतम आयु (${result.effectiveMax} वर्ष) से अधिक`
                    : `Above Maximum Age Limit (${result.effectiveMax} yrs cap)`)}
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 break-words">
                {lang === 'hi'
                  ? `आधिकारिक छूट नियम: ${job.ageLimit.relaxation}`
                  : `Official Rule: ${job.ageLimit.relaxation}`}
              </p>
            </div>
          </div>

          <div className="shrink-0 sm:text-right border-t sm:border-t-0 pt-2 sm:pt-0 border-slate-200/70 dark:border-slate-700/50">
            <span className="block text-[11px] text-slate-500 dark:text-slate-400">
              {lang === 'hi' ? 'कट-ऑफ तिथि पर आयु' : 'Exact Age on Cutoff'}
            </span>
            <span className="font-mono-tabular font-bold text-slate-900 dark:text-white text-sm">
              {result.exact.years}y · {result.exact.months}m · {result.exact.days}d
            </span>
          </div>
        </div>
      )}
      </div>
    </section>
  );
}
