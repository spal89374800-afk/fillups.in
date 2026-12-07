import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Loader2, Search } from 'lucide-react';
import { fetchPublicServices, PublicService } from '../services/publicCatalogApi';
import { applyUrlLanguage, fromUrlLanguage, storeLanguage } from '../language';
import { FillupoWordmark } from './FillupoWordmark';

type Lang = 'en' | 'hi';

interface PublicServicesIndexPageProps {
  lang: Lang;
  initialServices?: PublicService[] | null;
}

const feeText = (service: PublicService) => {
  if (!service.fees.totalMin && !service.fees.totalMax) return '';
  if (service.fees.totalMin === service.fees.totalMax) {
    return `₹${Math.round(service.fees.totalMin).toLocaleString('en-IN')}`;
  }
  return `₹${Math.round(service.fees.totalMin).toLocaleString('en-IN')} – ₹${Math.round(service.fees.totalMax).toLocaleString('en-IN')}`;
};

export function PublicServicesIndexPage({ lang, initialServices }: PublicServicesIndexPageProps) {
  const t = (en: string, hi: string) => (lang === 'hi' ? hi : en);
  const [services, setServices] = useState<PublicService[]>(initialServices || []);
  const [loading, setLoading] = useState(!initialServices);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');

  useEffect(() => {
    applyUrlLanguage(lang);
    document.title = lang === 'hi'
      ? 'सभी ऑनलाइन सरकारी सेवाएं और दस्तावेज़ | fillupo.in'
      : 'All Online Government Services & Documents | fillupo.in';
  }, [lang]);

  useEffect(() => {
    if (initialServices && initialServices.length > 0) return;
    let cancelled = false;
    setLoading(true);
    fetchPublicServices()
      .then(result => {
        if (!cancelled) {
          setServices(result);
          setError('');
        }
      })
      .catch(err => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Could not load services.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [initialServices]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return services;
    return services.filter(service =>
      service.name.toLowerCase().includes(q) ||
      service.slug.includes(q) ||
      service.requirements.some(item => item.toLowerCase().includes(q))
    );
  }, [services, query]);

  const switchLanguage = () => {
    const next = lang === 'hi' ? 'en' : 'hi';
    storeLanguage(fromUrlLanguage(next));
    window.location.href = next === 'hi' ? '/hi/services' : '/services';
  };

  return (
    <div className="min-h-screen bg-[#07090e] text-slate-100">
      <header className="sticky top-0 z-40 border-b border-slate-800/70 bg-[#07090e]/85 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
          <a href="/" className="inline-flex items-center gap-2.5 text-lg sm:text-xl font-black tracking-tight">
            <img
              src="/icon-512.png"
              alt="fillupo.in logo"
              width={36}
              height={36}
              className="w-9 h-9 shrink-0 rounded-xl"
            />
            <span><FillupoWordmark /><span className="text-slate-500">.in</span></span>
          </a>
          <nav className="flex items-center gap-2 text-sm font-bold">
            <a href="/" className="hidden sm:inline text-slate-300 hover:text-white px-2 py-1.5">
              {t('Home', 'होम')}
            </a>
            <button
              type="button"
              onClick={switchLanguage}
              className="px-3 py-1.5 rounded-xl border border-slate-700 bg-slate-900 hover:border-cyan-500/60 text-slate-200"
            >
              {lang === 'hi' ? 'English' : 'हिंदी'}
            </button>
          </nav>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 pb-16">
        <section className="text-center pt-10 sm:pt-14 pb-6">
          <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-cyan-400/30 bg-cyan-400/10 text-cyan-300 text-[10px] sm:text-[11px] font-black uppercase tracking-[0.08em]">
            ✓ {t('Verified Jan Seva Kendra network', 'सत्यापित जन सेवा केंद्र नेटवर्क')}
          </span>
          <h1 className="mt-4 mx-auto max-w-3xl text-3xl sm:text-5xl font-black tracking-tight leading-[1.06]">
            {t('All government services & online forms', 'सभी सरकारी सेवाएँ और ऑनलाइन फ़ॉर्म')}
          </h1>
          <p className="mt-3 mx-auto max-w-2xl text-sm sm:text-base text-slate-400 leading-relaxed">
            {t(
              'Apply online for PAN card, domicile, income, caste, ration card, Ayushman, driving licence and other government documents through verified operators.',
              'पैन कार्ड, निवास प्रमाण, आय प्रमाण, जाति प्रमाण, राशन कार्ड, आयुष्मान, ड्राइविंग लाइसेंस और अन्य सरकारी दस्तावेज़ों के लिए सत्यापित ऑपरेटर के माध्यम से ऑनलाइन आवेदन करें।'
            )}
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full border border-emerald-400/30 bg-emerald-400/10 text-emerald-300 text-[11px] font-bold">
              ✓ {t('Verified operators', 'सत्यापित ऑपरेटर')}
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full border border-slate-700 bg-slate-900 text-slate-300 text-[11px] font-bold">
              ✓ {t('Pay after proof', 'प्रूफ़ के बाद भुगतान')}
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full border border-slate-700 bg-slate-900 text-slate-300 text-[11px] font-bold">
              🔒 {t('Secure UPI', 'सुरक्षित UPI')}
            </span>
          </div>
          <div className="mt-6 flex justify-center">
            <a
              href="/"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-gradient-to-r from-cyan-400 to-blue-500 hover:from-cyan-300 hover:to-blue-400 text-slate-950 font-black text-sm shadow-lg shadow-cyan-950/40 transition-all active:scale-95"
            >
              {t('Go to home', 'होम पर जाएं')}
              <ArrowRight className="w-4 h-4" />
            </a>
          </div>
        </section>

        <section className="pt-4">
          <div className="relative">
            <Search className="w-4 h-4 text-cyan-300 absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={query}
              onChange={event => setQuery(event.target.value)}
              placeholder={t('Search PAN card, domicile, ration card…', 'पैन कार्ड, निवास, राशन कार्ड खोजें…')}
              className="w-full pl-11 pr-4 py-3.5 rounded-2xl bg-slate-900 border border-slate-800 focus:border-cyan-500/60 focus:ring-2 focus:ring-cyan-500/20 text-sm text-white placeholder:text-slate-500 outline-none"
            />
          </div>

          {loading ? (
            <div className="flex items-center justify-center gap-3 py-16 text-cyan-300 font-bold text-sm">
              <Loader2 className="w-5 h-5 animate-spin" />
              {t('Loading services…', 'सेवाएं लोड हो रही हैं…')}
            </div>
          ) : error ? (
            <div className="mt-4 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-5 text-sm text-rose-200">{error}</div>
          ) : filtered.length === 0 ? (
            <div className="mt-4 rounded-2xl border border-slate-800 bg-slate-900/60 p-8 text-center text-sm text-slate-400">
              {t('No service found for this search.', 'इस खोज के लिए कोई सेवा नहीं मिली।')}
            </div>
          ) : (
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {filtered.map(service => (
                <a
                  key={service.slug}
                  href={lang === 'hi' ? `/hi/services/${service.slug}` : `/services/${service.slug}`}
                  className="group rounded-2xl border border-slate-800 bg-slate-900/60 hover:border-cyan-500/50 hover:bg-slate-900 p-4 flex items-start gap-3 transition-all active:scale-[0.99]"
                >
                  <span className="w-11 h-11 rounded-xl bg-cyan-400/10 border border-cyan-400/25 flex items-center justify-center text-xl shrink-0">
                    {service.icon || '📄'}
                  </span>
                  <span className="min-w-0 flex-1">
                    <strong className="block text-sm font-black text-white group-hover:text-cyan-200 transition-colors truncate">
                      {service.name}
                    </strong>
                    <span className="block text-[11px] text-slate-400 mt-1">
                      {service.scope === 'online_form'
                        ? t('Online form', 'ऑनलाइन फॉर्म')
                        : service.scope === 'district'
                          ? t('City / district level', 'शहर / जिला स्तर')
                          : t('All India', 'पूरे भारत')}
                      {feeText(service) ? ` · ${feeText(service)}` : ''}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-cyan-300 mt-2">
                      {t('View details', 'विवरण देखें')}
                      <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
                    </span>
                  </span>
                </a>
              ))}
            </div>
          )}
        </section>
      </main>

      <footer className="border-t border-slate-800">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
          <span>© {new Date().getFullYear()} fillupo.in</span>
          <span className="flex items-center gap-3">
            <a href="/" className="hover:text-cyan-300">{t('Home', 'होम')}</a>
            <span className="inline-flex items-center rounded-full bg-[#f58220] px-3 py-1 font-black uppercase tracking-wide text-white">
              Trusted by India
            </span>
          </span>
        </div>
      </footer>
    </div>
  );
}

export default PublicServicesIndexPage;
