import React from 'react';

interface FillupoLogoProps {
  showTagline?: boolean;
  size?: 'sm' | 'md' | 'lg';
  layout?: 'inline' | 'stacked';
}

export function FillupoMark({ className = 'w-8 h-8 shrink-0' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      className={className}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="fillupo-blue-main" x1="12" y1="8" x2="52" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#2e5ec4" />
          <stop offset="55%" stopColor="#1e4296" />
          <stop offset="100%" stopColor="#163273" />
        </linearGradient>
        <linearGradient id="fillupo-blue-fold" x1="12" y1="30" x2="36" y2="48" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#142d6a" />
          <stop offset="100%" stopColor="#1f46a0" />
        </linearGradient>
        <linearGradient id="fillupo-orange-top" x1="29" y1="21" x2="56" y2="39" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fbbf24" />
          <stop offset="100%" stopColor="#f59e0b" />
        </linearGradient>
        <linearGradient id="fillupo-orange-bottom" x1="29" y1="21" x2="40" y2="55" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#f97316" />
          <stop offset="100%" stopColor="#ea580c" />
        </linearGradient>
      </defs>

      {/* Deep royal blue curved F ribbon */}
      <path
        d="M12 58V27C12 15.8 19.6 8 31.5 8H53L48.5 19.5H31.5C26.2 19.5 23.5 22.3 23.5 27.6V58H12Z"
        fill="url(#fillupo-blue-main)"
      />
      {/* Horizontal F crossbar with soft shoulder sweep */}
      <path
        d="M12 41C12 33.8 17.6 29.5 25.4 29.5H36L31.5 40.5H23.5V41H12Z"
        fill="url(#fillupo-blue-fold)"
      />
      <path
        d="M23.5 30H35L32.5 37.5H23.5V30Z"
        fill="#2752b3"
        opacity="0.85"
      />

      {/* Orange tilted cursor arrow pointing up-left across the F */}
      {/* Upper bright wing */}
      <path
        d="M29 21L56.5 36.8L41.8 40.8L29 21Z"
        fill="url(#fillupo-orange-top)"
      />
      {/* Lower shaded wing */}
      <path
        d="M29 21L41.8 40.8L36.2 54.5L29 21Z"
        fill="url(#fillupo-orange-bottom)"
      />
      {/* Subtle dark fold line separating both wings */}
      <path
        d="M29 21L41.8 40.8"
        stroke="#c2410c"
        strokeWidth="0.9"
        strokeOpacity="0.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function FillupoLogo({ showTagline = false, size = 'md', layout = 'inline' }: FillupoLogoProps) {
  const iconClass =
    size === 'lg'
      ? 'w-14 h-14 shrink-0'
      : size === 'sm'
      ? 'w-6 h-6 shrink-0'
      : 'w-8 h-8 shrink-0';

  const wordClass =
    size === 'lg'
      ? 'font-display text-4xl font-extrabold tracking-[-0.03em] text-slate-900 dark:text-white leading-none'
      : size === 'sm'
      ? 'font-display text-base font-extrabold tracking-[-0.025em] text-slate-900 dark:text-white leading-none'
      : 'font-display text-[1.3rem] font-extrabold tracking-[-0.03em] text-slate-900 dark:text-white leading-none';

  if (layout === 'stacked') {
    return (
      <div className="inline-flex flex-col items-center gap-2">
        <div className="inline-flex items-center gap-3">
          <FillupoMark className={iconClass} />
          <span className={wordClass}>fillupo</span>
        </div>
        {showTagline && (
          <span className="inline-flex items-center justify-center rounded-full bg-gradient-to-r from-orange-500 to-amber-500 px-3 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] text-white whitespace-nowrap">
            TRUSTED BY INDIA
          </span>
        )}
      </div>
    );
  }

  return (
    <div className="inline-flex flex-col items-start leading-none">
      <div className="inline-flex items-center gap-1.5">
        <FillupoMark className={iconClass} />
        <span className={wordClass}>fillupo</span>
      </div>
      {showTagline && (
        <span className="mt-0.5 inline-flex items-center justify-center rounded-full bg-gradient-to-r from-orange-500 to-amber-500 px-2 py-[2px] text-[7.5px] font-extrabold uppercase tracking-[0.08em] text-white whitespace-nowrap leading-none">
          TRUSTED BY INDIA
        </span>
      )}
    </div>
  );
}
