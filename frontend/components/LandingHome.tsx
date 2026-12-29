import { lazy, Suspense, useState } from 'react';
import {
  ArrowRight, Camera, CheckCircle2, ChevronUp, ExternalLink, FileText,
  Loader2, Lock, MapPin, PhoneCall, ShieldAlert, ShieldCheck, Smartphone,
  Sparkles, Zap
} from 'lucide-react';
import { MascotWindSwirlsBack, MascotWindSwirlsFront } from '../jobsPortal/src/components/MascotWindSwirls';
import { HeartbeatToFormLine } from './HeartbeatToFormLine';
import { FillupoWordmark } from './FillupoWordmark';
import { PORTAL_VIDEOS } from '../portalVideos';

const FileToolsHub = lazy(() => import('./tools/FileToolsHub'));

export const isAdminConsoleAvailableLocally = () =>
  typeof window !== 'undefined' && ['localhost', '127.0.0.1', '::1'].includes(window.location.hostname);

const LazyFeatureFallback = () => (
  <div role="status" className="flex min-h-24 items-center justify-center gap-2 text-sm text-slate-400">
    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
    <span>Loading…</span>
  </div>
);

// Har portal card ke neeche usi portal ka registration video dikhte hain.
// YouTube link frontend/portalVideos.ts me ek jagah badal kar set karein.
const PortalVideoLink = ({
  href,
  label,
  accent
}: {
  href: string;
  label: string;
  accent: 'cyan' | 'purple' | 'emerald';
}) => {
  const accentClass = {
    cyan: 'border-cyan-500/25 text-cyan-300 hover:bg-cyan-500/10',
    purple: 'border-purple-500/25 text-purple-300 hover:bg-purple-500/10',
    emerald: 'border-emerald-500/25 text-emerald-300 hover:bg-emerald-500/10'
  }[accent];

  if (!href.trim()) {
    return (
      <div className="pt-2 text-center">
        <span className="text-[11px] font-semibold text-slate-500">🎬 {label} — Coming Soon</span>
      </div>
    );
  }

  return (
    <div className="pt-2 text-center">
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className={`inline-flex items-center gap-1.5 rounded-xl border bg-white/[0.02] px-3 py-2 text-[11px] font-bold transition-all ${accentClass}`}
      >
        <span>🎬 {label}</span>
        <ExternalLink className="h-3 w-3" aria-hidden="true" />
      </a>
    </div>
  );
};

export interface LandingHomeProps {
  lang: 'EN' | 'HI';
  t: (en: string, hi: string) => string;
  publicCoverageStates: string[] | null;
  publicCoverageError: boolean;
  onOpenRole: (role: 'client' | 'vle' | 'form_filler') => void;
  onOpenAdmin: () => void;
}

export default function LandingHome({
  lang,
  t,
  publicCoverageStates,
  publicCoverageError,
  onOpenRole,
  onOpenAdmin
}: LandingHomeProps) {
  const [isToolsHubOpen, setIsToolsHubOpen] = useState(false);

  return (
<main className="landing-main flex-1 w-full min-w-0 max-w-[1300px] mx-auto box-border px-3 sm:px-4 py-8 sm:py-12">
  {/* ========================================================================= */}
  {/* Aurora hero layout                    */}
  {/* ========================================================================= */}
  <div className="landing-hero group">

    {/* Top 3D Specular Highlight Edge */}
    <div className="landing-hero-highlight absolute top-0 left-12 right-12 h-[1.5px] bg-gradient-to-r from-transparent via-cyan-200/90 to-transparent blur-[0.5px] pointer-events-none z-20" />

    <div className="landing-hero-copy bg-[#070A10]/95 backdrop-blur-2xl rounded-[22px] p-4 sm:p-10 md:p-14 relative overflow-hidden space-y-5 sm:space-y-8 border border-white/[0.08] shadow-[inset_0_1px_0_rgba(255,255,255,0.15),inset_0_-2px_6px_rgba(0,0,0,0.8)]">

      {/* Ambient 3D background aura glows */}
      <div className="absolute -top-32 -left-32 w-80 h-80 bg-cyan-500/20 rounded-full blur-[100px] pointer-events-none group-hover:scale-110 transition-transform duration-700" />
      <div className="absolute -bottom-32 -right-32 w-80 h-80 bg-blue-600/20 rounded-full blur-[100px] pointer-events-none group-hover:scale-110 transition-transform duration-700" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-indigo-500/10 rounded-full blur-[120px] pointer-events-none" />

      {/* 3D Isometric Cyber Grid Pattern in Background */}
      <div
        className="absolute inset-0 opacity-[0.035] pointer-events-none"
        style={{
          backgroundImage: `radial-gradient(circle at 1px 1px, rgba(34,211,238,0.9) 1px, transparent 0)`,
          backgroundSize: '24px 24px'
        }}
      />



      {/* Fillupo brand and heartbeat */}
      <div className="landing-hero-stage flex flex-col items-center justify-center gap-5 relative z-10">
        <div className="landing-hero-brand flex flex-col items-center justify-center">
          <img src="/icon-512.png" alt="" className="landing-hero-logo" width={40} height={40} decoding="async" fetchPriority="high" />
          <FillupoWordmark className="landing-hero-wordmark text-2xl sm:text-3xl font-black tracking-[0.12em] text-white font-['Poppins',sans-serif]" />
          <div className="w-full flex items-center justify-center my-1 pointer-events-none">
            <HeartbeatToFormLine size="lg" className="landing-heartbeat" />
          </div>
        </div>
      </div>

      {/* Primary H1 with consistent brand name + real page topic */}
      <h1 className="relative z-10 text-center text-xl font-black tracking-tight text-white sm:text-3xl">
        {t('fillupo – Online Jan Seva & Sarkari Updates', 'fillupo – ऑनलाइन जन सेवा और सरकारी अपडेट')}
      </h1>

      {/* Main headline */}
      <h2 className="landing-hero-title relative z-10 inline-flex max-w-full items-center justify-center rounded-full bg-[#f58220] px-4 py-1.5 text-xs font-black uppercase tracking-wide text-white shadow-lg shadow-orange-950/30 sm:text-sm">
        Bharat&apos;s Digital Legacy
      </h2>

      {/* Description */}
      <p className="landing-hero-description text-zinc-300 text-sm sm:text-base max-w-2xl mx-auto leading-relaxed font-normal relative z-10">
        {t(
          "Connect directly with Jan Seva Kendra operators. Apply for PAN, Notary, Domicile, and certificates, with direct operator UPI details after proof approval.",
          "जन सेवा केंद्र ऑपरेटरों से सीधे जुड़ें। पैन कार्ड, नोटरी शपथ पत्र, निवास प्रमाण पत्र और अन्य सेवाओं के लिए आवेदन करें; काम की पुष्टि के बाद ऑपरेटर की UPI जानकारी देखें।"
        )}
      </p>
      <div className="landing-coverage relative z-10 mt-4 flex w-full justify-center" aria-live="polite">
        <div className="inline-flex max-w-full items-center gap-2 rounded-xl border border-cyan-600/20 bg-cyan-50/70 px-3 py-2 text-left dark:border-cyan-400/30 dark:bg-cyan-400/[0.07]">
          <MapPin className="h-4 w-4 shrink-0 text-sky-600 dark:text-cyan-300" aria-hidden="true" />
          <span className="min-w-0">
            <span className="block text-[11px] font-bold text-slate-900 dark:text-cyan-100">
              {t('State-wise availability', 'राज्यवार उपलब्धता')}
            </span>
            <span className="block break-words text-[10px] text-slate-600 dark:text-slate-300">
              {publicCoverageError
                ? t('Could not load public operator listings.', 'सार्वजनिक ऑपरेटर सूची लोड नहीं हो सकी।')
                : publicCoverageStates === null
                  ? t('Checking public operator listings…', 'सार्वजनिक ऑपरेटर सूची जाँची जा रही है…')
                  : publicCoverageStates.length
                    ? `${publicCoverageStates.join(' · ')} · ${t(
                        publicCoverageStates.length === 1 ? 'public operator listing' : 'public operator listings',
                        'सार्वजनिक ऑपरेटर सूची'
                      )}`
                    : t('No public operator listings yet.', 'अभी कोई सार्वजनिक ऑपरेटर सूची नहीं है।')}
            </span>
          </span>
        </div>
      </div>
      <div className="landing-services" aria-label={t('Available services', 'उपलब्ध सेवाएँ')}>
        <h3>{t('Forms & Documents', 'फॉर्म और दस्तावेज़')}</h3>
        <div className="landing-service-tile"><span aria-hidden="true">▤</span>{t('PAN', 'पैन')}</div>
        <div className="landing-service-tile landing-service-notary"><span aria-hidden="true">✎</span>{t('Notary', 'नोटरी')}</div>
        <div className="landing-service-tile landing-service-domicile"><span aria-hidden="true">⌂</span>{t('Domicile', 'निवास प्रमाणपत्र')}</div>
        <div className="landing-service-tile landing-service-certificate"><span aria-hidden="true">✓</span>{t('Certificates', 'प्रमाणपत्र')}</div>
      </div>
    </div>
  </div>

  <div className="my-8">
    {/* Prominent Red CSC Trust Banner (same as portal) */}
    <div className="mb-4 rounded-2xl bg-gradient-to-r from-red-800 via-rose-700 to-red-900 border border-amber-400/60 ring-1 ring-inset ring-white/10 p-3.5 sm:p-5 text-white shadow-[0_12px_32px_rgba(127,29,29,0.35)] relative overflow-hidden flex flex-col md:flex-row items-center justify-between gap-3 sm:gap-4">
      <div className="absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-amber-300/80 to-transparent pointer-events-none" />

      <div className="flex items-center gap-3 shrink-0 z-10">
        <div className="relative shrink-0">
          <div className="w-13 h-13 sm:w-14 sm:h-14 rounded-2xl bg-gradient-to-br from-amber-200 via-yellow-400 to-amber-600 p-[2.5px] shadow-[0_6px_20px_rgba(251,191,36,0.45)] animate-mascot-3d-float">
            <div className="relative w-full h-full rounded-[13px] bg-gradient-to-b from-[#10203f] to-[#071022] flex items-center justify-center overflow-hidden">
              <MascotWindSwirlsBack />
              <img
                src="/assets/fillupo-3d-mascot.png"
                alt="Fillupo Verified Mascot"
                className="w-10 h-10 sm:w-11 sm:h-11 object-contain select-none relative z-10 drop-shadow-[0_3px_8px_rgba(0,0,0,0.5)]"
                draggable={false}
              />
              <MascotWindSwirlsFront />
            </div>
          </div>
          <span
            className="absolute -bottom-1.5 -right-1.5 w-6 h-6 flex items-center justify-center drop-shadow-[0_2px_6px_rgba(0,0,0,0.5)]"
            aria-label="Golden Verified Badge"
            title="Verified"
          >
            <svg viewBox="0 0 24 24" className="w-6 h-6" aria-hidden="true">
              <defs>
                <linearGradient id="fillupo-gold-seal-home" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#fef08a" />
                  <stop offset="45%" stopColor="#facc15" />
                  <stop offset="100%" stopColor="#b45309" />
                </linearGradient>
              </defs>
              <path
                d="M12 1.6l2.42 1.78 3-.1 1.02 2.83 2.5 1.67-.84 2.88.84 2.88-2.5 1.67-1.02 2.83-3-.1L12 22.4l-2.42-1.78-3 .1-1.02-2.83-2.5-1.67.84-2.88-.84-2.88 2.5-1.67 1.02-2.83 3 .1L12 1.6z"
                fill="url(#fillupo-gold-seal-home)"
                stroke="#78350f"
                strokeWidth="0.9"
              />
              <path
                d="M8.5 12.3l2.35 2.35 4.7-4.8"
                fill="none"
                stroke="#451a03"
                strokeWidth="2.3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
        </div>
        <div>
          <div className="flex items-center gap-2">
            <span className="font-extrabold text-sm sm:text-base tracking-wide text-white">FILLUPO.IN</span>
            <span className="px-1.5 py-0.5 rounded text-[10px] font-extrabold bg-amber-400 text-slate-950 uppercase tracking-wide">
              100% Safe
            </span>
          </div>
          <p className="text-[11px] text-rose-100/95 font-medium">
            {t('Authorized CSC & Jan Seva Network', 'सत्यापित CSC और जन सेवा नेटवर्क')}
          </p>
        </div>
      </div>

      <div className="text-center md:text-left space-y-1 z-10 flex-1 px-1 sm:px-2">
        <h4 className="text-[11px] sm:text-xs font-bold text-amber-200 uppercase tracking-wider">
          {t('Verified Jan Seva Help — Error-Free Form Filling', 'सत्यापित जन सेवा सहायता — बिना त्रुटि फॉर्म भरवाएं')}
        </h4>
        <p className="text-sm sm:text-base font-extrabold text-white leading-snug">
          {t('Need help with any form? Message us directly on Telegram!', 'किसी भी फॉर्म में मदद चाहिए? सीधे Telegram पर मैसेज करें!')}
        </p>
        <div className="flex flex-wrap items-center justify-center md:justify-start gap-x-3.5 gap-y-1 text-[11px] font-medium text-rose-100 pt-0.5">
          <span className="inline-flex items-center gap-1">
            <svg viewBox="0 0 16 16" className="w-3.5 h-3.5 text-amber-300 shrink-0" fill="none" aria-hidden="true">
              <path d="M3.5 8.3l2.8 2.8 6.2-6.2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            {t('Live Preview', 'लाइव प्रीव्यू')}
          </span>
          <span className="inline-flex items-center gap-1">
            <svg viewBox="0 0 16 16" className="w-3.5 h-3.5 text-amber-300 shrink-0" fill="none" aria-hidden="true">
              <path d="M3.5 8.3l2.8 2.8 6.2-6.2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            {t('100% Safe Documents', '100% सुरक्षित दस्तावेज़')}
          </span>
          <span className="inline-flex items-center gap-1">
            <svg viewBox="0 0 16 16" className="w-3.5 h-3.5 text-amber-300 shrink-0" fill="none" aria-hidden="true">
              <path d="M3.5 8.3l2.8 2.8 6.2-6.2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            {t('Official PDF Receipt', 'आधिकारिक PDF रसीद')}
          </span>
        </div>
      </div>

      <div className="shrink-0 z-10 w-full md:w-auto">
        <a
          href="https://t.me/fillupo_india_bot"
          target="_blank"
          rel="noopener noreferrer"
          className="w-full md:w-auto justify-center px-5 py-2.5 rounded-xl bg-gradient-to-b from-amber-300 to-amber-400 hover:from-amber-200 hover:to-amber-300 text-slate-950 font-extrabold text-xs sm:text-sm shadow-[0_6px_18px_rgba(251,191,36,0.35)] border border-amber-200/70 transition-all hover:scale-[1.03] active:scale-[0.98] inline-flex items-center gap-2 whitespace-nowrap"
        >
          <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0 fill-current" aria-hidden="true">
            <path d="M21.94 4.66a1.5 1.5 0 0 0-2.06-1.35L3.1 10.02a1.25 1.25 0 0 0 .08 2.35l4.23 1.4 1.62 5.05a1 1 0 0 0 1.64.44l2.46-2.25 4.38 3.22a1.4 1.4 0 0 0 2.2-.84l2.22-14.2a1.5 1.5 0 0 0 .01-.53ZM9.36 13.68l8.18-5.05-6.43 6.2-.25 2.55-1.5-3.7Z" />
          </svg>
          <span>{t('Message on Telegram', 'Telegram पर मैसेज करें')}</span>
        </a>
      </div>

      <div className="absolute -left-10 -top-10 w-36 h-36 bg-amber-300/15 rounded-full blur-2xl pointer-events-none" />
      <div className="absolute -right-12 -bottom-12 w-44 h-44 bg-black/25 rounded-full blur-2xl pointer-events-none" />
    </div>

    <div className="rounded-3xl border border-cyan-400/20 bg-slate-900/40 p-4 sm:p-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-black uppercase tracking-[0.18em] text-cyan-300">
            {t('Government Updates', 'सरकारी अपडेट')}
          </p>
          <h2 className="mt-1 text-xl font-black text-white sm:text-2xl">
            {t('Government Jobs, Result & Admit Card', 'सरकारी नौकरी, रिजल्ट और एडमिट कार्ड')}
          </h2>
          <p className="mt-2 text-sm text-slate-400">
            {t(
              'Vacancy, result, admit card, exam, admission and scholarship — click a card to open details.',
              'वैकेंसी, रिजल्ट, एडमिट कार्ड, परीक्षा, प्रवेश और छात्रवृत्ति — विवरण खोलने के लिए कार्ड पर क्लिक करें।'
            )}
          </p>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {[
          {
            title: t('Vacancy / Sarkari Naukri', 'वैकेंसी / सरकारी नौकरी'),
            blurb: t('Latest government job openings', 'सरकारी नौकरी की नई भर्तियाँ'),
            href: '/permanent-jobs',
            badge: t('Vacancy', 'वैकेंसी'),
          },
          {
            title: t('Sarkari Result', 'सरकारी रिजल्ट'),
            blurb: t('Latest government exam results', 'सरकारी परीक्षाओं के नए रिजल्ट'),
            href: '/results',
            badge: t('Result', 'रिजल्ट'),
          },
          {
            title: t('Admit Card', 'एडमिट कार्ड'),
            blurb: t('Download exam admit cards', 'परीक्षा के एडमिट कार्ड डाउनलोड करें'),
            href: '/admit-card',
            badge: t('Admit Card', 'एडमिट कार्ड'),
          },
          {
            title: t('Exam / Syllabus', 'परीक्षा / सिलेबस'),
            blurb: t('Exam notifications and syllabus', 'परीक्षा की सूचनाएँ और सिलेबस'),
            href: '/syllabus',
            badge: t('Exam', 'परीक्षा'),
          },
          {
            title: t('Admission', 'एडमिशन'),
            blurb: t('Admission notifications', 'एडमिशन की सूचनाएँ'),
            href: '/admission',
            badge: t('Admission', 'एडमिशन'),
          },
          {
            title: t('Scholarship', 'स्कॉलरशिप'),
            blurb: t('Scholarship and fellowship updates', 'स्कॉलरशिप और फेलोशिप की नई जानकारी'),
            href: '/scholarships',
            badge: t('Scholarship', 'स्कॉलरशिप'),
          },
        ].map((card) => (
          <a
            key={card.href}
            href={card.href}
            className="group rounded-2xl border border-white/10 bg-slate-950/50 p-4 text-left transition hover:border-cyan-400/40 hover:bg-slate-900/80"
          >
            <div className="flex items-start justify-between gap-3">
              <span className="inline-flex rounded-full border border-cyan-400/20 bg-cyan-500/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-cyan-200">
                {card.badge}
              </span>
              <span className="text-slate-500 transition group-hover:text-cyan-300">→</span>
            </div>
            <h3 className="mt-3 text-base font-bold text-white">{card.title}</h3>
            <p className="mt-1 text-sm text-slate-400">{card.blurb}</p>
            <p className="mt-4 text-xs font-semibold text-cyan-300">
              {t('Open updates', 'अपडेट खोलें')}
            </p>
          </a>
        ))}
      </div>
    </div>
  </div>

  <div className="landing-section-heading">
    <h2>{t('Why Join', 'क्यों जुड़ें')}</h2>
  </div>
  {/* Bento feature cards */}
  <div className="landing-feature-grid grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 relative z-10 text-left mt-3 mb-8">

    {/* Card 1: Active Users */}
    <div className="landing-feature-card landing-feature-career relative p-[1.5px] rounded-2xl bg-gradient-to-b from-cyan-300/50 via-cyan-500/20 to-black/80 shadow-[0_16px_32px_-8px_rgba(0,0,0,0.9),0_4px_12px_rgba(6,182,212,0.2)] hover:shadow-[0_22px_40px_-6px_rgba(6,182,212,0.35),0_8px_16px_rgba(0,0,0,0.8)] transition-all duration-300 group hover:-translate-y-1.5 border-b-[3px] border-b-cyan-950/80">
      <div className="bg-gradient-to-b from-[#111927] to-[#080d14] rounded-2xl p-5 space-y-3 relative overflow-hidden h-full flex flex-col justify-between border-t border-t-white/20">
        {/* Top Ambient Sheen */}
        <div className="absolute top-0 inset-x-0 h-16 bg-gradient-to-b from-cyan-400/10 via-transparent to-transparent pointer-events-none" />

        <div className="landing-feature-art flex items-center justify-between relative z-10">
          <span className="landing-feature-glyph" aria-hidden="true">✦</span>


        </div>

        <div className="relative z-10">
          <div className="landing-career-chips">
            <span>{t('Compliance score', 'अनुपालन स्कोर')}</span>
            <span>{t('Earn badges', 'बैज पाएँ')}</span>
            <span>{t('Order network priority', 'ऑर्डर नेटवर्क प्राथमिकता')}</span>
          </div>
          <p className="text-sm font-black text-white leading-snug">Career Growth</p>
          <p className="mt-1 text-[11px] leading-relaxed text-slate-400">Build your compliance score, earn badges and get priority in the order network.</p>
        </div>


      </div>
    </div>

    {/* Card 2: Successfully Submitted Forms */}
    <div className="landing-feature-card landing-feature-screen relative p-[1.5px] rounded-2xl bg-gradient-to-b from-emerald-300/50 via-emerald-500/20 to-black/80 shadow-[0_16px_32px_-8px_rgba(0,0,0,0.9),0_4px_12px_rgba(16,185,129,0.2)] hover:shadow-[0_22px_40px_-6px_rgba(16,185,129,0.35),0_8px_16px_rgba(0,0,0,0.8)] transition-all duration-300 group hover:-translate-y-1.5 border-b-[3px] border-b-emerald-950/80">
      <div className="bg-gradient-to-b from-[#111927] to-[#080d14] rounded-2xl p-5 space-y-3 relative overflow-hidden h-full flex flex-col justify-between border-t border-t-white/20">
        <div className="absolute top-0 inset-x-0 h-16 bg-gradient-to-b from-emerald-400/10 via-transparent to-transparent pointer-events-none" />

        <div className="landing-feature-art flex items-center justify-between relative z-10">
          <span className="landing-feature-glyph" aria-hidden="true">▣</span>


        </div>

        <div className="relative z-10">
          <p className="text-sm font-black text-white leading-snug">Screen Sharing Form Filling</p>
          <p className="mt-1 text-[11px] leading-relaxed text-slate-400">Guide citizens live with secure screen sharing while filling forms.</p>
        </div>


      </div>
    </div>

    {/* Card 3: Active Jan Seva Kendras */}
    <div className="landing-feature-card landing-feature-earning relative p-[1.5px] rounded-2xl bg-gradient-to-b from-amber-300/50 via-amber-500/20 to-black/80 shadow-[0_16px_32px_-8px_rgba(0,0,0,0.9),0_4px_12px_rgba(245,158,11,0.2)] hover:shadow-[0_22px_40px_-6px_rgba(245,158,11,0.35),0_8px_16px_rgba(0,0,0,0.8)] transition-all duration-300 group hover:-translate-y-1.5 border-b-[3px] border-b-amber-950/80">
      <div className="bg-gradient-to-b from-[#111927] to-[#080d14] rounded-2xl p-5 space-y-3 relative overflow-hidden h-full flex flex-col justify-between border-t border-t-white/20">
        <div className="absolute top-0 inset-x-0 h-16 bg-gradient-to-b from-amber-400/10 via-transparent to-transparent pointer-events-none" />

        <div className="landing-feature-art flex items-center justify-between relative z-10">
          <span className="landing-feature-glyph" aria-hidden="true">₹</span>


        </div>

        <div className="relative z-10">
          <p className="text-sm font-black text-white leading-snug">Earning Opportunity</p>
          <p className="mt-1 text-[11px] leading-relaxed text-slate-400">Earn a service fee on every completed order with a transparent wallet and payouts.</p>
        </div>


      </div>
    </div>

    {/* Card 4: Connected Members */}
    <div className="landing-feature-card landing-feature-secure relative p-[1.5px] rounded-2xl bg-gradient-to-b from-purple-300/50 via-purple-500/20 to-black/80 shadow-[0_16px_32px_-8px_rgba(0,0,0,0.9),0_4px_12px_rgba(168,85,247,0.2)] hover:shadow-[0_22px_40px_-6px_rgba(168,85,247,0.35),0_8px_16px_rgba(0,0,0,0.8)] transition-all duration-300 group hover:-translate-y-1.5 border-b-[3px] border-b-purple-950/80">
      <div className="bg-gradient-to-b from-[#111927] to-[#080d14] rounded-2xl p-5 space-y-3 relative overflow-hidden h-full flex flex-col justify-between border-t border-t-white/20">
        <div className="absolute top-0 inset-x-0 h-16 bg-gradient-to-b from-purple-400/10 via-transparent to-transparent pointer-events-none" />

        <div className="landing-feature-art flex items-center justify-between relative z-10">
          <span className="landing-feature-glyph" aria-hidden="true">✓</span>


        </div>

        <div className="relative z-10">
          <p className="text-sm font-black text-white leading-snug">Secure Platform</p>
          <p className="mt-1 text-[11px] leading-relaxed text-slate-400">OTP login, verified profiles and pay-after-proof. No hidden charges.</p>
        </div>


      </div>
    </div>

  </div>

  {/* PHOTO & PDF TOOLS CARD (9 tools, lazy-loaded on click, no login, no upload) */}
  <div id="photo-pdf-tools" className="landing-tools mx-auto w-full max-w-4xl scroll-mt-24 text-left">
    <button
      type="button"
      onClick={() => setIsToolsHubOpen(value => !value)}
      aria-expanded={isToolsHubOpen}
      className="landing-tools-button group relative w-full overflow-hidden rounded-2xl border border-fuchsia-400/30 bg-gradient-to-r from-fuchsia-500/10 via-purple-500/5 to-slate-900/80 p-[1.5px] shadow-[0_14px_34px_-18px_rgba(217,70,239,0.55)] transition-all hover:-translate-y-0.5 hover:border-fuchsia-300/60"
    >
      <span className="landing-tools-content flex w-full flex-col items-start gap-3 rounded-2xl bg-[#0A0D16]/95 p-4 sm:flex-row sm:items-center sm:p-5">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-fuchsia-400/30 bg-fuchsia-500/15 text-fuchsia-300">
          <Sparkles className="h-5 w-5" />
        </span>
        <span className="min-w-0 flex-1 text-left">
          <span className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-black text-white sm:text-base">
              {t('Photo & PDF Tools', 'फोटो और PDF टूल्स')}
            </span>
            <span className="rounded-full border border-fuchsia-400/30 bg-fuchsia-500/10 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide text-fuchsia-200">
              {t('9 tools', '9 टूल्स')}
            </span>
            <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide text-emerald-300">
              {t('Free · No login', 'मुफ़्त · बिना लॉगिन')}
            </span>
            <span className="rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide text-cyan-300">
              {t('No upload', 'कोई अपलोड नहीं')}
            </span>
          </span>
          <span className="mt-1 block text-[11px] leading-relaxed text-slate-400">
            {t(
              'Compress, resize, crop, remove background, convert PDF, merge or split — all inside your browser.',
              'कंप्रेस, रीसाइज़, क्रॉप, बैकग्राउंड रिमूव, PDF कन्वर्ट, मर्ज या स्प्लिट — सब आपके ब्राउज़र में।'
            )}
          </span>
        </span>
        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-fuchsia-400/30 bg-fuchsia-500/10 px-3 py-2 text-[11px] font-black text-fuchsia-200 transition group-hover:bg-fuchsia-500/20">
          <span>{isToolsHubOpen ? t('Close tools', 'टूल्स बंद करें') : t('Open tools', 'टूल्स खोलें')}</span>
          <ChevronUp className={`h-3.5 w-3.5 transition-transform ${isToolsHubOpen ? '' : 'rotate-180'}`} />
        </span>
      </span>
    </button>

    {isToolsHubOpen && (
      <div className="mt-3">
        <Suspense fallback={<LazyFeatureFallback />}>
          <FileToolsHub language={lang} onClose={() => setIsToolsHubOpen(false)} />
        </Suspense>
      </div>
    )}
  </div>

  {/* ========================================================================= */}
  {/* 3 LARGE ULTRA-PREMIUM PORTAL ACCESS CARDS (CUTTING-EDGE UI/UX)            */}
  {/* ========================================================================= */}
  <div className="landing-portals grid grid-cols-1 md:grid-cols-3 gap-8 text-left">

    {/* PORTAL 1: Citizen / Client Portal */}
    <div className="landing-portal-card landing-portal-citizen relative p-[2px] rounded-3xl bg-gradient-to-b from-cyan-400/80 via-blue-500/40 to-indigo-600/60 hover:from-cyan-300 hover:via-sky-400 hover:to-indigo-400 shadow-[0_20px_50px_-10px_rgba(6,182,212,0.25)] hover:shadow-[0_25px_60px_-10px_rgba(6,182,212,0.45)] transition-all duration-500 group hover:-translate-y-2.5 flex flex-col justify-between">

      {/* 1. Citizen portal icon */}
      <div className="landing-portal-art landing-portal-art-citizen"><span className="landing-portal-glyph" aria-hidden="true">▤</span></div>

      {/* 2. CITIZEN PORTAL CARD CONTENT (CHILD 2 OF PORTAL 1) */}
      <div className="landing-portal-body bg-[#080D17]/95 backdrop-blur-2xl rounded-b-[22px] p-7 sm:p-8 pt-5 flex flex-col justify-between flex-1 relative overflow-hidden border border-white/[0.08] border-t-0 shadow-[inset_0_-2px_4px_rgba(0,0,0,0.8)] space-y-6">
        <div>
          <h3 className="text-2xl sm:text-3xl font-black text-white tracking-tight group-hover:text-cyan-300 transition-colors">
            {t('Citizen & Client', 'नागरिक एवं क्लाइंट')}
          </h3>
          <p className="text-xs text-zinc-400 mt-1">
            {t('Direct Jan Seva Kendra citizen applications & instant tracking', 'सीधे जन सेवा केंद्र से आवेदन एवं लाइव ट्रैकिंग')}
          </p>
        </div>

        {/* High-Value Feature Micro-Cards */}
        <div className="space-y-2.5 pt-1">
          <div className="flex items-center gap-3 p-2.5 rounded-xl bg-white/[0.03] border border-white/[0.06] hover:bg-white/[0.06] transition-colors">
            <div className="w-7 h-7 rounded-lg bg-cyan-500/10 border border-cyan-500/25 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-4 h-4 text-cyan-400" />
            </div>
            <span className="text-xs text-zinc-200 font-medium">
              {t('Direct UPI to the assigned operator', 'निर्धारित ऑपरेटर को सीधे UPI भुगतान')}
            </span>
          </div>

          <div className="flex items-center gap-3 p-2.5 rounded-xl bg-white/[0.03] border border-white/[0.06] hover:bg-white/[0.06] transition-colors">
            <div className="w-7 h-7 rounded-lg bg-cyan-500/10 border border-cyan-500/25 flex items-center justify-center shrink-0">
              <PhoneCall className="w-4 h-4 text-cyan-400" />
            </div>
            <span className="text-xs text-zinc-200 font-medium">
              {t('Direct Operator Audio Call & Live Chat', 'ऑपरेटर से सीधी कॉल व लाइव चैट सुविधा')}
            </span>
          </div>

          <div className="flex items-center gap-3 p-2.5 rounded-xl bg-white/[0.03] border border-white/[0.06] hover:bg-white/[0.06] transition-colors">
            <div className="w-7 h-7 rounded-lg bg-cyan-500/10 border border-cyan-500/25 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-4 h-4 text-cyan-400" />
            </div>
            <span className="text-xs text-zinc-200 font-medium">
              {t('Verify Official Receipt Photo Before Paying', 'काम पूरा होने की रसीद जांचकर ही भुगतान करें')}
            </span>
          </div>
        </div>

        {/* Interactive State-Of-The-Art Action Button */}
        <div className="pt-2 relative z-10">
          <button
            onClick={() => onOpenRole('client')}
            className="landing-portal-cta w-full py-4 rounded-2xl bg-gradient-to-r from-cyan-500 via-blue-600 to-indigo-600 hover:from-cyan-400 hover:via-blue-500 hover:to-indigo-500 text-white font-black text-sm shadow-xl shadow-cyan-500/25 flex items-center justify-center gap-2.5 transition-all duration-300 active:scale-[0.98] group/btn cursor-pointer"
          >
            <span>{t('Open Citizen Dashboard', 'नागरिक डैशबोर्ड खोलें')}</span>
            <ArrowRight className="w-4 h-4 text-white group-hover/btn:translate-x-1 transition-transform" />
          </button>
          <p className="mt-2 text-center text-[10px] font-semibold text-slate-400">
            {t('Browse as guest · Login only to send, chat or pay', 'गेस्ट के रूप में देखें · भेजने, चैट या भुगतान के लिए लॉगिन')}
          </p>
          <PortalVideoLink href={PORTAL_VIDEOS.citizen} label="Citizen Registration Video (Hindi)" accent="cyan" />
        </div>
      </div>
    </div>

    {/* PORTAL 2: Jan Seva Kendra (VLE) */}
    <div className="landing-portal-card landing-portal-kendra relative p-[2px] rounded-3xl bg-gradient-to-b from-violet-400/80 via-purple-500/40 to-indigo-600/60 hover:from-violet-300 hover:via-purple-400 hover:to-indigo-400 shadow-[0_20px_50px_-10px_rgba(168,85,247,0.25)] hover:shadow-[0_25px_60px_-10px_rgba(168,85,247,0.45)] transition-all duration-500 group hover:-translate-y-2.5 flex flex-col justify-between">

      {/* 1. Jan Seva portal icon */}
      <div className="landing-portal-art landing-portal-art-kendra"><span className="landing-portal-glyph" aria-hidden="true">⌂</span></div>

      {/* 2. JAN SEVA KENDRA CARD CONTENT (CHILD 2 OF PORTAL 2) */}
      <div className="landing-portal-body bg-[#090612]/95 backdrop-blur-2xl rounded-b-[22px] p-7 sm:p-8 pt-5 flex flex-col justify-between flex-1 relative overflow-hidden border border-white/[0.08] border-t-0 shadow-[inset_0_-2px_4px_rgba(0,0,0,0.8)] space-y-6">
        <div>
          <h3 className="text-2xl sm:text-3xl font-black text-white tracking-tight group-hover:text-purple-300 transition-colors">
            {t('Jan Seva Kendra Operator', 'जन सेवा केंद्र ऑपरेटर (CSC VLE)')}
          </h3>
          <p className="text-xs text-zinc-400 mt-1">
            {t('Official CSC digital center order processing & instant dispatch', 'आधिकारिक सीएससी केंद्र आर्डर प्रबंधन एवं सुरक्षित डिलीवरी')}
          </p>
        </div>

        {/* High-Value Feature Micro-Cards */}
        <div className="space-y-2.5 pt-1">
          <div className="flex items-center gap-3 p-2.5 rounded-xl bg-white/[0.03] border border-white/[0.06] hover:bg-white/[0.06] transition-colors">
            <div className="w-7 h-7 rounded-lg bg-purple-500/10 border border-purple-500/25 flex items-center justify-center shrink-0">
              <Zap className="w-4 h-4 text-purple-400" />
            </div>
            <span className="text-xs text-zinc-200 font-medium">
              {t('Live In-App Order Alerts', 'ऐप में तुरंत ऑर्डर अपडेट')}
            </span>
          </div>

          <div className="flex items-center gap-3 p-2.5 rounded-xl bg-white/[0.03] border border-white/[0.06] hover:bg-white/[0.06] transition-colors">
            <div className="w-7 h-7 rounded-lg bg-purple-500/10 border border-purple-500/25 flex items-center justify-center shrink-0">
              <Camera className="w-4 h-4 text-purple-400" />
            </div>
            <span className="text-xs text-zinc-200 font-medium">
              {t('1-Click Camera & Gallery Proof Photo Upload', '1-क्लिक में लाइव फोटो व रसीद अपलोड')}
            </span>
          </div>

          <div className="flex items-center gap-3 p-2.5 rounded-xl bg-white/[0.03] border border-white/[0.06] hover:bg-white/[0.06] transition-colors">
            <div className="w-7 h-7 rounded-lg bg-purple-500/10 border border-purple-500/25 flex items-center justify-center shrink-0">
              <Smartphone className="w-4 h-4 text-purple-400" />
            </div>
            <span className="text-xs text-zinc-200 font-medium">
              {t('Share Documents & PDFs via WhatsApp', 'WhatsApp से दस्तावेज़ और PDF साझा करें')}
            </span>
          </div>
        </div>

        {/* Interactive State-Of-The-Art Action Button */}
        <div className="pt-2 relative z-10">
          <button
            onClick={() => onOpenRole('vle')}
            className="landing-portal-cta w-full py-4 rounded-2xl bg-gradient-to-r from-violet-600 via-purple-600 to-indigo-600 hover:from-violet-500 hover:via-purple-500 hover:to-indigo-500 text-white font-black text-sm shadow-xl shadow-purple-500/25 flex items-center justify-center gap-2.5 transition-all duration-300 active:scale-[0.98] group/btn cursor-pointer"
          >
            <Lock className="w-4 h-4 text-purple-200" />
            <span>{t('Login / Register as Jan Seva Operator', 'जन सेवा ऑपरेटर के रूप में लॉगिन / रजिस्टर करें')}</span>
            <ArrowRight className="w-4 h-4 text-white group-hover/btn:translate-x-1 transition-transform ml-1" />
          </button>
          <PortalVideoLink href={PORTAL_VIDEOS.janSeva} label="Jan Seva Kendra Registration Video (Hindi)" accent="purple" />
        </div>
      </div>
    </div>

    {/* PORTAL 3: Form Filler Expert */}
    <div className="landing-portal-card landing-portal-expert relative p-[2px] rounded-3xl bg-gradient-to-b from-emerald-400/80 via-teal-500/40 to-cyan-600/60 hover:from-emerald-300 hover:via-teal-400 hover:to-cyan-400 shadow-[0_20px_50px_-10px_rgba(16,185,129,0.25)] hover:shadow-[0_25px_60px_-10px_rgba(16,185,129,0.45)] transition-all duration-500 group hover:-translate-y-2.5 flex flex-col justify-between">

      {/* 1. Form expert portal icon */}
      <div className="landing-portal-art landing-portal-art-expert"><span className="landing-portal-glyph" aria-hidden="true">✎</span></div>

      {/* 2. FORM FILLER EXPERT CARD CONTENT (CHILD 2 OF PORTAL 3) */}
      <div className="landing-portal-body bg-[#030C09]/95 backdrop-blur-2xl rounded-b-[22px] p-7 sm:p-8 pt-5 flex flex-col justify-between flex-1 relative overflow-hidden border border-white/[0.08] border-t-0 shadow-[inset_0_-2px_4px_rgba(0,0,0,0.8)] space-y-6">
        <div>
          <h3 className="text-2xl sm:text-3xl font-black text-white tracking-tight group-hover:text-emerald-300 transition-colors">
            {t('Form Filler Expert', 'फॉर्म फिलर एक्सपर्ट')}
          </h3>
          <p className="text-xs text-zinc-400 mt-1">
            {t('Competitive exam & government job application bidding', 'प्रतियोगी परीक्षा एवं सरकारी भर्ती फॉर्म आवेदन')}
          </p>
        </div>

        {/* High-Value Feature Micro-Cards */}
        <div className="space-y-2.5 pt-1">
          <div className="flex items-center gap-3 p-2.5 rounded-xl bg-white/[0.03] border border-white/[0.06] hover:bg-white/[0.06] transition-colors">
            <div className="w-7 h-7 rounded-lg bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-center shrink-0">
              <FileText className="w-4 h-4 text-emerald-400" />
            </div>
            <span className="text-xs text-zinc-200 font-medium">
              {t('Custom Exam Form Bidding & Order Queue', 'कस्टम परीक्षा फॉर्म बिडिंग एवं आर्डर कतार')}
            </span>
          </div>

          <div className="flex items-center gap-3 p-2.5 rounded-xl bg-white/[0.03] border border-white/[0.06] hover:bg-white/[0.06] transition-colors">
            <div className="w-7 h-7 rounded-lg bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-center shrink-0">
              <PhoneCall className="w-4 h-4 text-emerald-400" />
            </div>
            <span className="text-xs text-zinc-200 font-medium">
              {t('Live Direct Operator Call Panel with Citizen', 'नागरिक के साथ लाइव ऑडियो कॉल सुविधा')}
            </span>
          </div>

          <div className="flex items-center gap-3 p-2.5 rounded-xl bg-white/[0.03] border border-white/[0.06] hover:bg-white/[0.06] transition-colors">
            <div className="w-7 h-7 rounded-lg bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
            </div>
            <span className="text-xs text-zinc-200 font-medium">
              {t('Direct UPI payment; recipient confirmation required', 'सीधा UPI भुगतान; प्राप्तकर्ता की पुष्टि आवश्यक')}
            </span>
          </div>
        </div>

        {/* Interactive State-Of-The-Art Action Button */}
        <div className="pt-2 relative z-10">
          <button
            onClick={() => onOpenRole('form_filler')}
            className="landing-portal-cta w-full py-4 rounded-2xl bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-700 hover:from-emerald-500 hover:via-teal-500 hover:to-cyan-600 text-white font-black text-sm shadow-xl shadow-emerald-500/25 flex items-center justify-center gap-2.5 transition-all duration-300 active:scale-[0.98] group/btn cursor-pointer"
          >
            <FileText className="w-4 h-4 text-emerald-200" />
            <span>{t('Login / Register as Form Filler Expert', 'फॉर्म फिलर एक्सपर्ट के रूप में लॉगिन / रजिस्टर करें')}</span>
            <ArrowRight className="w-4 h-4 text-white group-hover/btn:translate-x-1 transition-transform ml-1" />
          </button>
          <PortalVideoLink href={PORTAL_VIDEOS.formExpert} label="Form Expert Registration Video (Hindi)" accent="emerald" />
        </div>
      </div>
    </div>

  </div>

  {/* 🛡️ Platform Admin — Bot Attack Log (ADMIN_TOKEN required) */}
  {isAdminConsoleAvailableLocally() && (
    <div className="flex justify-center">
      <button
        onClick={() => onOpenAdmin()}
        title="Restricted to authorized platform admin only"
        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/[0.02] hover:bg-white/[0.08] border border-white/[0.06] text-slate-500 hover:text-rose-300 text-[11px] font-bold tracking-wide transition-all"
      >
        <ShieldAlert className="w-3.5 h-3.5" />
        <span>{t('Platform Admin • Security Console', 'प्लेटफ़ॉर्म एडमिन • सुरक्षा कंंसोल')}</span>
      </button>
    </div>
  )}
</main>
  );
}
