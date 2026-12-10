import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BadgeCheck,
  CheckCircle2,
  FileText,
  Loader2,
  MapPin,
  ShieldCheck,
  Sparkles,
  Users
} from 'lucide-react';
import { fetchPublicService, PublicService } from '../services/publicCatalogApi';
import { getViewerKey, rotateSlice } from '../services/operatorRotation';
import { applyUrlLanguage, fromUrlLanguage, storeLanguage } from '../language';
import { FillupoWordmark } from './FillupoWordmark';

type Lang = 'en' | 'hi';

interface PublicServicePageProps {
  slug: string;
  lang: Lang;
  initialService?: PublicService | null;
}

const money = (value: number) =>
  `₹${Math.max(0, Math.round(value)).toLocaleString('en-IN')}`;

const feeRange = (service: PublicService) => {
  if (!service.fees.totalMin && !service.fees.totalMax) return null;
  if (service.fees.totalMin === service.fees.totalMax) return money(service.fees.totalMin);
  return `${money(service.fees.totalMin)} – ${money(service.fees.totalMax)}`;
};

const initials = (name: string) => {
  const clean = name.trim();
  return clean ? clean.charAt(0).toUpperCase() : '?';
};

export function PublicServicePage({ slug, lang, initialService }: PublicServicePageProps) {
  const [service, setService] = useState<PublicService | null>(initialService || null);
  const [loading, setLoading] = useState(!initialService);
  const [error, setError] = useState('');
  const [showAllOperators, setShowAllOperators] = useState(false);

  const t = (en: string, hi: string) => (lang === 'hi' ? hi : en);

  useEffect(() => {
    applyUrlLanguage(lang);
    document.title = service
      ? `${service.name} ${lang === 'hi' ? 'ऑनलाइन आवेदन' : 'Apply Online'} | fillupo.in`
      : 'fillupo.in';
  }, [lang, service]);

  useEffect(() => {
    if (initialService) return;
    let cancelled = false;
    setLoading(true);
    fetchPublicService(slug)
      .then(result => {
        if (!cancelled) {
          setService(result);
          setError('');
        }
      })
      .catch(err => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Service not found.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [slug, initialService]);

  const applyUrl = useMemo(() => {
    if (!service) return '/portal';
    return `/portal?service=${encodeURIComponent(service.slug)}&apply=1&name=${encodeURIComponent(service.name)}&scope=${encodeURIComponent(service.scope)}`;
  }, [service]);

  // Fair weekly rotation with a Jan Seva priority: up to 3 VLE slots first, the
  // rest go to Form Experts. "View all" always available. No database writes.
  const visibleOperators = useMemo(() => {
    if (!service) return [];
    const vleOperators = service.operators.filter(operator => operator.role === 'vle');
    const fillerOperators = service.operators.filter(operator => operator.role !== 'vle');
    if (showAllOperators) return [...vleOperators, ...fillerOperators];
    const viewer = getViewerKey();
    const vleWindow = rotateSlice(
      vleOperators,
      Math.min(3, vleOperators.length),
      viewer,
      `service:vle:${service.slug}`
    );
    const fillerWindow = rotateSlice(
      fillerOperators,
      Math.max(0, 5 - vleWindow.length),
      viewer,
      `service:filler:${service.slug}`
    );
    return [...vleWindow, ...fillerWindow];
  }, [service, showAllOperators]);

  const handleApply = () => {
    storeLanguage(fromUrlLanguage(lang));
    window.location.href = applyUrl;
  };

  // Operator cards open the same apply flow. The selected operator is not
  // booked directly — the request still goes to available district operators.
  const handleOperatorClick = () => {
    handleApply();
  };

  const switchLanguage = () => {
    const next = lang === 'hi' ? 'en' : 'hi';
    storeLanguage(fromUrlLanguage(next));
    window.location.href = next === 'hi'
      ? `/hi/services/${encodeURIComponent(slug)}`
      : `/services/${encodeURIComponent(slug)}`;
  };

  if (loading) {
    return (
      <main className="min-h-screen bg-[#07090e] text-slate-100 flex items-center justify-center p-6">
        <div className="flex items-center gap-3 text-cyan-300 font-bold">
          <Loader2 className="w-5 h-5 animate-spin" />
          <span>{t('Loading service…', 'सेवा लोड हो रही है…')}</span>
        </div>
      </main>
    );
  }

  if (error || !service) {
    return (
      <main className="min-h-screen bg-[#07090e] text-slate-100 flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-3xl border border-slate-800 bg-slate-900/80 p-8 text-center space-y-4">
          <FileText className="w-10 h-10 text-cyan-300 mx-auto" />
          <h1 className="text-2xl font-black">{t('Service not found', 'सेवा नहीं मिली')}</h1>
          <p className="text-sm text-slate-400">
            {error || t('This service is not available right now.', 'यह सेवा अभी उपलब्ध नहीं है।')}
          </p>
          <a
            href="/services"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 text-slate-950 font-black text-sm"
          >
            {t('Browse all services', 'सभी सेवाएं देखें')}
            <ArrowRight className="w-4 h-4" />
          </a>
        </div>
      </main>
    );
  }

  const totalFee = feeRange(service);
  const govtFee = service.fees.govtFeeMin
    ? `${money(service.fees.govtFeeMin)}${service.fees.govtFeeMax && service.fees.govtFeeMax !== service.fees.govtFeeMin ? ` – ${money(service.fees.govtFeeMax)}` : ''}`
    : t('Included / state dependent', 'राज्य के अनुसार');
  const serviceFee = service.fees.serviceFeeMin
    ? `${money(service.fees.serviceFeeMin)}${service.fees.serviceFeeMax && service.fees.serviceFeeMax !== service.fees.serviceFeeMin ? ` – ${money(service.fees.serviceFeeMax)}` : ''}`
    : t('Confirmed by operator', 'ऑपरेटर द्वारा पुष्टि');
  const scopeText = service.scope === 'online_form'
    ? t('Online form · Jan Seva + Form Experts', 'ऑनलाइन फॉर्म · जन सेवा + फॉर्म विशेषज्ञ')
    : service.scope === 'district'
      ? t('City / district level service', 'शहर / जिला स्तर की सेवा')
      : t('Available across India', 'पूरे भारत में उपलब्ध');
  const requirements = service.requirements.length > 0
    ? service.requirements
    : [
        t('Aadhaar Card', 'आधार कार्ड'),
        t('Passport size photo', 'पासपोर्ट साइज़ फोटो'),
        t('Mobile number', 'मोबाइल नंबर'),
        t('Supporting documents', 'संबंधित दस्तावेज़')
      ];
  const steps = [
    t('Login and confirm your city / district', 'लॉगिन करें और अपना शहर / जिला चुनें'),
    t('Upload documents and fill the application details', 'दस्तावेज़ अपलोड करें और आवेदन विवरण भरें'),
    t('A verified operator accepts and processes the request', 'सत्यापित ऑपरेटर अनुरोध स्वीकार करता है'),
    t('Track the status from your dashboard', 'डैशबोर्ड से स्थिति ट्रैक करें')
  ];
  const vleCount = service.operatorCountVle || 0;
  const fillerCount = service.operatorCountFiller || 0;
  const hasOperators = service.operators.length > 0;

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
          <nav className="flex items-center gap-1.5 sm:gap-3 text-xs sm:text-sm font-bold">
            <a href="/services" className="hidden sm:inline text-slate-300 hover:text-white px-2 py-1.5">
              {t('All services', 'सभी सेवाएं')}
            </a>
            <button
              type="button"
              onClick={switchLanguage}
              className="px-3 py-1.5 rounded-xl border border-slate-700 bg-slate-900 hover:border-cyan-500/60 text-slate-200"
            >
              {lang === 'hi' ? 'English' : 'हिंदी'}
            </button>
            <button
              type="button"
              onClick={handleApply}
              className="inline-flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 hover:from-cyan-300 hover:to-blue-400 text-slate-950 font-black shadow-lg shadow-cyan-950/40"
            >
              {t('Apply now', 'अभी आवेदन')}
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </nav>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 pb-16">
        <nav className="flex items-center gap-2 text-xs text-slate-500 flex-wrap pt-5" aria-label="Breadcrumb">
          <a href="/" className="hover:text-cyan-300">{t('Home', 'होम')}</a>
          <span>›</span>
          <a href="/services" className="hover:text-cyan-300">{t('Services', 'सेवाएं')}</a>
          <span>›</span>
          <span className="text-slate-300">{service.name}</span>
        </nav>

        <section className="grid grid-cols-1 lg:grid-cols-[1.35fr_.65fr] gap-6 lg:gap-7 items-start pt-5 pb-8">
          <div>
            <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-cyan-400/30 bg-cyan-400/10 text-cyan-300 text-[10px] sm:text-[11px] font-black uppercase tracking-[0.08em]">
              <Sparkles className="w-3.5 h-3.5" />
              {service.icon || '📄'} {t('Service page', 'सेवा पेज')} · {scopeText}
            </span>
            <h1 className="mt-4 text-3xl sm:text-5xl font-black tracking-tight leading-[1.06]">
              {service.name}{' '}
              <span className="bg-gradient-to-r from-cyan-300 to-indigo-400 bg-clip-text text-transparent">
                {t('online apply', 'ऑनलाइन आवेदन')}
              </span>
            </h1>
            <p className="mt-3 max-w-2xl text-sm sm:text-base text-slate-400 leading-relaxed">
              {lang === 'hi'
                ? `${service.name} के लिए सत्यापित जन सेवा केंद्र के माध्यम से आवेदन करें। सरकारी शुल्क, ज़रूरी दस्तावेज़ और पूरी प्रक्रिया एक ही जगह देखें।`
                : `Apply for ${service.name} through a verified Jan Seva Kendra. Check the government fee, required documents and the complete process in one place.`}
            </p>
            <div className="flex flex-wrap items-center gap-2 mt-5">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full border border-emerald-400/30 bg-emerald-400/10 text-emerald-300 text-[11px] font-bold">
                <BadgeCheck className="w-3.5 h-3.5" /> {t('Verified operators', 'सत्यापित ऑपरेटर')}
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full border border-slate-700 bg-slate-900 text-slate-300 text-[11px] font-bold">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" /> {t('Pay after proof', 'प्रूफ़ के बाद भुगतान')}
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full border border-slate-700 bg-slate-900 text-slate-300 text-[11px] font-bold">
                <MapPin className="w-3.5 h-3.5 text-cyan-300" /> {scopeText}
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full border border-slate-700 bg-slate-900 text-slate-300 text-[11px] font-bold">
                🔒 {t('Secure UPI', 'सुरक्षित UPI')}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 mt-6">
              <button
                type="button"
                onClick={handleApply}
                className="inline-flex items-center justify-center gap-2 px-5 sm:px-7 py-3.5 rounded-2xl bg-gradient-to-r from-cyan-400 to-blue-500 hover:from-cyan-300 hover:to-blue-400 text-slate-950 font-black text-sm shadow-lg shadow-cyan-950/40 transition-all active:scale-95"
              >
                {t('Apply Online', 'ऑनलाइन आवेदन करें')}
                <ArrowRight className="w-4 h-4" />
              </button>
              <a
                href="#operators"
                className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl border border-slate-700 bg-slate-900 hover:border-cyan-500/50 text-slate-200 font-bold text-sm transition-all"
              >
                <Users className="w-4 h-4 text-cyan-300" />
                {t('See operators', 'ऑपरेटर देखें')}
              </a>
            </div>
            <p className="mt-3 text-[11px] text-slate-500">
              {t(
                'Login is required to send the request. The service stays pre-selected after login.',
                'अनुरोध भेजने के लिए लॉगिन आवश्यक है। लॉगिन के बाद सेवा पहले से चुनी हुई मिलेगी।'
              )}
            </p>
          </div>

          <aside className="lg:sticky lg:top-24 rounded-3xl border border-cyan-500/20 bg-gradient-to-b from-[#101b2c] to-[#0b1220] p-5 shadow-2xl shadow-black/50">
            <p className="text-[11px] font-black uppercase tracking-[0.08em] text-slate-500">
              {t('Fee summary', 'शुल्क सारांश')}
            </p>
            <div className="mt-3 space-y-2.5 text-sm">
              <div className="flex items-center justify-between gap-3 py-2 border-b border-dashed border-slate-700/70">
                <span className="text-slate-400">{t('Govt fee', 'सरकारी शुल्क')}</span>
                <span className="font-bold text-slate-200">{govtFee}</span>
              </div>
              <div className="flex items-center justify-between gap-3 py-2 border-b border-dashed border-slate-700/70">
                <span className="text-slate-400">{t('Operator fee', 'ऑपरेटर शुल्क')}</span>
                <span className="font-bold text-slate-200">{serviceFee}</span>
              </div>
              <div className="flex items-baseline justify-between gap-3 pt-2">
                <span className="text-xs font-bold text-slate-400">{t('Total fee', 'कुल शुल्क')}</span>
                <strong className="text-2xl font-black text-cyan-300 tracking-tight">
                  {totalFee || t('On request', 'ऑन रिक्वेस्ट')}
                </strong>
              </div>
            </div>
            <button
              type="button"
              onClick={handleApply}
              className="mt-4 w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 hover:from-cyan-300 hover:to-blue-400 text-slate-950 font-black text-sm shadow-lg shadow-cyan-950/40 transition-all active:scale-95"
            >
              {t('Apply', 'आवेदन करें')}
              <ArrowRight className="w-4 h-4" />
            </button>
            <p className="mt-2.5 text-center text-[10px] text-slate-500">
              {t('Pay after proof · No hidden charges', 'प्रूफ़ के बाद भुगतान · कोई छिपा शुल्क नहीं')}
            </p>
          </aside>
        </section>

        <section className="grid grid-cols-3 gap-2.5 sm:gap-3 pb-8">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 px-3.5 py-3">
            <div className="text-lg sm:text-xl font-black text-white">{service.operatorCount}</div>
            <div className="text-[10px] sm:text-[11px] text-slate-400 font-bold">{t('Verified operators', 'सत्यापित ऑपरेटर')}</div>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 px-3.5 py-3">
            <div className="text-lg sm:text-xl font-black text-white">{service.cities.length || '—'}</div>
            <div className="text-[10px] sm:text-[11px] text-slate-400 font-bold">{t('Cities covered', 'शहर कवर')}</div>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 px-3.5 py-3">
            <div className="text-lg sm:text-xl font-black text-white">{requirements.length}</div>
            <div className="text-[10px] sm:text-[11px] text-slate-400 font-bold">{t('Documents needed', 'ज़रूरी दस्तावेज़')}</div>
          </div>
        </section>

        <section id="operators" className="border-t border-slate-800/70 pt-8 space-y-4 scroll-mt-20">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="text-xl sm:text-2xl font-black flex items-center gap-2">
                <Users className="w-4 h-4 text-cyan-300" />
                {t('Available Jan Seva operators', 'उपलब्ध जन सेवा ऑपरेटर')}
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-slate-400 max-w-2xl leading-relaxed">
                {hasOperators
                  ? `${service.operatorCount} ${t('verified operators offer this service', 'सत्यापित ऑपरेटर इस सेवा के लिए उपलब्ध हैं')} · ${vleCount} ${t('Jan Seva', 'जन सेवा')}${fillerCount ? ` · ${fillerCount} ${t('Form expert', 'फॉर्म विशेषज्ञ')}` : ''}`
                  : t('Operator availability for this service is confirmed after login.', 'इस सेवा के लिए ऑपरेटर की उपलब्धता लॉगिन के बाद पुष्टि की जाती है।')}
              </p>
            </div>
            <a href="#operators" className="text-xs font-bold text-cyan-300 hover:text-cyan-200">
              {t('Jan Seva first', 'जन सेवा पहले')}
            </a>
          </div>

          {hasOperators ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {visibleOperators.map(operator => (
                  <button
                    key={`${operator.role}-${operator.id}-${operator.city}`}
                    type="button"
                    onClick={handleOperatorClick}
                    className="group text-left rounded-2xl border border-slate-800 bg-slate-900/60 hover:border-cyan-500/50 hover:bg-slate-900 p-4 flex items-start gap-3 transition-all active:scale-[0.99]"
                  >
                    <span className="w-11 h-11 shrink-0 rounded-full bg-gradient-to-br from-cyan-400 to-indigo-500 text-slate-950 flex items-center justify-center font-black">
                      {initials(operator.name)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-black text-white truncate">{operator.name}</span>
                      <span className="mt-1 flex items-center gap-1 text-[11px] text-slate-400">
                        <MapPin className="w-3 h-3 shrink-0" />
                        <span className="truncate">
                          {[operator.city, operator.district, operator.state].filter(Boolean).join(', ') || t('India', 'भारत')}
                        </span>
                      </span>
                      <span className="mt-2 flex flex-wrap items-center gap-1.5">
                        <span className={`px-2 py-0.5 rounded-full border text-[9px] font-black uppercase tracking-wide ${
                          operator.role === 'filler'
                            ? 'border-purple-400/30 bg-purple-400/10 text-purple-300'
                            : 'border-emerald-400/30 bg-emerald-400/10 text-emerald-300'
                        }`}>
                          {operator.role === 'filler' ? t('Form expert', 'फॉर्म विशेषज्ञ') : t('Jan Seva', 'जन सेवा')}
                        </span>
                        {operator.complianceScore > 0 && (
                          <span className="px-2 py-0.5 rounded-full border border-slate-700 bg-slate-800/70 text-[9px] font-black uppercase tracking-wide text-slate-300">
                            {t('Score', 'स्कोर')} {Math.round(operator.complianceScore)}%
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1 text-[9px] font-bold text-emerald-400">
                          <BadgeCheck className="w-3 h-3" /> {t('Verified', 'सत्यापित')}
                        </span>
                      </span>
                    </span>
                    <span className="self-center shrink-0 text-[10px] font-black text-cyan-300 group-hover:text-cyan-200">
                      {t('Apply', 'आवेदन')} →
                    </span>
                  </button>
                ))}
              </div>
              {service.operators.length > 5 && (
                <button
                  type="button"
                  onClick={() => setShowAllOperators(value => !value)}
                  className="text-xs font-bold text-cyan-300 hover:text-cyan-200 underline underline-offset-2 cursor-pointer"
                >
                  {showAllOperators
                    ? t('← Show featured operators', '← फीचर्ड ऑपरेटर दिखाएँ')
                    : `Sab ${service.operators.length} operators dekhein →`}
                </button>
              )}
              <p className="text-[11px] text-slate-500 leading-relaxed">
                {t(
                  'Clicking an operator card opens the same service with it pre-selected. Requests go to available operators in your district.',
                  'कार्ड पर क्लिक करने से यही सेवा पहले से चुनी हुई मिलती है। अनुरोध आपके जिले के उपलब्ध ऑपरेटरों को जाता है।'
                )}
              </p>
            </>
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-700 bg-slate-900/40 p-6 text-center text-sm text-slate-400">
              {t('No operator is listed yet — availability appears after login.', 'ऑपरेटर सूची अभी खाली है — लॉगिन के बाद उपलब्धता दिखेगी।')}
            </div>
          )}
        </section>

        <section className="grid grid-cols-1 lg:grid-cols-2 gap-4 border-t border-slate-800/70 mt-8 pt-8">
          <div className="rounded-3xl border border-slate-800 bg-slate-900/60 p-5 sm:p-6">
            <h2 className="text-lg font-black flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              {t('Required documents', 'ज़रूरी दस्तावेज़')}
            </h2>
            <ul className="mt-4 space-y-2">
              {requirements.map(item => (
                <li key={item} className="flex items-start gap-2.5 text-sm text-slate-300">
                  <span className="mt-0.5 w-4 h-4 rounded-full bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-[9px] text-emerald-400 font-black shrink-0">✓</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-3xl border border-slate-800 bg-slate-900/60 p-5 sm:p-6">
            <h2 className="text-lg font-black">{t('How it works', 'आवेदन प्रक्रिया')}</h2>
            <ol className="mt-4 space-y-2.5">
              {steps.map((step, index) => (
                <li key={step} className="flex items-start gap-3 rounded-xl border border-slate-800 bg-[#070b12]/60 px-3.5 py-3">
                  <span className="w-6 h-6 shrink-0 rounded-lg bg-cyan-400/10 border border-cyan-400/30 text-cyan-300 text-[11px] font-black flex items-center justify-center">
                    {index + 1}
                  </span>
                  <span className="text-xs sm:text-sm text-slate-300 leading-relaxed">{step}</span>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="border-t border-slate-800/70 mt-8 pt-8">
          <h2 className="text-lg sm:text-xl font-black">{t('Frequently asked questions', 'अक्सर पूछे जाने वाले प्रश्न')}</h2>
          <div className="mt-4 space-y-2">
            {service.faqs.map(faq => (
              <details key={faq.q} className="group rounded-2xl border border-slate-800 bg-slate-900/60 px-4">
                <summary className="cursor-pointer list-none flex items-start justify-between gap-3 py-3.5 text-sm font-bold text-slate-200">
                  <span>{lang === 'hi' ? faq.qHi : faq.q}</span>
                  <span className="text-cyan-300 group-open:rotate-45 transition-transform text-lg leading-none">+</span>
                </summary>
                <p className="pb-4 text-xs sm:text-sm text-slate-400 leading-relaxed">
                  {lang === 'hi' ? faq.aHi : faq.a}
                </p>
              </details>
            ))}
          </div>
        </section>

        <section className="mt-8 rounded-3xl border border-cyan-500/25 bg-[radial-gradient(600px_220px_at_0%_0%,rgba(34,211,238,0.14),transparent_60%),linear-gradient(135deg,#0f1a2c,#0a1020)] p-6 sm:p-8">
          <h2 className="text-xl sm:text-2xl font-black">{t('Start your application', 'अभी आवेदन शुरू करें')}</h2>
          <p className="mt-2 max-w-2xl text-sm text-slate-400 leading-relaxed">
            {t(
              'Login, confirm your city and send the request to a verified operator. Pay only after you see the proof.',
              'लॉगिन करें, अपना शहर चुनें और सत्यापित ऑपरेटर को अनुरोध भेजें। भुगतान प्रूफ़ देखने के बाद ही करें।'
            )}
          </p>
          <button
            type="button"
            onClick={handleApply}
            className="mt-4 inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-gradient-to-r from-cyan-400 to-blue-500 hover:from-cyan-300 hover:to-blue-400 text-slate-950 font-black text-sm shadow-lg shadow-cyan-950/40 transition-all active:scale-95"
          >
            {t('Apply Online', 'ऑनलाइन आवेदन करें')}
            <ArrowRight className="w-4 h-4" />
          </button>
        </section>
      </main>

      <footer className="border-t border-slate-800">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
          <span>© {new Date().getFullYear()} fillupo.in</span>
          <span className="flex items-center gap-3">
            <a href="/" className="hover:text-cyan-300">{t('Home', 'होम')}</a>
            <a href="/services" className="hover:text-cyan-300">{t('All services', 'सभी सेवाएं')}</a>
          </span>
        </div>
      </footer>
    </div>
  );
}

export default PublicServicePage;
