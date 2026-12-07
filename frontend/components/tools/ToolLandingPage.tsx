import { lazy, Suspense, useEffect, useState } from 'react';
import type { ComponentType, LazyExoticComponent } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Crop,
  FileDown,
  FileImage,
  Home,
  ImageDown,
  Images,
  Loader2,
  Merge,
  Scaling,
  Scissors,
  ShieldCheck,
  Sparkles,
  Star,
  Wand2
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { applyDocumentLanguage, readStoredLanguage, storeLanguage } from '../../language';
import toolPagesData from '../../toolPages.json';
import type { Language, ToolId, ToolProps } from './shared/types';
import ToolReviews from './ToolReviews';
import type { ToolReviewSummary } from '../../services/toolReviewApi';
import { FillupoWordmark } from '../FillupoWordmark';

const ImageCompressTool = lazy(() => import('./ImageCompressTool'));
const ImageResizeTool = lazy(() => import('./ImageResizeTool'));
const CropTool = lazy(() => import('./CropTool'));
const BackgroundRemoverTool = lazy(() => import('./BackgroundRemoverTool'));
const PdfCompressTool = lazy(() => import('./PdfCompressTool'));
const PdfToImageTool = lazy(() => import('./PdfToImageTool'));
const JpgToPdfTool = lazy(() => import('./JpgToPdfTool'));
const MergePdfTool = lazy(() => import('./MergePdfTool'));
const SplitPdfTool = lazy(() => import('./SplitPdfTool'));

type ToolPageFaq = {
  q: string;
  qHi: string;
  a: string;
  aHi: string;
};

type ToolPageSize = {
  label: string;
  labelHi: string;
  value: string;
};

type ToolPage = {
  slug: ToolId;
  name: string;
  nameHi: string;
  h1: string;
  h1Hi: string;
  intro: string;
  introHi: string;
  metaTitle: string;
  metaDescription: string;
  keywords: string[];
  uses?: Array<{ en: string; hi: string }>;
  sizePresets?: ToolPageSize[];
  steps: Array<{ en: string; hi: string }>;
  faqs: ToolPageFaq[];
  related: ToolId[];
};

const TOOL_PAGES = toolPagesData as ToolPage[];

const TOOL_COMPONENTS: Record<ToolId, LazyExoticComponent<ComponentType<ToolProps>>> = {
  'image-compress': ImageCompressTool,
  'image-resize': ImageResizeTool,
  'image-crop': CropTool,
  'background-remover': BackgroundRemoverTool,
  'pdf-compress': PdfCompressTool,
  'pdf-to-image': PdfToImageTool,
  'jpg-to-pdf': JpgToPdfTool,
  'merge-pdf': MergePdfTool,
  'split-pdf': SplitPdfTool
};

const TOOL_ICONS: Record<ToolId, LucideIcon> = {
  'image-compress': ImageDown,
  'image-resize': Scaling,
  'image-crop': Crop,
  'background-remover': Wand2,
  'pdf-compress': FileDown,
  'pdf-to-image': FileImage,
  'jpg-to-pdf': Images,
  'merge-pdf': Merge,
  'split-pdf': Scissors
};

export default function ToolLandingPage({
  slug,
  initialLanguage
}: {
  slug: ToolId;
  initialLanguage?: 'en' | 'hi';
}) {
  const [language, setLanguage] = useState<Language>(() =>
    initialLanguage ? (initialLanguage === 'hi' ? 'HI' : 'EN') : readStoredLanguage()
  );
  const [reviewSummary, setReviewSummary] = useState<ToolReviewSummary | null>(null);
  const tool = TOOL_PAGES.find(entry => entry.slug === slug) || TOOL_PAGES[0];
  const ActiveTool = TOOL_COMPONENTS[tool.slug];
  const Icon = TOOL_ICONS[tool.slug];
  const related = tool.related
    .map(id => TOOL_PAGES.find(entry => entry.slug === id))
    .filter((entry): entry is ToolPage => Boolean(entry));
  const tr = (en: string, hi: string) => (language === 'HI' ? hi : en);

  useEffect(() => {
    const hi = language === 'HI';
    if (initialLanguage) storeLanguage(hi ? 'HI' : 'EN');
    applyDocumentLanguage(language);
    document.title = hi ? `${tool.h1Hi} | fillupo.in` : tool.metaTitle;
    const description = hi ? tool.introHi : tool.metaDescription;
    let meta = document.querySelector('meta[name="description"]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.setAttribute('name', 'description');
      document.head.appendChild(meta);
    }
    meta.setAttribute('content', description);
    const canonical = document.querySelector('link[rel="canonical"]');
    if (canonical) {
      canonical.setAttribute('href', `https://fillupo.in${hi ? '/hi' : ''}/tools/${tool.slug}`);
    }
  }, [language, tool, initialLanguage]);

  const toggleLanguage = () => {
    const next: Language = language === 'HI' ? 'EN' : 'HI';
    storeLanguage(next);
    setLanguage(next);
  };

  const openAllTools = () => {
    window.location.href = '/#photo-pdf-tools';
  };

  return (
    <div className="min-h-screen bg-[#07090e] text-slate-100">
      <header className="sticky top-0 z-50 border-b border-slate-800/70 bg-[#07090e]/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <a href="/" className="inline-flex min-w-0 items-center gap-2.5 text-lg font-black tracking-tight sm:text-xl" aria-label="fillupo.in home">
            <img src="/icon-512.png" alt="fillupo.in logo" width={36} height={36} className="h-9 w-9 shrink-0 rounded-xl" />
            <span className="truncate"><FillupoWordmark /><span className="text-slate-500">.in</span></span>
          </a>
          <nav className="flex shrink-0 items-center gap-1.5 text-xs font-bold sm:gap-2 sm:text-sm" aria-label="Main navigation">
            <a href="/" className="hidden items-center gap-1.5 rounded-xl px-2 py-1.5 text-slate-300 hover:bg-slate-900 hover:text-white sm:inline-flex">
              <Home className="h-3.5 w-3.5" />
              {tr('Home', 'होम')}
            </a>
            <a href="/#photo-pdf-tools" className="hidden rounded-xl px-2 py-1.5 text-slate-300 hover:bg-slate-900 hover:text-white md:inline-flex">
              {tr('All tools', 'सभी टूल्स')}
            </a>
            <button
              type="button"
              onClick={toggleLanguage}
              className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-slate-200 transition hover:border-fuchsia-500/60"
            >
              {language === 'HI' ? 'English' : 'हिंदी'}
            </button>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
        <nav className="flex flex-wrap items-center gap-2 pt-5 text-xs text-slate-500" aria-label="Breadcrumb">
          <a href="/" className="hover:text-fuchsia-300">{tr('Home', 'होम')}</a>
          <span aria-hidden="true">/</span>
          <a href="/#photo-pdf-tools" className="hover:text-fuchsia-300">{tr('Photo & PDF Tools', 'फोटो और PDF टूल्स')}</a>
          <span aria-hidden="true">/</span>
          <span className="text-slate-300">{tr(tool.name, tool.nameHi)}</span>
        </nav>

        <section className="pb-5 pt-7 text-center sm:pt-10">
          <div className="flex flex-wrap items-center justify-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-fuchsia-400/30 bg-fuchsia-500/10 px-2.5 py-1 text-[10px] font-black uppercase tracking-wide text-fuchsia-200">
              <Sparkles className="h-3 w-3" />
              {tr('Free · No login', 'मुफ़्त · बिना लॉगिन')}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-[10px] font-black uppercase tracking-wide text-emerald-300">
              <ShieldCheck className="h-3 w-3" />
              {tr('No file upload', 'कोई फाइल अपलोड नहीं')}
            </span>
          </div>
          <h1 className="mx-auto mt-4 max-w-4xl text-3xl font-black leading-[1.06] tracking-tight text-white sm:text-5xl">
            {tr(tool.h1, tool.h1Hi)}
          </h1>
          <p className="mx-auto mt-3 max-w-3xl text-sm leading-relaxed text-slate-400 sm:text-base">
            {tr(tool.intro, tool.introHi)}
          </p>
          <a
            href="#reviews"
            className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-slate-800 bg-slate-900/60 px-3 py-1.5 text-[11px] font-bold text-slate-300 transition hover:border-amber-400/40 hover:text-amber-200"
          >
            <span className="inline-flex items-center gap-0.5" aria-hidden="true">
              {[1, 2, 3, 4, 5].map(star => (
                <Star
                  key={star}
                  className={`h-3.5 w-3.5 ${
                    reviewSummary && reviewSummary.count > 0 && reviewSummary.average >= star - 0.25
                      ? 'fill-amber-400 text-amber-400'
                      : 'fill-transparent text-slate-600'
                  }`}
                />
              ))}
            </span>
            <span>
              {reviewSummary && reviewSummary.count > 0
                ? `${reviewSummary.average.toFixed(1)} (${reviewSummary.count} ${tr(reviewSummary.count === 1 ? 'review' : 'reviews', 'समीक्षा')})`
                : tr('New · Be the first to review', 'नया · पहली समीक्षा लिखें')}
            </span>
          </a>
        </section>

        <section id="tool" className="scroll-mt-24">
          <Suspense
            fallback={
              <div className="flex min-h-44 items-center justify-center gap-2 rounded-3xl border border-fuchsia-500/25 bg-slate-950/95 text-sm text-slate-400">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>{tr('Loading tool…', 'टूल लोड हो रहा है…')}</span>
              </div>
            }
          >
            <ActiveTool language={language} onBack={openAllTools} />
          </Suspense>
        </section>

        <ToolReviews slug={tool.slug} language={language} onSummary={setReviewSummary} />

        <section className="mt-8 grid gap-5 border-t border-slate-800/80 pt-8 lg:grid-cols-[1.05fr_.95fr]">
          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.18em] text-fuchsia-300">
              {tr('How to use', 'कैसे इस्तेमाल करें')}
            </p>
            <h2 className="mt-2 text-xl font-black text-white sm:text-2xl">
              {tr(`${tool.name} in 4 simple steps`, `${tool.nameHi} — 4 आसान स्टेप`)}
            </h2>
            <ol className="mt-4 space-y-2.5">
              {tool.steps.map((step, index) => (
                <li key={step.en} className="flex items-start gap-3 rounded-2xl border border-slate-800 bg-slate-900/60 p-3.5">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-fuchsia-400/30 bg-fuchsia-500/10 text-[11px] font-black text-fuchsia-200">
                    {index + 1}
                  </span>
                  <span className="text-xs leading-relaxed text-slate-300 sm:text-sm">{tr(step.en, step.hi)}</span>
                </li>
              ))}
            </ol>
          </div>

          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.18em] text-fuchsia-300">
              {tr('Why fillupo.in', 'fillupo.in क्यों')}
            </p>
            <h2 className="mt-2 text-xl font-black text-white sm:text-2xl">
              {tr('Private, free and browser-only', 'प्राइवेट, फ्री और सिर्फ ब्राउज़र में')}
            </h2>
            <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-1">
              {[
                {
                  en: 'Your files stay on your device. Nothing is uploaded to our server.',
                  hi: 'आपकी फाइलें आपके डिवाइस पर रहती हैं। हमारे सर्वर पर कुछ अपलोड नहीं होता।'
                },
                {
                  en: 'No login, no sign-up and no watermark on the downloaded file.',
                  hi: 'कोई लॉगिन, साइन-अप या डाउनलोड फाइल पर वॉटरमार्क नहीं।'
                },
                {
                  en: 'Works on Android, iPhone, Windows, Mac and Chromebook browsers.',
                  hi: 'Android, iPhone, Windows, Mac और Chromebook ब्राउज़र पर चलता है।'
                },
                {
                  en: 'Honest limits: if a target cannot be reached, the real result is shown.',
                  hi: 'सच्ची सीमाएँ: टारगेट न मिले तो असली नतीजा दिखाया जाता है।'
                }
              ].map(item => (
                <p key={item.en} className="flex items-start gap-2 rounded-2xl border border-slate-800 bg-slate-900/50 p-3 text-[11px] leading-relaxed text-slate-300 sm:text-xs">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                  <span>{tr(item.en, item.hi)}</span>
                </p>
              ))}
            </div>
          </div>
        </section>

        {tool.uses?.length || tool.sizePresets?.length ? (
          <section className="mt-8 border-t border-slate-800/80 pt-8">
            <p className="text-[10px] font-black uppercase tracking-[0.18em] text-fuchsia-300">
              {tr('Popular uses', 'लोकप्रिय उपयोग')}
            </p>
            <h2 className="mt-2 text-xl font-black text-white sm:text-2xl">
              {tr('Popular Uses & Supported Sizes', 'लोकप्रिय उपयोग और साइज़')}
            </h2>
            {tool.uses?.length ? (
              <ul className="mt-4 grid gap-2.5 sm:grid-cols-2">
                {tool.uses.map(item => (
                  <li
                    key={item.en}
                    className="flex items-start gap-2 rounded-2xl border border-slate-800 bg-slate-900/50 p-3 text-[11px] leading-relaxed text-slate-300 sm:text-xs"
                  >
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                    <span>{tr(item.en, item.hi)}</span>
                  </li>
                ))}
              </ul>
            ) : null}
            {tool.sizePresets?.length ? (
              <div className="mt-4 overflow-x-auto rounded-2xl border border-slate-800">
                <table className="w-full min-w-[420px] border-collapse text-left text-[11px] sm:text-xs">
                  <thead>
                    <tr className="bg-fuchsia-500/10 text-[10px] uppercase tracking-wide text-fuchsia-200">
                      <th className="px-4 py-3 font-black">{tr('Use', 'उपयोग')}</th>
                      <th className="px-4 py-3 font-black">{tr('Size / limit', 'साइज़ / सीमा')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tool.sizePresets.map(item => (
                      <tr key={item.label} className="border-t border-slate-800/80">
                        <td className="px-4 py-3 font-bold text-white">{tr(item.label, item.labelHi)}</td>
                        <td className="px-4 py-3 text-slate-300">{item.value}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : null}
            <p className="mt-3 text-[11px] leading-relaxed text-slate-500">
              {tr(
                'Exact requirements vary by form. Always confirm in the official notification.',
                'हर फॉर्म की ज़रूरत अलग होती है। आधिकारिक नोटिफिकेशन में ज़रूर पुष्टि करें।'
              )}
            </p>
          </section>
        ) : null}

        <section className="mt-8 border-t border-slate-800/80 pt-8">
          <p className="text-[10px] font-black uppercase tracking-[0.18em] text-fuchsia-300">
            {tr('Frequently asked questions', 'अक्सर पूछे जाने वाले सवाल')}
          </p>
          <h2 className="mt-2 text-xl font-black text-white sm:text-2xl">
            {tr(`${tool.name} FAQ`, `${tool.nameHi} FAQ`)}
          </h2>
          <div className="mt-4 grid gap-2.5 lg:grid-cols-2">
            {tool.faqs.map(faq => (
              <details key={faq.q} className="group rounded-2xl border border-slate-800 bg-slate-900/60 px-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 py-3.5 text-xs font-black text-white sm:text-sm">
                  <span>{tr(faq.q, faq.qHi)}</span>
                  <span className="text-lg leading-none text-fuchsia-300 group-open:hidden">+</span>
                  <span className="hidden text-lg leading-none text-fuchsia-300 group-open:inline">−</span>
                </summary>
                <p className="pb-3.5 text-xs leading-relaxed text-slate-400">{tr(faq.a, faq.aHi)}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="mt-8 border-t border-slate-800/80 pt-8">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.18em] text-fuchsia-300">
                {tr('Related tools', 'जुड़े हुए टूल्स')}
              </p>
              <h2 className="mt-2 text-xl font-black text-white sm:text-2xl">
                {tr('More free photo & PDF tools', 'और फ्री फोटो और PDF टूल्स')}
              </h2>
            </div>
            <a href="/#photo-pdf-tools" className="inline-flex items-center gap-1.5 text-xs font-black text-fuchsia-300 hover:text-fuchsia-200">
              {tr('View all 9 tools', 'सभी 9 टूल्स देखें')}
              <ArrowRight className="h-3.5 w-3.5" />
            </a>
          </div>
          <div className="mt-4 grid gap-2.5 sm:grid-cols-3">
            {related.map(entry => {
              const RelatedIcon = TOOL_ICONS[entry.slug];
              return (
                <a
                  key={entry.slug}
                  href={`/tools/${entry.slug}`}
                  className="group flex items-start gap-3 rounded-2xl border border-slate-800 bg-slate-900/60 p-4 transition hover:-translate-y-0.5 hover:border-fuchsia-400/50 hover:bg-slate-900"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-fuchsia-500/25 bg-fuchsia-500/10 text-fuchsia-300">
                    <RelatedIcon className="h-4 w-4" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-xs font-black text-white">{tr(entry.name, entry.nameHi)}</span>
                    <span className="mt-1 block text-[10px] leading-snug text-slate-400">{tr(entry.intro, entry.introHi)}</span>
                  </span>
                </a>
              );
            })}
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-800/80 bg-[#07090e]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-6 text-[11px] text-slate-500 sm:px-6">
          <span className="inline-flex flex-wrap items-center gap-1">
            © {new Date().getFullYear()} fillupo.in —
            <span className="inline-flex items-center rounded-full bg-[#f58220] px-3 py-1 font-black uppercase tracking-wide text-white">
              Trusted by India
            </span>
          </span>
          <span className="flex flex-wrap items-center gap-3">
            <a href="/" className="hover:text-fuchsia-300">{tr('Home', 'होम')}</a>
            <a href="/#photo-pdf-tools" className="hover:text-fuchsia-300">{tr('All tools', 'सभी टूल्स')}</a>
            <a href="/privacy-policy" className="hover:text-fuchsia-300">{tr('Privacy', 'प्राइवेसी')}</a>
          </span>
        </div>
      </footer>
    </div>
  );
}
