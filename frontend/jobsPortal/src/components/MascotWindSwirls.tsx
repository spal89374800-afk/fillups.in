import React, { useId } from 'react';

interface MascotWindSwirlsProps {
  paused?: boolean;
  className?: string;
}

/**
 * Exact reference dual-tone gentle wind swirl ribbons (ice-blue + warm peach-orange)
 * matching image_1456466f_63e31360.jpg, gliding slowly and smoothly around any mascot.
 */
export const MascotWindSwirlsBack: React.FC<MascotWindSwirlsProps> = ({
  paused = false,
  className = ''
}) => (
  <div
    className={`absolute inset-0 pointer-events-none ${
      paused ? 'animate-mascot-rings-stop' : 'animate-mascot-wind-breathe'
    } ${className}`}
    aria-hidden="true"
  >
    <svg viewBox="0 0 220 180" className="w-full h-full overflow-visible">
      {/* Top-left subtle breeze pair (10 o'clock) */}
      <path
        d="M 46 58 Q 52 38 72 28"
        pathLength={360}
        fill="none"
        stroke="#93c5fd"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeDasharray="240 120"
        className={paused ? '' : 'animate-mascot-ring-dash-slow'}
      />
      <path
        d="M 54 62 Q 60 44 77 35"
        pathLength={360}
        fill="none"
        stroke="#fdba74"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeDasharray="220 140"
        className={paused ? '' : 'animate-mascot-ring-dash'}
      />

      {/* Upper-right whirlwind curl loop (2 o'clock) */}
      <path
        d="M 150 66 C 174 62 194 48 189 35 C 185 26 172 30 175 40 C 178 48 196 52 204 42"
        pathLength={360}
        fill="none"
        stroke="#93c5fd"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeDasharray="255 105"
        className={paused ? '' : 'animate-mascot-ring-dash'}
      />
      <path
        d="M 154 74 C 180 70 202 58 202 42"
        pathLength={360}
        fill="none"
        stroke="#fdba74"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeDasharray="235 125"
        className={paused ? '' : 'animate-mascot-ring-dash-slow'}
      />

      {/* Back left & right curved wind return tails behind lower torso */}
      <path
        d="M 42 112 C 18 118 14 134 32 146"
        pathLength={360}
        fill="none"
        stroke="#93c5fd"
        strokeWidth="3.4"
        strokeLinecap="round"
        strokeDasharray="250 110"
        className={paused ? '' : 'animate-mascot-ring-dash'}
      />
      <path
        d="M 38 119 C 16 127 16 144 38 153"
        pathLength={360}
        fill="none"
        stroke="#fdba74"
        strokeWidth="3"
        strokeLinecap="round"
        strokeDasharray="235 125"
        className={paused ? '' : 'animate-mascot-ring-dash-slow'}
      />
    </svg>
  </div>
);

export const MascotWindSwirlsFront: React.FC<MascotWindSwirlsProps> = ({
  paused = false,
  className = ''
}) => {
  const clipId = `wind-front-clip-${useId().replace(/:/g, '')}`;
  return (
    <div
      className={`absolute inset-0 z-20 pointer-events-none ${
        paused ? 'animate-mascot-rings-stop' : 'animate-mascot-wind-breathe'
      } ${className}`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 220 180" className="w-full h-full overflow-visible">
        <defs>
          <clipPath id={clipId}>
            <rect x="0" y="96" width="220" height="84" />
          </clipPath>
        </defs>
        <g clipPath={`url(#${clipId})`}>
          {/* Sweeping Ice-Blue Front Wind Ribbon */}
          <path
            d="M 28 143 C 70 157 128 136 188 106"
            pathLength={360}
            fill="none"
            stroke="#bfdbfe"
            strokeWidth="4"
            strokeLinecap="round"
            strokeDasharray="265 95"
            className={paused ? '' : 'animate-mascot-ring-dash'}
          />
          {/* Sweeping Peach-Orange Front Wind Ribbon */}
          <path
            d="M 32 151 C 82 166 146 145 198 114"
            pathLength={360}
            fill="none"
            stroke="#fdba74"
            strokeWidth="3.6"
            strokeLinecap="round"
            strokeDasharray="255 105"
            className={paused ? '' : 'animate-mascot-ring-dash-accent'}
          />
          {/* Extra Lower Right Breeze Tail */}
          <path
            d="M 136 150 C 168 144 190 134 204 122"
            pathLength={360}
            fill="none"
            stroke="#93c5fd"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeDasharray="225 135"
            className={paused ? '' : 'animate-mascot-ring-dash-slow'}
          />
        </g>
      </svg>
    </div>
  );
};
