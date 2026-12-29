import { lazy, Suspense, useEffect, useState } from 'react';
import { Globe, Loader2, Maximize, Minimize, Moon, Sun } from 'lucide-react';
import { LocalizedTree } from '../localization';
import { applyDocumentLanguage, readStoredLanguage, storeLanguage } from '../language';
import { fetchPublicServices } from '../services/publicCatalogApi';
import { BrandEmblem3D } from './BrandEmblem3D';
import LandingHome, { isAdminConsoleAvailableLocally } from './LandingHome';

type OpenRole = 'client' | 'vle' | 'form_filler';

// The full cyber-cafe app (16k lines, forms, admin, order workspace) is only
// needed after the visitor interacts with the home screen. Loading it on click
// instead of on first paint keeps home Total Blocking Time near zero.
const FullApp = lazy(() => import('../App.tsx'));

export default function HomeLandingRoot() {
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    try {
      const saved = localStorage.getItem('fillup_theme');
      return saved === 'light' || saved === 'dark' ? saved : 'dark';
    } catch {
      return 'dark';
    }
  });
  const [lang, setLang] = useState<'EN' | 'HI'>(() => readStoredLanguage());
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [publicCoverageStates, setPublicCoverageStates] = useState<string[] | null>(null);
  const [publicCoverageError, setPublicCoverageError] = useState(false);
  const [pendingAction, setPendingAction] = useState<{ role?: OpenRole; admin?: boolean } | null>(null);

  const t = (en: string, hi: string) => (lang === 'HI' ? hi : en);

  useEffect(() => {
    try {
      localStorage.setItem('fillup_theme', theme);
    } catch {}
    if (theme === 'light') {
      document.documentElement.classList.add('theme-light');
      document.documentElement.classList.remove('dark');
      document.body.classList.add('theme-light');
    } else {
      document.documentElement.classList.remove('theme-light');
      document.documentElement.classList.add('dark');
      document.body.classList.remove('theme-light');
    }
  }, [theme]);

  useEffect(() => {
    applyDocumentLanguage(lang);
    document.title = 'fillupo – Jan Seva Portal, Sarkari Jobs, Results & Admit Card 2026';
  }, [lang]);

  useEffect(() => {
    const onFullscreenChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

  // Defer the public coverage lookup until after the home screen paints.
  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      fetchPublicServices()
        .then(services => {
          if (!active) return;
          const statesByKey = new Map<string, string>();
          for (const state of services.flatMap(service => service.states)) {
            const cleanState = state.trim();
            const key = cleanState.toLocaleLowerCase();
            if (cleanState && !statesByKey.has(key)) statesByKey.set(key, cleanState);
          }
          setPublicCoverageStates([...statesByKey.values()]);
        })
        .catch(() => {
          if (active) setPublicCoverageError(true);
        });
    }, 0);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, []);

  const toggleLang = () => {
    const next = lang === 'EN' ? 'HI' : 'EN';
    setLang(next);
    storeLanguage(next);
  };

  const toggleTheme = () => setTheme(prev => (prev === 'dark' ? 'light' : 'dark'));

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  if (pendingAction) {
    return (
      <Suspense
        fallback={
          <div className="min-h-screen bg-[#07090E] flex items-center justify-center gap-2 text-sm text-slate-400" role="status">
            <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
            <span>Loading…</span>
          </div>
        }
      >
        <FullApp />
      </Suspense>
    );
  }

  return (
    <LocalizedTree language={lang}>
      <div
        className={`min-h-screen flex flex-col font-['Inter',sans-serif] w-full max-w-full box-border transition-colors duration-200 landing-home ${
          theme === 'light'
            ? 'theme-light bg-slate-50 text-slate-900 selection:bg-blue-600 selection:text-white'
            : 'bg-[#07090E] text-slate-100 selection:bg-white selection:text-black'
        }`}
      >
        <header className="sticky top-0 z-50 bg-[#07090E]/95 backdrop-blur-xl border-b border-white/[0.08] shadow-2xl">
          <div className="max-w-7xl mx-auto px-2 sm:px-6 lg:px-8 min-h-12 sm:h-20 py-1.5 sm:py-0 flex flex-nowrap items-center justify-between gap-1.5 sm:gap-2">
            <div className="shrink-0">
              <BrandEmblem3D size="sm" layout="row" subtitle="Trusted by India" onClick={() => {}} />
            </div>
            <div className="flex flex-nowrap items-center gap-1 sm:gap-3 justify-end min-w-0 shrink-0">
              <button
                onClick={toggleLang}
                aria-label={lang === 'EN' ? 'Switch to Hindi' : 'Switch to English'}
                className={`p-1.5 sm:px-3.5 sm:py-2 rounded-lg sm:rounded-xl transition-all flex items-center gap-1.5 text-xs font-black cursor-pointer shadow-sm border shrink-0 whitespace-nowrap ${
                  lang === 'HI'
                    ? 'bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border-emerald-500/30 ring-1 ring-emerald-500/20'
                    : 'bg-slate-800/80 hover:bg-slate-700 text-zinc-300 hover:text-white border-white/10 ring-1 ring-white/10'
                }`}
                title={lang === 'EN' ? 'हिंदी में बदलें' : 'Switch to English'}
              >
                <Globe className="w-4 h-4 text-emerald-400 shrink-0" />
                <span aria-hidden="true" className="inline text-[10px] sm:text-xs">{lang === 'EN' ? 'हिंदी' : 'English'}</span>
                <span className="sr-only">{lang === 'EN' ? 'Switch to Hindi' : 'Switch to English'}</span>
              </button>
              <button
                onClick={toggleTheme}
                aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
                className={`p-1.5 sm:px-3.5 sm:py-2 rounded-lg sm:rounded-xl transition-all flex items-center gap-1.5 text-xs font-black cursor-pointer shadow-sm border shrink-0 whitespace-nowrap ${
                  theme === 'light'
                    ? 'bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-300 ring-2 ring-indigo-500/10'
                    : 'bg-amber-400/10 hover:bg-amber-400/20 text-amber-300 border-amber-400/30 ring-1 ring-amber-400/20'
                }`}
                title={theme === 'dark' ? 'Switch to Light Mode (White Theme)' : 'Switch to Dark Mode'}
              >
                {theme === 'dark' ? (
                  <>
                    <Sun className="w-4 h-4 text-amber-400 shrink-0" />
                    <span className="sr-only">Switch to dark mode</span>
                  </>
                ) : (
                  <>
                    <Moon className="w-4 h-4 text-indigo-600 shrink-0" />
                    <span className="sr-only">Switch to light mode</span>
                  </>
                )}
              </button>
              <button
                onClick={toggleFullscreen}
                aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
                className={`p-1.5 sm:px-3.5 sm:py-2 rounded-lg sm:rounded-xl transition-all flex items-center gap-1.5 text-xs font-black cursor-pointer shadow-sm border shrink-0 whitespace-nowrap active:scale-95 ${
                  theme === 'light'
                    ? 'bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-300 ring-2 ring-indigo-500/10'
                    : 'bg-slate-800/80 hover:bg-slate-700 text-zinc-300 hover:text-white border-white/10 ring-1 ring-white/10'
                }`}
                title={isFullscreen ? 'Exit Fullscreen' : 'Toggle Fullscreen'}
              >
                {isFullscreen ? (
                  <>
                    <Minimize className="w-4 h-4 text-sky-400 shrink-0" />
                    <span className="sr-only">Exit fullscreen</span>
                  </>
                ) : (
                  <>
                    <Maximize className="w-4 h-4 text-sky-400 shrink-0" />
                    <span className="sr-only">Enter fullscreen</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </header>

        <LandingHome
          lang={lang}
          t={t}
          publicCoverageStates={publicCoverageStates}
          publicCoverageError={publicCoverageError}
          onOpenRole={role => setPendingAction({ role })}
          onOpenAdmin={() => setPendingAction({ admin: true })}
        />
      </div>
    </LocalizedTree>
  );
}
