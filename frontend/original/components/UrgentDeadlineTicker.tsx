import React from 'react';
import { Clock, AlertTriangle, ArrowRight } from 'lucide-react';
import type { LanguageMode, SamvidaJob } from '../types/job';
import { getDeadlineStatus, isDateExpired } from '../utils/jobHelpers';

interface UrgentDeadlineTickerProps {
  jobs: SamvidaJob[];
  lang: LanguageMode;
  onSelectJob: (job: SamvidaJob) => void;
}

export function UrgentDeadlineTicker({ jobs, lang, onSelectJob }: UrgentDeadlineTickerProps) {
  const closingSoonJobs = jobs.filter((job) => {
    if (isDateExpired(job.dates.isoDeadline)) return false;
    const dl = getDeadlineStatus(job.dates.isoDeadline);
    return dl.daysLeft !== null && dl.daysLeft >= 0 && dl.daysLeft <= 4;
  });

  if (closingSoonJobs.length === 0) return null;

  return (
    <div className="bg-gradient-to-r from-amber-500/15 via-amber-500/10 to-transparent border-y border-amber-500/30 px-3.5 sm:px-6 py-2.5">
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 text-amber-700 dark:text-amber-400 font-semibold shrink-0">
          <span className="flex h-2 w-2 relative">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500"></span>
          </span>
          <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" />
          <span>
            {lang === 'hi' ? 'अंतिम तिथि नजदीक (Closing Soon):' : 'Urgent Deadlines Closing Soon:'}
          </span>
        </div>

        <div className="flex-1 w-full overflow-x-auto flex items-center gap-3 no-scrollbar">
          {closingSoonJobs.slice(0, 4).map((job) => {
            const dl = getDeadlineStatus(job.dates.isoDeadline);
            return (
              <button
                key={job.id}
                type="button"
                onClick={() => onSelectJob(job)}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white/80 dark:bg-[#121e33]/90 border border-amber-500/30 text-slate-800 dark:text-slate-200 hover:border-amber-500 transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
              >
                <Clock className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                <span className="font-semibold text-amber-700 dark:text-amber-300">
                  {dl.daysLeft === 0
                    ? (lang === 'hi' ? 'आज अंतिम तिथि!' : 'Last Day Today!')
                    : (lang === 'hi' ? `${dl.daysLeft} दिन शेष` : `${dl.daysLeft} Days Left`)}:
                </span>
                <span className="truncate max-w-[180px] sm:max-w-[220px]">
                  {lang === 'hi' ? job.titleHi || job.titleEn : job.titleEn}
                </span>
                <ArrowRight className="w-3 h-3 text-slate-400 shrink-0" />
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
