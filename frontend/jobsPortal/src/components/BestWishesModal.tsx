import React, { useEffect } from 'react';
import { CheckCircle2, ExternalLink, Sparkles, X } from 'lucide-react';
import { CategoryType, LanguageType } from '../types';
import { CategoryWish, MascotPoseInfo } from '../utils/wishesData';
import { MascotWindSwirlsBack, MascotWindSwirlsFront } from './MascotWindSwirls';

export interface BestWishesModalData {
  titleEn: string;
  titleHi: string;
  orgEn: string;
  orgHi: string;
  category: CategoryType;
  targetUrl: string;
  actionLabelEn: string;
  actionLabelHi: string;
  pose: MascotPoseInfo;
  wish: CategoryWish;
}

interface BestWishesModalProps {
  data: BestWishesModalData | null;
  lang: LanguageType;
  onClose: () => void;
}

export const BestWishesModal: React.FC<BestWishesModalProps> = ({
  data,
  lang,
  onClose
}) => {
  useEffect(() => {
    if (!data) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [data, onClose]);

  if (!data) return null;

  const isAdmit = data.category === 'admit-card' || data.category === 'samvida-admit-card';

  return (
    <div
      className="fixed inset-0 z-[100] bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="relative w-full max-w-md max-h-[calc(100dvh-1.5rem)] sm:max-h-[calc(100dvh-2rem)] flex flex-col rounded-2xl sm:rounded-3xl bg-white dark:bg-[#0d1526] border border-amber-400/50 dark:border-amber-400/40 shadow-2xl overflow-hidden my-auto animate-modal-3d-pop"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top warm celebration header backdrop (always visible, compact on mobile) */}
        <div className="relative shrink-0 bg-gradient-to-br from-[#0d1c3a] via-[#132952] to-[#0a162e] px-4 sm:px-6 pt-4 sm:pt-5 pb-3.5 sm:pb-4 text-center overflow-hidden">
          {/* Decorative animated sparkles */}
          <span
            className="absolute top-4 left-7 w-2 h-2 rounded-full bg-amber-300 animate-wish-sparkle"
            aria-hidden="true"
          />
          <span
            className="absolute top-10 right-11 w-2 h-2 rounded-full bg-sky-300 animate-wish-sparkle"
            style={{ animationDelay: '0.45s' }}
            aria-hidden="true"
          />
          <span
            className="absolute bottom-6 left-10 w-2 h-2 rounded-full bg-orange-400 animate-wish-sparkle"
            style={{ animationDelay: '0.9s' }}
            aria-hidden="true"
          />
          <span
            className="absolute bottom-5 right-7 w-2 h-2 rounded-full bg-emerald-300 animate-wish-sparkle"
            style={{ animationDelay: '1.2s' }}
            aria-hidden="true"
          />

          <button
            type="button"
            onClick={onClose}
            className="absolute top-3 right-3 z-20 p-1.5 sm:p-2 rounded-xl bg-white/15 hover:bg-white/25 text-slate-100 transition-colors"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>

          {/* Smiling 3D Fillupo Mascot Pose with Gentle Slow Wind Swirls */}
          <div className="relative mx-auto w-32 h-28 sm:w-36 sm:h-32 flex items-center justify-center animate-mascot-3d-float">
            <div
              className="absolute inset-2 rounded-full bg-sky-400/20 blur-xl pointer-events-none"
              aria-hidden="true"
            />
            <MascotWindSwirlsBack />
            <img
              src={data.pose.image}
              alt={data.pose.labelEn}
              className="w-20 h-20 sm:w-24 sm:h-24 object-contain select-none relative z-10 drop-shadow-[0_12px_24px_rgba(0,0,0,0.5)]"
              draggable={false}
            />
            <MascotWindSwirlsFront />
          </div>

          <div className="mt-1.5 inline-flex items-center gap-1.5 px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full bg-amber-400/20 border border-amber-300/40 text-amber-200 text-[10px] sm:text-[11px] font-bold">
            <Sparkles className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-amber-300" />
            <span>{lang === 'en' ? data.pose.labelEn : data.pose.labelHi}</span>
          </div>

          <h2 className="mt-2 text-base sm:text-lg font-extrabold text-white leading-snug px-2">
            {lang === 'en' ? data.wish.headingEn : data.wish.headingHi}
          </h2>
          <p className="mt-1 text-[11px] sm:text-xs text-sky-200/90 font-medium line-clamp-2 px-1">
            {lang === 'en' ? data.titleEn : data.titleHi}
          </p>
        </div>

        {/* Scrollable Wishes body & exam checklist (fits any screen height) */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-5 space-y-3">
          <div className="p-3 sm:p-3.5 rounded-2xl bg-amber-50/80 dark:bg-amber-950/25 border border-amber-200/80 dark:border-amber-500/30 text-center space-y-1">
            <p className="text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 leading-relaxed">
              {lang === 'en' ? data.wish.messageEn : data.wish.messageHi}
            </p>
            <p className="text-[11px] text-amber-700 dark:text-amber-300 font-medium">
              {lang === 'en' ? data.wish.blessingsEn : data.wish.blessingsHi}
            </p>
          </div>

          {isAdmit && (
            <div className="p-3 sm:p-3.5 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800/50 space-y-1.5 sm:space-y-2">
              <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                {lang === 'en' ? 'Exam Day Quick Checklist' : 'परीक्षा केंद्र के लिए जरूरी बातें'}
              </p>
              <ul className="space-y-1.5 text-[11px] sm:text-xs text-slate-700 dark:text-slate-200">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                  <span>
                    {lang === 'en'
                      ? 'Carry 2 clear printed copies of your Admit Card + 2 passport photos'
                      : 'एडमिट कार्ड की 2 साफ प्रिंट कॉपी और 2 पासपोर्ट फोटो साथ रखें'}
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                  <span>
                    {lang === 'en'
                      ? 'Bring Original Aadhaar / Govt Photo ID (matching your DOB)'
                      : 'मूल आधार कार्ड / सरकारी फोटो पहचान पत्र (सही जन्म तिथि वाला) ले जाएं'}
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                  <span>
                    {lang === 'en'
                      ? 'Reach the exam centre at least 30–45 minutes before gate closing'
                      : 'गेट बंद होने से कम से कम 30–45 मिनट पहले परीक्षा केंद्र पहुंचें'}
                  </span>
                </li>
              </ul>
            </div>
          )}
        </div>

        {/* Pinned bottom action bar (clean single button, no Next Wish button) */}
        <div className="shrink-0 px-4 sm:px-5 py-3 sm:py-3.5 border-t border-slate-100 dark:border-slate-800/80 bg-white dark:bg-[#0d1526] flex items-center">
          <a
            href={data.targetUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={onClose}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-bold transition-colors shadow-sm"
          >
            <span>{lang === 'en' ? data.actionLabelEn : data.actionLabelHi}</span>
            <ExternalLink className="w-4 h-4 shrink-0" />
          </a>
        </div>
      </div>
    </div>
  );
};
