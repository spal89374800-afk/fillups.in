import type { ReactNode } from 'react';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import type { Language } from './types';

export default function ToolShell({
  title,
  subtitle,
  icon,
  language,
  onBack,
  children
}: {
  title: string;
  subtitle: string;
  icon: ReactNode;
  language: Language;
  onBack: () => void;
  children: ReactNode;
}) {
  return (
    <section className="w-full rounded-3xl border border-fuchsia-500/25 bg-slate-950/95 p-4 shadow-2xl shadow-fuchsia-950/20 text-left sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800 pb-4">
        <div className="flex min-w-0 items-start gap-3">
          <button
            type="button"
            onClick={onBack}
            className="mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-700 bg-slate-900 text-slate-300 transition hover:bg-slate-800 hover:text-white"
            aria-label={language === 'HI' ? 'सभी टूल्स पर वापस जाएँ' : 'Back to all tools'}
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-fuchsia-400/30 bg-fuchsia-500/15 text-fuchsia-300">
            {icon}
          </div>
          <div className="min-w-0">
            <h3 className="text-base font-black text-white sm:text-lg">{title}</h3>
            <p className="mt-0.5 text-xs text-slate-400">{subtitle}</p>
          </div>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-1 text-[10px] font-bold text-emerald-300">
          <ShieldCheck className="h-3 w-3" />
          {language === 'HI' ? 'फ़ाइल सर्वर पर नहीं जाती' : 'No file upload'}
        </span>
      </div>
      <div className="mt-4">{children}</div>
    </section>
  );
}
