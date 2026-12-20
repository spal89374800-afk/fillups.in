import React from 'react';
import { MascotWindSwirlsBack, MascotWindSwirlsFront } from './MascotWindSwirls';

export type MascotLoaderMode = 'flying' | 'landing' | 'error';
export type MascotLoaderSize = 'xs' | 'sm' | 'md' | 'lg';

interface MascotLoaderProps {
  mode?: MascotLoaderMode;
  size?: MascotLoaderSize;
  message?: string;
  subMessage?: string;
  onRetry?: () => void;
  retryLabel?: string;
  className?: string;
}

const SIZE_CLASSES: Record<
  MascotLoaderSize,
  { box: string; img: string; shadow: string; wrap: string }
> = {
  xs: {
    box: 'w-6 h-6',
    img: 'w-5 h-5',
    shadow: 'hidden',
    wrap: 'inline-flex items-center justify-center'
  },
  sm: {
    box: 'w-24 h-20',
    img: 'w-14 h-14',
    shadow: 'w-11 h-2',
    wrap: 'flex flex-col items-center justify-center gap-2'
  },
  md: {
    box: 'w-36 h-32',
    img: 'w-24 h-24',
    shadow: 'w-16 h-2.5',
    wrap: 'flex flex-col items-center justify-center gap-3'
  },
  lg: {
    box: 'w-48 h-40',
    img: 'w-32 h-32',
    shadow: 'w-24 h-3',
    wrap: 'flex flex-col items-center justify-center gap-4'
  }
};

export const MascotLoader: React.FC<MascotLoaderProps> = ({
  mode = 'flying',
  size = 'md',
  message,
  subMessage,
  onRetry,
  retryLabel = 'Try Again',
  className = ''
}) => {
  const dims = SIZE_CLASSES[size];
  const isLanding = mode === 'landing';
  const isInline = size === 'xs';

  const imgAnim = isInline
    ? isLanding
      ? ''
      : 'animate-mascot-fly-xs'
    : isLanding
    ? 'animate-mascot-land'
    : 'animate-mascot-fly';

  const shadowAnim = isLanding ? 'animate-mascot-shadow-land' : 'animate-mascot-shadow-fly';

  if (isInline) {
    return (
      <span className={`relative ${dims.box} ${dims.wrap} ${className}`} aria-hidden="true">
        {!isLanding && <MascotWindSwirlsBack />}
        <img
          src="/assets/fillupo-3d-mascot.png"
          alt="Fillupo Mascot"
          className={`${dims.img} object-contain select-none relative z-10 ${imgAnim}`}
          draggable={false}
        />
        {!isLanding && <MascotWindSwirlsFront />}
      </span>
    );
  }

  const defaultMessage =
    mode === 'error'
      ? 'Site is not loading right now'
      : mode === 'landing'
      ? 'Site loaded!'
      : 'Loading site...';

  const defaultSubMessage =
    mode === 'error'
      ? 'Please check your internet connection and try again.'
      : undefined;

  const displayMessage = message ?? defaultMessage;
  const displaySubMessage = subMessage ?? defaultSubMessage;

  return (
    <div
      className={`${dims.wrap} text-center ${className}`}
      role={mode === 'error' ? 'alert' : 'status'}
      aria-live="polite"
    >
      <div className="relative flex flex-col items-center justify-end pt-6 pb-1">
        {/* Flying stage containing Gentle Wind Swirls (Back) + Exact Mascot + Gentle Wind Swirls (Front) */}
        <div className={`relative ${dims.box} flex items-center justify-center`}>
          <MascotWindSwirlsBack paused={isLanding} />

          {/* Exact 3D Fillupo Mascot */}
          <img
            src="/assets/fillupo-3d-mascot.png"
            alt="Fillupo Mascot"
            className={`${dims.img} object-contain select-none relative z-10 drop-shadow-[0_12px_20px_rgba(14,165,233,0.22)] ${imgAnim}`}
            draggable={false}
          />

          <MascotWindSwirlsFront paused={isLanding} />
        </div>

        {/* Breathing Ground Shadow */}
        <span
          className={`${dims.shadow} rounded-full bg-slate-900/35 dark:bg-sky-400/25 blur-[2px] -mt-2 ${shadowAnim}`}
          aria-hidden="true"
        />
      </div>

      {displayMessage && (
        <p
          className={`text-sm font-semibold tracking-tight ${
            mode === 'error'
              ? 'text-rose-600 dark:text-rose-400'
              : 'text-slate-700 dark:text-slate-200'
          }`}
        >
          {displayMessage}
        </p>
      )}

      {displaySubMessage && (
        <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs leading-relaxed -mt-1.5">
          {displaySubMessage}
        </p>
      )}

      {mode === 'error' && onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-1 px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold transition-colors shadow-sm"
        >
          {retryLabel}
        </button>
      )}
    </div>
  );
};
