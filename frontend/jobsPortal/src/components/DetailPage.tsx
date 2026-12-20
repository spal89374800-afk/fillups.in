import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Bell,
  BookOpen,
  Building2,
  Calculator,
  Calendar,
  CalendarPlus,
  Check,
  CheckCircle2,
  CheckSquare,
  ClipboardCheck,
  ExternalLink,
  FileText,
  Globe,
  HelpCircle,
  Image as ImageIcon,
  Lock,
  MapPin,
  Share2,
  Square,
  Wallet,
  X
} from 'lucide-react';
import { LanguageType, PortalItem } from '../types';
import { apiUrl } from '../utils/apiBase';
import { getCategoryActionCopy } from '../utils/categoryActions';
import { getOrgMonogram, getSectorChipLabel, getSmartCardImage } from '../utils/cardVisuals';
import {
  canAddCalendarReminder,
  downloadCalendarReminder,
  getGoogleCalendarUrl
} from '../utils/calendarReminder';
import { getOfficialNoticeLinkMeta } from '../utils/itemFilters';
import { MascotLoader } from './MascotLoader';
import { MascotWindSwirlsBack, MascotWindSwirlsFront } from './MascotWindSwirls';

interface DetailPageProps {
  item: PortalItem;
  allItems: PortalItem[];
  relatedItems?: PortalItem[];
  lang: LanguageType;
  isSaved: boolean;
  onToggleSave: (id: string) => void;
  onBack: () => void;
  onSelectState: (stateSlug: string) => void;
  onSelectItem: (item: PortalItem) => void;
  onTriggerWish?: (item: PortalItem, targetUrl: string, actionLabelEn: string, actionLabelHi: string) => void;
  onOpenPhotoResizer?: () => void;
}

function parseAgeBounds(item: PortalItem): { minAge: number; maxAge: number; hasExplicitAge: boolean } {
  if (typeof item.minAge === 'number' && typeof item.maxAge === 'number') {
    return { minAge: item.minAge, maxAge: item.maxAge, hasExplicitAge: true };
  }
  if (item.ageLimit) {
    const nums = item.ageLimit.match(/\d{2}/g)?.map(Number) || [];
    if (nums.length >= 2) {
      return { minAge: Math.min(nums[0], nums[1]), maxAge: Math.max(nums[0], nums[1]), hasExplicitAge: true };
    }
    if (nums.length === 1) {
      if (item.ageLimit.toLowerCase().includes('up to') || item.ageLimit.toLowerCase().includes('max')) {
        return { minAge: 18, maxAge: nums[0], hasExplicitAge: true };
      }
      return { minAge: nums[0], maxAge: 65, hasExplicitAge: true };
    }
  }
  return { minAge: 18, maxAge: 60, hasExplicitAge: false };
}

function computeExactAge(
  dobStr: string,
  cutoffStr: string
): { years: number; months: number; days: number } | null {
  if (!dobStr) return null;
  const dob = new Date(`${dobStr}T00:00:00`);
  const cutoff = new Date(`${cutoffStr}T00:00:00`);
  if (Number.isNaN(dob.getTime()) || Number.isNaN(cutoff.getTime()) || dob > cutoff) {
    return null;
  }

  let years = cutoff.getFullYear() - dob.getFullYear();
  let months = cutoff.getMonth() - dob.getMonth();
  let days = cutoff.getDate() - dob.getDate();

  if (days < 0) {
    const prevMonth = new Date(cutoff.getFullYear(), cutoff.getMonth(), 0);
    days += prevMonth.getDate();
    months -= 1;
  }
  if (months < 0) {
    months += 12;
    years -= 1;
  }
  return { years, months, days };
}

function formatCompactDate(dateStr?: string): string {
  if (!dateStr) return '—';
  const match = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return dateStr;
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const m = parseInt(match[2], 10);
  if (m < 1 || m > 12) return dateStr;
  return `${match[3]} ${months[m - 1]} ${match[1]}`;
}

export const DetailPage: React.FC<DetailPageProps> = ({
  item,
  allItems,
  relatedItems: providedRelatedItems,
  lang,
  isSaved,
  onToggleSave,
  onBack,
  onSelectState,
  onSelectItem,
  onTriggerWish,
  onOpenPhotoResizer
}) => {
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [calendarSaved, setCalendarSaved] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);
  const [janSevaModalOpen, setJanSevaModalOpen] = useState(false);

  // Interactive Document Checklist state (persisted per item in localStorage)
  const docsList = lang === 'en' ? item.documentsRequired.en : item.documentsRequired.hi;
  const [checkedDocs, setCheckedDocs] = useState<number[]>(() => {
    try {
      const saved = localStorage.getItem(`fillupo_docs_${item.id}`);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      const saved = localStorage.getItem(`fillupo_docs_${item.id}`);
      setCheckedDocs(saved ? JSON.parse(saved) : []);
    } catch {
      setCheckedDocs([]);
    }
    setImgFailed(false);
    setCalendarSaved(false);
    setResolvedNoticeUrl(null);
    setResolvingNotice(false);
    setResolveNoticeMsg(null);
  }, [item.id]);

  const [resolvedNoticeUrl, setResolvedNoticeUrl] = useState<string | null>(null);
  const [resolvingNotice, setResolvingNotice] = useState<boolean>(false);
  const [resolveNoticeMsg, setResolveNoticeMsg] = useState<string | null>(null);

  const handleResolveExactNotice = async () => {
    setResolvingNotice(true);
    setResolveNoticeMsg(null);
    try {
      const res = await fetch(apiUrl('/api/resolve-notice'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ itemId: item.id })
      });
      const data = await res.json();
      if (data?.found && data?.url) {
        setResolvedNoticeUrl(data.url);
        if (data.kind === 'direct_pdf') {
          setResolveNoticeMsg(
            lang === 'en'
              ? 'Verified exact PDF found — button updated above!'
              : 'सटीक सत्यापित PDF मिल गया — ऊपर बटन अपडेट हो गया!'
          );
        } else {
          setResolveNoticeMsg(
            lang === 'en'
              ? 'Official Notices sub-page found — standalone PDF is behind login/JS on this board.'
              : 'आधिकारिक नोटिस पेज मिल गया — इस बोर्ड पर सीधा PDF लॉगिन/JS के पीछे है।'
          );
        }
      } else {
        setResolveNoticeMsg(
          lang === 'en'
            ? 'No standalone public PDF matched this exact job right now. Open the official portal above.'
            : 'अभी इस भर्ती का सीधा पब्लिक PDF नहीं मिला। कृपया ऊपर आधिकारिक पोर्टल खोलकर देखें।'
        );
      }
    } catch {
      setResolveNoticeMsg(
        lang === 'en'
          ? 'Could not reach the official portal right now. Please try again.'
          : 'अभी आधिकारिक पोर्टल से संपर्क नहीं हो पाया। कृपया दोबारा प्रयास करें।'
      );
    } finally {
      setResolvingNotice(false);
    }
  };

  const toggleDocCheck = (idx: number) => {
    setCheckedDocs((prev) => {
      const next = prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx];
      try {
        localStorage.setItem(`fillupo_docs_${item.id}`, JSON.stringify(next));
      } catch {
        // ignore quota issues
      }
      return next;
    });
  };

  // Interactive Age & Eligibility Calculator state
  const [dobInput, setDobInput] = useState<string>('1998-06-15');
  const [relaxationCat, setRelaxationCat] = useState<'gen' | 'obc' | 'scst' | 'pwbd' | 'esm'>('gen');

  const selectionSectionRef = useRef<HTMLElement | null>(null);

  const status = item.lifecycleStatus || 'active';
  const isClosed = status === 'closed';
  const actionCopy = getCategoryActionCopy(item.category);
  const isClosingSoon = status === 'closing_soon';

  const seoPrefix = item.category === 'yojna' ? '/sarkari-yojana' : `/${item.category}`;
  const fullSeoUrl = `https://fillupo.in${seoPrefix}/${item.slug}`;

  // Inject JSON-LD Schema.org structured data & page title
  useEffect(() => {
    const titleText = lang === 'en' ? item.title.en : item.title.hi;
    const pageTitle = `${titleText} | fillupo.in`;
    const pageDesc = `${titleText} - ${item.state}. ${lang === 'en' ? item.description.en : item.description.hi}`.slice(0, 160);
    document.title = pageTitle;

    const setMeta = (selector: string, attr: string, val: string) => {
      const el = document.querySelector(selector);
      if (el) el.setAttribute(attr, val);
    };
    setMeta('meta[name="description"]', 'content', pageDesc);
    setMeta('link[rel="canonical"]', 'href', fullSeoUrl);
    setMeta('meta[property="og:title"]', 'content', pageTitle);
    setMeta('meta[property="og:description"]', 'content', pageDesc);
    setMeta('meta[property="og:url"]', 'content', fullSeoUrl);
    setMeta('meta[name="twitter:title"]', 'content', pageTitle);
    setMeta('meta[name="twitter:description"]', 'content', pageDesc);

    const scriptId = 'fillupo-jsonld-schema';
    let scriptEl = document.getElementById(scriptId) as HTMLScriptElement | null;
    if (!scriptEl) {
      scriptEl = document.createElement('script');
      scriptEl.id = scriptId;
      scriptEl.type = 'application/ld+json';
      document.head.appendChild(scriptEl);
    }

    const schemaPayload =
      item.category === 'yojna'
        ? {
            '@context': 'https://schema.org',
            '@type': 'GovernmentService',
            name: item.title.en,
            serviceType: item.sector,
            provider: {
              '@type': 'GovernmentOrganization',
              name: item.organization.en
            },
            areaServed: item.state,
            url: fullSeoUrl
          }
        : {
            '@context': 'https://schema.org',
            '@type': 'JobPosting',
            title: item.title.en,
            description: item.description.en,
            datePosted: item.startDate,
            validThrough: item.lastDate || undefined,
            hiringOrganization: {
              '@type': 'Organization',
              name: item.organization.en,
              sameAs: item.officialUrl
            },
            jobLocation: {
              '@type': 'Place',
              address: {
                '@type': 'PostalAddress',
                addressRegion: item.state,
                addressCountry: 'IN'
              }
            }
          };

    scriptEl.textContent = JSON.stringify(schemaPayload);

    return () => {
      const existing = document.getElementById(scriptId);
      if (existing) existing.remove();
    };
  }, [item, lang, fullSeoUrl]);

  const handleShare = async () => {
    const titleText = lang === 'en' ? item.title.en : item.title.hi;
    if (navigator.share) {
      try {
        await navigator.share({ title: titleText, url: window.location.href });
        return;
      } catch {
        // Fallback to copy
      }
    }
    navigator.clipboard?.writeText(window.location.href).catch(() => {});
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 2000);
  };

  // Age Calculator computation
  const ageBounds = useMemo(() => parseAgeBounds(item), [item]);
  const cutoffDateStr = useMemo(() => {
    if (item.ageCutoffDate && /^\d{4}-\d{2}-\d{2}$/.test(item.ageCutoffDate)) {
      return item.ageCutoffDate;
    }
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).format(new Date());
  }, [item.ageCutoffDate]);

  const relaxationBonus =
    relaxationCat === 'obc'
      ? 3
      : relaxationCat === 'scst'
      ? 5
      : relaxationCat === 'pwbd'
      ? 10
      : relaxationCat === 'esm'
      ? 3
      : 0;

  const effectiveMaxAge = item.category === 'yojna' ? ageBounds.maxAge : ageBounds.maxAge + relaxationBonus;
  const exactAge = useMemo(() => computeExactAge(dobInput, cutoffDateStr), [dobInput, cutoffDateStr]);

  const isAgeEligible =
    exactAge !== null &&
    exactAge.years >= ageBounds.minAge &&
    (exactAge.years < effectiveMaxAge || (exactAge.years === effectiveMaxAge && exactAge.months === 0 && exactAge.days === 0));

  // Derived Factual FAQs (if explicit item.faqs absent, compute strictly from verified item properties)
  const resolvedFaqs = useMemo(() => {
    if (item.faqs && item.faqs.length > 0) return item.faqs;
    const deadlineLabelEn =
      item.deadlineType === 'ongoing' ? 'Ongoing (Active Year-Round Portal)' : item.lastDate || 'As per official notice';
    const deadlineLabelHi =
      item.deadlineType === 'ongoing' ? 'निरंतर सक्रिय पोर्टल' : item.lastDate || 'आधिकारिक सूचना के अनुसार';

    return [
      {
        q: {
          en: `What are the start date and closing date for ${item.title.en}?`,
          hi: `${item.title.hi} की आवेदन तिथि और अंतिम तिथि क्या है?`
        },
        a: {
          en: `Applications / portal opened on ${item.startDate}. Last date status: ${deadlineLabelEn}.`,
          hi: `आवेदन / पोर्टल तिथि ${item.startDate} से शुरू है। अंतिम तिथि स्थिति: ${deadlineLabelHi}।`
        }
      },
      {
        q: {
          en: `What is the official website and application fee?`,
          hi: `आधिकारिक वेबसाइट और आवेदन शुल्क कितना है?`
        },
        a: {
          en: `Official verified authority: ${item.organization.en}. Application Fee: ${item.fee}.`,
          hi: `आधिकारिक सत्यापित विभाग: ${item.organization.hi}। आवेदन शुल्क: ${item.fee}।`
        }
      }
    ];
  }, [item]);

  // Related items (prefers lazy server-provided related items, falls back to local list)
  const relatedItems = useMemo(() => {
    if (providedRelatedItems && providedRelatedItems.length > 0) {
      return providedRelatedItems.slice(0, 4);
    }
    return allItems
      .filter(
        (other) =>
          other.id !== item.id &&
          other.lifecycleStatus !== 'closed' &&
          (other.category === item.category || (item.stateSlug !== 'all-india' && other.stateSlug === item.stateSlug))
      )
      .slice(0, 4);
  }, [providedRelatedItems, allItems, item.id, item.category, item.stateSlug]);

  const howToSteps =
    item.howToApply && (lang === 'en' ? item.howToApply.en : item.howToApply.hi).length > 0
      ? lang === 'en'
        ? item.howToApply.en
        : item.howToApply.hi
      : [
          lang === 'en'
            ? `Open the Official Notification PDF first to verify complete eligibility and rules.`
            : `पहले आधिकारिक अधिसूचना PDF खोलकर पूरी पात्रता व नियम जांच लें।`,
          lang === 'en'
            ? `Click "${actionCopy.detailAction1BtnEn}" above to open the official portal page directly.`
            : `ऊपर "${actionCopy.detailAction1BtnHi}" बटन दबाकर सीधे आधिकारिक पोर्टल खोलें।`,
          lang === 'en'
            ? `Complete registration/OTR, upload verified documents, pay applicable fee (${item.fee}), and save the final confirmation receipt.`
            : `पंजीकरण/OTR पूरा करें, दस्तावेज अपलोड करें, शुल्क (${item.fee}) जमा करें और अंतिम रसीद सुरक्षित रखें।`
        ];

  const instructionsList =
    item.importantInstructions && (lang === 'en' ? item.importantInstructions.en : item.importantInstructions.hi).length > 0
      ? lang === 'en'
        ? item.importantInstructions.en
        : item.importantInstructions.hi
      : [
          lang === 'en'
            ? `Always cross-check all dates, vacancies, and fee rules on the official ${item.organization.en} notification.`
            : `अंतिम तिथि, पद व शुल्क नियमों की पुष्टि हमेशा ${item.organization.hi} की आधिकारिक अधिसूचना पर करें।`,
          lang === 'en'
            ? `Ensure your Aadhaar, bank account (DBT), and educational documents match your application form details.`
            : `सुनिश्चित करें कि आपका आधार कार्ड, बैंक खाता व शैक्षिक प्रमाणपत्र आवेदन विवरण से मेल खाते हों।`
        ];

  const salaryText = item.salaryDetails ? (lang === 'en' ? item.salaryDetails.en : item.salaryDetails.hi) : null;
  const estSalaryCardValue = item.salaryBreakdown?.netInHand || salaryText || (lang === 'en' ? item.benefits.en : item.benefits.hi);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      {/* Top Breadcrumb Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 min-w-0">
          <button
            onClick={onBack}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-[#0d1526] border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:border-sky-500 transition-colors whitespace-nowrap shrink-0 font-medium"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{lang === 'en' ? 'Back to Portal' : 'वापस पोर्टल पर'}</span>
          </button>
        </div>
      </div>

      {/* 1. SUMMARY HERO CARD (Matches Reference Screenshot Top Card) */}
      <article className="bg-white dark:bg-[#0d1526] border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
        {/* Sector Photo Banner */}
        <div className="relative h-52 sm:h-64 w-full bg-slate-900 overflow-hidden">
          {!imgFailed ? (
            <img
              src={getSmartCardImage(item)}
              alt={lang === 'en' ? item.title.en : item.title.hi}
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-slate-800 to-slate-950 flex items-center justify-center">
              <Building2 className="w-12 h-12 text-slate-500" />
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
          <div className="absolute top-3.5 left-4 flex items-center gap-2">
            {(() => {
              const mono = getOrgMonogram(item);
              return (
                <span
                  className={`inline-flex items-center justify-center px-2.5 py-1 rounded-lg text-[11px] font-extrabold tracking-wide text-white shadow-md ${mono.bgClass}`}
                >
                  {mono.code}
                </span>
              );
            })()}
            <span className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-black/65 text-white backdrop-blur-sm">
              {getSectorChipLabel(item, lang)}
            </span>
          </div>
          <div className="absolute bottom-3 left-5 right-5 flex flex-wrap items-center justify-between gap-2 text-xs text-white/90">
            <span className="font-medium truncate">
              {item.state} · {item.sector}
            </span>
            <span
              className={`font-semibold ${
                isClosed ? 'text-rose-300' : isClosingSoon ? 'text-amber-300' : 'text-emerald-300'
              }`}
            >
              {isClosed
                ? lang === 'en'
                  ? 'Closed / Expired'
                  : 'आवेदन बंद'
                : isClosingSoon
                ? lang === 'en'
                  ? `${item.daysRemaining}d Left · Open`
                  : `${item.daysRemaining} दिन शेष · खुला`
                : lang === 'en'
                ? 'Verified Running · Open'
                : 'सक्रिय · खुला है'}
            </span>
          </div>
        </div>

        <div className="p-5 sm:p-7 space-y-5">
          {/* 4-Box Quick Grid Directly Below Photo */}
          <div className="grid grid-cols-2 bg-slate-50 dark:bg-[#080f1d] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            {/* Box 1: Total Vacancies / Coverage */}
            <div className="p-3.5 sm:p-4 border-b border-r border-slate-200 dark:border-slate-800 space-y-1">
              <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                {item.category === 'yojna'
                  ? lang === 'en'
                    ? 'Scheme Coverage'
                    : 'योजना लक्ष्य'
                  : lang === 'en'
                  ? 'Total Vacancies / Scope'
                  : 'कुल पद / विवरण'}
              </span>
              <span className="text-sm sm:text-base font-bold font-mono-num text-slate-900 dark:text-white block">
                {item.totalPosts || (lang === 'en' ? 'Official Notification' : 'आधिकारिक अधिसूचना')}
              </span>
            </div>

            {/* Box 2: Verified Start Date & Last Date */}
            <div className="p-3.5 sm:p-4 border-b border-slate-200 dark:border-slate-800 space-y-1">
              <span className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-between gap-2">
                <span>{lang === 'en' ? 'Start & Last Date' : 'प्रारंभ व अंतिम तिथि'}</span>
                <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 shrink-0">
                  {lang === 'en' ? 'Official Schedule' : 'आधिकारिक तिथि'}
                </span>
              </span>
              <div className="font-mono-num space-y-0.5">
                <div className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                  {lang === 'en' ? 'Start:' : 'शुरू:'} {formatCompactDate(item.startDate)}
                </div>
                <div
                  className={`text-sm sm:text-base font-bold ${
                    isClosed ? 'text-rose-500' : 'text-amber-600 dark:text-amber-400'
                  }`}
                >
                  {lang === 'en' ? 'Last:' : 'अंतिम:'}{' '}
                  {item.deadlineType === 'ongoing'
                    ? lang === 'en'
                      ? 'Ongoing / Active'
                      : 'निरंतर सक्रिय'
                    : formatCompactDate(item.lastDate)}
                </div>
              </div>
            </div>

            {/* Box 3: Est. In-Hand Salary / Benefit */}
            <div className="p-3.5 sm:p-4 border-r border-slate-200 dark:border-slate-800 space-y-1">
              <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                {item.category === 'yojna'
                  ? lang === 'en'
                    ? 'Benefit / Grant'
                    : 'योजना लाभ / राशि'
                  : lang === 'en'
                  ? 'Est. In-Hand Salary'
                  : 'अनुमानित इन-हैंड सैलरी'}
              </span>
              <span className="text-xs sm:text-sm font-bold text-emerald-600 dark:text-emerald-400 block line-clamp-2">
                {estSalaryCardValue}
              </span>
            </div>

            {/* Box 4: Application Fee */}
            <div className="p-3.5 sm:p-4 space-y-1">
              <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                {lang === 'en' ? 'Application Fee' : 'आवेदन शुल्क'}
              </span>
              <span className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-white block line-clamp-2">
                {item.fee}
              </span>
            </div>
          </div>

          {/* Unboxed Metadata Kicker */}
          <div className="space-y-1 text-xs">
            <div className="flex flex-wrap items-center gap-2 text-slate-500 dark:text-slate-400">
              <span className="font-semibold text-emerald-600 dark:text-emerald-400">{item.sector}</span>
              <span aria-hidden="true">·</span>
              <span className="text-slate-700 dark:text-slate-200 font-medium">
                {lang === 'en' ? item.organization.en : item.organization.hi}
              </span>
            </div>
            {item.advertisementNo && (
              <div className="font-mono-num text-[11px] text-slate-500 dark:text-slate-400">
                {item.advertisementNo}
              </div>
            )}
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-tight text-balance">
            {lang === 'en' ? item.title.en : item.title.hi}
          </h1>

          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            {lang === 'en' ? item.description.en : item.description.hi}
          </p>

          {/* Qualification & Coverage Line */}
          <div className="text-xs text-slate-600 dark:text-slate-300 space-y-1.5">
            <div>
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                {lang === 'en' ? 'Qualification:' : 'योग्यता:'}
              </span>{' '}
              <span className="text-sky-600 dark:text-sky-400 font-medium">{item.qualification}</span>
            </div>
            <div className="flex items-start gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-sky-500 shrink-0 mt-0.5" />
              <span>
                <strong className="text-slate-800 dark:text-slate-200">
                  {lang === 'en' ? 'Coverage / Districts:' : 'क्षेत्र / जिले:'}
                </strong>{' '}
                {item.districtsCovered || item.state}
              </span>
            </div>
          </div>

          {/* Reminder & Share Row */}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              onClick={() => onToggleSave(item.id)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                isSaved
                  ? 'border-amber-500/60 bg-amber-500/10 text-amber-600 dark:text-amber-300'
                  : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#080f1d] text-slate-700 dark:text-slate-200 hover:border-sky-500'
              }`}
            >
              <Bell className="w-3.5 h-3.5 text-amber-500" />
              <span>{isSaved ? (lang === 'en' ? 'Reminder Saved' : 'रिमाइंडर सहेजा गया') : (lang === 'en' ? 'Reminder' : 'रिमाइंडर')}</span>
            </button>

            <button
              onClick={handleShare}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#080f1d] text-slate-700 dark:text-slate-200 hover:border-sky-500 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              {copiedUrl ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Share2 className="w-3.5 h-3.5 text-sky-500" />}
              <span>{copiedUrl ? (lang === 'en' ? 'Link Copied' : 'कॉपी हो गया') : (lang === 'en' ? 'Copy / Share' : 'कॉपी / शेयर')}</span>
            </button>

            <a
              href={`https://t.me/share/url?url=${encodeURIComponent(
                typeof window !== 'undefined' ? window.location.href : fullSeoUrl
              )}&text=${encodeURIComponent(
                `${lang === 'en' ? item.title.en : item.title.hi} (${item.state})${
                  item.lastDate && item.deadlineType !== 'ongoing' ? ` — Last Date: ${item.lastDate}` : ''
                } | Verified on fillupo.in`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 shadow-sm"
            >
              <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 fill-current shrink-0" aria-hidden="true">
                <path d="M21.94 4.66a1.5 1.5 0 0 0-2.06-1.35L3.1 10.02a1.25 1.25 0 0 0 .08 2.35l4.23 1.4 1.62 5.05a1 1 0 0 0 1.64.44l2.46-2.25 4.38 3.22a1.4 1.4 0 0 0 2.2-.84l2.22-14.2a1.5 1.5 0 0 0 .01-.53ZM9.36 13.68l8.18-5.05-6.43 6.2-.25 2.55-1.5-3.7Z" />
              </svg>
              <span>{lang === 'en' ? 'Share on Telegram' : 'Telegram पर शेयर करें'}</span>
            </a>

            {canAddCalendarReminder(item) && (
              <>
                <button
                  onClick={() => {
                    const ok = downloadCalendarReminder(item, lang);
                    if (ok) {
                      setCalendarSaved(true);
                      setTimeout(() => setCalendarSaved(false), 2500);
                    }
                  }}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    calendarSaved
                      ? 'border-emerald-500/60 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                      : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#080f1d] text-slate-700 dark:text-slate-200 hover:border-emerald-500'
                  }`}
                >
                  {calendarSaved ? (
                    <Check className="w-3.5 h-3.5 text-emerald-500" />
                  ) : (
                    <CalendarPlus className="w-3.5 h-3.5 text-emerald-500" />
                  )}
                  <span>
                    {calendarSaved
                      ? lang === 'en'
                        ? 'Saved (.ics)'
                        : 'सेव हो गया (.ics)'
                      : lang === 'en'
                      ? 'Add to Calendar'
                      : 'कैलेंडर में सेव'}
                  </span>
                </button>

                {getGoogleCalendarUrl(item, lang) && (
                  <a
                    href={getGoogleCalendarUrl(item, lang) || '#'}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#080f1d] text-slate-700 dark:text-slate-200 hover:border-sky-500 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                  >
                    <Calendar className="w-3.5 h-3.5 text-sky-500" />
                    <span>{lang === 'en' ? 'Google Calendar' : 'गूगल कैलेंडर'}</span>
                    <ExternalLink className="w-3 h-3 text-slate-400" />
                  </a>
                )}
              </>
            )}
          </div>
        </div>
      </article>

      {/* 2. IMPORTANT DATES & APPLICATION FEE CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Important Dates */}
        <section className="bg-white dark:bg-[#0d1526] border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
          <div className="px-5 py-3.5 bg-sky-500/10 dark:bg-sky-950/50 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2">
            <Calendar className="w-4 h-4 text-sky-500" />
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              {lang === 'en' ? 'Important Dates' : 'महत्वपूर्ण तिथियां'}
            </h2>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800/80 text-xs sm:text-sm">
            <div className="px-5 py-3 flex items-center justify-between gap-4">
              <span className="text-slate-500 dark:text-slate-400">
                {lang === 'en' ? 'Notification / Portal Date:' : 'अधिसूचना / प्रारंभ तिथि:'}
              </span>
              <span className="font-mono-num font-semibold text-emerald-600 dark:text-emerald-400">
                {formatCompactDate(item.startDate)}
              </span>
            </div>
            <div className="px-5 py-3 flex items-center justify-between gap-4">
              <span className="font-semibold text-slate-900 dark:text-white">
                {lang === 'en' ? 'Last Date to Apply:' : 'आवेदन की अंतिम तिथि:'}
              </span>
              <span
                className={`font-mono-num font-bold ${
                  isClosed ? 'text-rose-500' : 'text-amber-600 dark:text-amber-400'
                }`}
              >
                {item.deadlineType === 'ongoing'
                  ? lang === 'en'
                    ? 'Ongoing (No Cutoff)'
                    : 'निरंतर सक्रिय'
                  : formatCompactDate(item.lastDate)}
              </span>
            </div>
            <div className="px-5 py-3 flex items-center justify-between gap-4">
              <span className="text-slate-500 dark:text-slate-400">
                {lang === 'en' ? 'Fee Payment Last Date:' : 'शुल्क भुगतान अंतिम तिथि:'}
              </span>
              <span className="font-mono-num text-slate-700 dark:text-slate-200 text-right">
                {item.feePaymentLastDate
                  ? formatCompactDate(item.feePaymentLastDate)
                  : item.deadlineType === 'ongoing'
                  ? lang === 'en'
                    ? 'As per portal'
                    : 'पोर्टल अनुसार'
                  : item.lastDate
                  ? formatCompactDate(item.lastDate)
                  : 'As per notice'}
              </span>
            </div>
            <div className="px-5 py-3 flex items-start justify-between gap-4">
              <span className="text-slate-500 dark:text-slate-400 shrink-0">
                {lang === 'en' ? 'Exam / Interview / Schedule:' : 'परीक्षा / साक्षात्कार तिथि:'}
              </span>
              <span className="font-mono-num text-slate-800 dark:text-slate-200 text-right">
                {item.examOrInterviewDate || (lang === 'en' ? 'As per official schedule' : 'आधिकारिक कार्यक्रम अनुसार')}
              </span>
            </div>
          </div>
        </section>

        {/* Application Fee */}
        <section className="bg-white dark:bg-[#0d1526] border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
          <div className="px-5 py-3.5 bg-sky-500/10 dark:bg-sky-950/50 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2">
            <Wallet className="w-4 h-4 text-sky-500" />
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              {lang === 'en' ? 'Application Fee' : 'आवेदन शुल्क विवरण'}
            </h2>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800/80 text-xs sm:text-sm">
            <div className="px-5 py-3 flex items-center justify-between gap-4">
              <span className="text-slate-500 dark:text-slate-400">
                {lang === 'en' ? 'General / UR:' : 'सामान्य (General / UR):'}
              </span>
              <span className="font-mono-num font-semibold text-slate-900 dark:text-white text-right">
                {item.feeBreakdown?.general || item.fee}
              </span>
            </div>
            <div className="px-5 py-3 flex items-center justify-between gap-4">
              <span className="text-slate-500 dark:text-slate-400">
                {lang === 'en' ? 'OBC (NCL):' : 'अन्य पिछड़ा वर्ग (OBC):'}
              </span>
              <span className="font-mono-num font-semibold text-slate-900 dark:text-white text-right">
                {item.feeBreakdown?.obc || item.feeBreakdown?.general || item.fee}
              </span>
            </div>
            <div className="px-5 py-3 flex items-center justify-between gap-4">
              <span className="text-slate-500 dark:text-slate-400">
                {lang === 'en' ? 'EWS:' : 'आर्थिक कमजोर वर्ग (EWS):'}
              </span>
              <span className="font-mono-num font-semibold text-slate-900 dark:text-white text-right">
                {item.feeBreakdown?.ews || item.feeBreakdown?.general || item.fee}
              </span>
            </div>
            <div className="px-5 py-3 flex items-center justify-between gap-4">
              <span className="text-slate-500 dark:text-slate-400">
                {lang === 'en' ? 'SC / ST / PwD:' : 'अनुसूचित जाति / जनजाति / दिव्यांग:'}
              </span>
              <span className="font-mono-num font-semibold text-emerald-600 dark:text-emerald-400 text-right">
                {item.feeBreakdown?.scSt || item.fee}
              </span>
            </div>
            <div className="px-5 py-3 flex items-center justify-between gap-4">
              <span className="text-slate-500 dark:text-slate-400">
                {lang === 'en' ? 'All Women / Female Candidates:' : 'सभी महिला आवेदक (Women):'}
              </span>
              <span className="font-mono-num font-semibold text-emerald-600 dark:text-emerald-400 text-right">
                {item.feeBreakdown?.femalePwbd || item.feeBreakdown?.scSt || item.fee}
              </span>
            </div>
            <div className="px-5 py-3 flex items-start justify-between gap-4">
              <span className="text-slate-500 dark:text-slate-400 shrink-0">
                {lang === 'en' ? 'Payment Mode:' : 'भुगतान माध्यम:'}
              </span>
              <span className="text-slate-700 dark:text-slate-200 text-right">
                {item.feeBreakdown?.paymentMode ||
                  (lang === 'en' ? 'Online / Official Portal' : 'ऑनलाइन / आधिकारिक पोर्टल')}
              </span>
            </div>
          </div>
        </section>
      </div>

      {/* 3. IMPORTANT OFFICIAL LINKS — APPLY & NOTIFICATION PDF (Matches Reference Screenshot Stack) */}
      <section className="bg-white dark:bg-[#0d1526] border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
        <div className="px-5 py-4 bg-emerald-500/15 dark:bg-emerald-950/50 border-b border-slate-200 dark:border-slate-800">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            {lang === 'en' ? actionCopy.detailBoxTitleEn : actionCopy.detailBoxTitleHi}
          </h2>
          <p className="text-xs text-emerald-700 dark:text-emerald-300 mt-0.5">
            {item.securityTrack === 'institutional_4_level'
              ? lang === 'en'
                ? 'Direct Verified Portal · ₹0 Fee'
                : 'सीधा सत्यापित पोर्टल · ₹0 शुल्क'
              : lang === 'en'
              ? 'Direct Verified Govt Portals'
              : 'सीधे सत्यापित सरकारी पोर्टल लिंक'}
          </p>
        </div>

        <div className="p-5 space-y-4">
          {/* Action 1: Category-Aware Primary Portal Link */}
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#080f1d] border border-slate-200 dark:border-slate-800 space-y-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {lang === 'en' ? actionCopy.detailAction1HeadingEn : actionCopy.detailAction1HeadingHi}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {item.deadlineType === 'ongoing'
                  ? lang === 'en'
                    ? actionCopy.detailAction1SubEn
                    : actionCopy.detailAction1SubHi
                  : `${lang === 'en' ? 'Last Date:' : 'अंतिम तिथि:'} ${formatCompactDate(item.lastDate)} · ${
                      lang === 'en' ? actionCopy.detailAction1SubEn : actionCopy.detailAction1SubHi
                    }`}
              </p>
            </div>
            {!isClosed ? (
              <div className="space-y-2.5">
                <a
                  href={item.applyUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() =>
                    onTriggerWish?.(
                      item,
                      item.applyUrl,
                      actionCopy.detailAction1BtnEn,
                      actionCopy.detailAction1BtnHi
                    )
                  }
                  className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm text-center leading-snug whitespace-normal break-words transition-colors"
                >
                  <span className="min-w-0">
                    {lang === 'en' ? actionCopy.detailAction1BtnEn : actionCopy.detailAction1BtnHi}
                  </span>
                  <ExternalLink className="w-4 h-4 shrink-0" />
                </a>
                {item.otrUrl && item.otrUrl !== item.applyUrl && (
                  <a
                    href={item.otrUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() =>
                      onTriggerWish?.(
                        item,
                        item.otrUrl!,
                        actionCopy.isNonApplication
                          ? 'Alternate Official Portal'
                          : 'One-Time Registration (OTR)',
                        actionCopy.isNonApplication
                          ? 'वैकल्पिक आधिकारिक पोर्टल'
                          : 'नया पंजीकरण (OTR) पोर्टल'
                      )
                    }
                    className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/40 text-emerald-700 dark:text-emerald-300 font-semibold text-xs text-center leading-snug whitespace-normal break-words transition-colors"
                  >
                    <span className="min-w-0">
                      {actionCopy.isNonApplication
                        ? lang === 'en'
                          ? 'Alternate / Official Candidate Portal'
                          : 'वैकल्पिक / आधिकारिक पोर्टल लिंक'
                        : lang === 'en'
                        ? 'New User? One-Time Registration (OTR) / Candidate Portal'
                        : 'नए आवेदक? सीधा OTR / नया पंजीकरण खोलें'}
                    </span>
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                  </a>
                )}
              </div>
            ) : (
              <div className="w-full inline-flex items-center justify-center gap-2 py-3 px-5 rounded-xl bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400 font-semibold text-sm">
                <Lock className="w-4 h-4" />
                <span>{lang === 'en' ? actionCopy.detailClosedBtnEn : actionCopy.detailClosedBtnHi}</span>
              </div>
            )}
          </div>

          {/* Action 2: Category-Aware Assistance / Instructions */}
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#080f1d] border border-slate-200 dark:border-slate-800 space-y-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {lang === 'en' ? actionCopy.detailAction2HeadingEn : actionCopy.detailAction2HeadingHi}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {lang === 'en' ? actionCopy.detailAction2SubEn : actionCopy.detailAction2SubHi}
              </p>
            </div>
            <button
              onClick={() => setJanSevaModalOpen(true)}
              className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm text-center leading-snug whitespace-normal transition-colors"
            >
              <ClipboardCheck className="w-4 h-4 shrink-0" />
              <span>{lang === 'en' ? actionCopy.secondaryBtnEn : actionCopy.secondaryBtnHi}</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>
          </div>

          {/* Action 3: Official Notice PDF / Notices Page / Portal (Truthful Labeling + On-Demand Exact PDF Finder) */}
          {(() => {
            const effectiveItem =
              resolvedNoticeUrl && resolvedNoticeUrl !== item.notificationPdfUrl
                ? { ...item, notificationPdfUrl: resolvedNoticeUrl }
                : item;
            const noticeMeta = getOfficialNoticeLinkMeta(effectiveItem);
            return (
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#080f1d] border border-slate-200 dark:border-slate-800 space-y-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    {lang === 'en' ? noticeMeta.detailHeadingEn : noticeMeta.detailHeadingHi}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {lang === 'en' ? noticeMeta.detailDescEn : noticeMeta.detailDescHi}
                  </p>
                </div>
                <a
                  href={noticeMeta.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() =>
                    onTriggerWish?.(
                      item,
                      noticeMeta.url,
                      noticeMeta.labelEn,
                      noticeMeta.labelHi
                    )
                  }
                  className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-semibold text-sm text-center leading-snug transition-colors"
                >
                  <FileText className="w-4 h-4 shrink-0" />
                  <span>{lang === 'en' ? noticeMeta.labelEn : noticeMeta.labelHi}</span>
                  <ExternalLink className="w-4 h-4 shrink-0" />
                </a>
                {noticeMeta.kind !== 'direct_pdf' && (
                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={handleResolveExactNotice}
                      disabled={resolvingNotice}
                      className="w-full inline-flex items-center justify-center gap-2 py-2 px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0d1526] text-slate-700 dark:text-slate-200 hover:border-sky-500 disabled:opacity-60 text-xs font-semibold transition-colors"
                    >
                      {resolvingNotice ? (
                        <MascotLoader mode="flying" size="xs" />
                      ) : (
                        <FileText className="w-3.5 h-3.5 shrink-0" />
                      )}
                      <span>
                        {resolvingNotice
                          ? 'Searching exact PDF on official site...'
                          : lang === 'en'
                          ? 'Find Exact Notice PDF'
                          : 'सटीक नोटिस PDF खोजें'}
                      </span>
                    </button>
                    {resolveNoticeMsg && (
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 text-center">
                        {resolveNoticeMsg}
                      </p>
                    )}
                  </div>
                )}
              </div>
            );
          })()}

          {/* Action 4: Official Syllabus & Selection Pattern */}
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#080f1d] border border-slate-200 dark:border-slate-800 space-y-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {item.category === 'yojna'
                  ? lang === 'en'
                    ? 'Scheme Guidelines & Selection Rules'
                    : 'योजना दिशानिर्देश व चयन प्रक्रिया'
                  : lang === 'en'
                  ? 'Official Syllabus & Exam Pattern'
                  : 'आधिकारिक पाठ्यक्रम एवं परीक्षा पैटर्न'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {lang === 'en'
                  ? 'Selection pattern, qualification guidelines & official commission schedule'
                  : 'चयन पैटर्न, योग्यता नियम व आधिकारिक विवरण देखें'}
              </p>
            </div>
            {item.syllabusUrl ? (
              <a
                href={item.syllabusUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() =>
                  onTriggerWish?.(
                    item,
                    item.syllabusUrl!,
                    'Open Official Syllabus',
                    'आधिकारिक पाठ्यक्रम खोलें'
                  )
                }
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-slate-900 dark:bg-sky-950/60 border border-slate-700 hover:border-sky-500 text-white font-semibold text-sm text-center leading-snug transition-colors"
              >
                <BookOpen className="w-4 h-4 text-sky-400 shrink-0" />
                <span>{lang === 'en' ? 'Click Here — View Syllabus' : 'पाठ्यक्रम देखें'}</span>
                <ExternalLink className="w-4 h-4 shrink-0" />
              </a>
            ) : (
              <button
                onClick={() => selectionSectionRef.current?.scrollIntoView({ behavior: 'smooth' })}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-slate-900 dark:bg-sky-950/60 border border-slate-700 hover:border-sky-500 text-white font-semibold text-sm text-center leading-snug transition-colors"
              >
                <BookOpen className="w-4 h-4 text-sky-400 shrink-0" />
                <span>
                  {item.category === 'yojna'
                    ? lang === 'en'
                      ? 'Click Here — View Scheme Rules'
                      : 'योजना नियम देखें'
                    : lang === 'en'
                    ? 'Click Here — View Selection Pattern'
                    : 'चयन प्रक्रिया देखें'}
                </span>
              </button>
            )}
          </div>

          {/* Action 5: Official Department Website */}
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#080f1d] border border-slate-200 dark:border-slate-800 space-y-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {lang === 'en' ? 'Official Department Website' : 'आधिकारिक विभाग वेबसाइट'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {lang === 'en' ? item.organization.en : item.organization.hi}
              </p>
            </div>
            <a
              href={item.officialUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() =>
                onTriggerWish?.(
                  item,
                  item.officialUrl,
                  'Open Official Website',
                  'आधिकारिक वेबसाइट खोलें'
                )
              }
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-white dark:bg-[#0d1526] border border-slate-300 dark:border-slate-700 hover:border-sky-500 text-slate-800 dark:text-slate-200 font-semibold text-sm text-center leading-snug transition-colors"
            >
              <Globe className="w-4 h-4 text-sky-500 shrink-0" />
              <span>{lang === 'en' ? 'Open Official Website' : 'आधिकारिक वेबसाइट खोलें'}</span>
              <ExternalLink className="w-4 h-4 shrink-0" />
            </a>
          </div>
        </div>
      </section>

      {/* 4. VACANCY DETAILS / SCHEME STAGES, QUALIFICATION & AGE LIMIT */}
      <section
        ref={selectionSectionRef}
        className="bg-white dark:bg-[#0d1526] border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden"
      >
        <div className="px-5 py-4 bg-sky-500/10 dark:bg-sky-950/50 border-b border-slate-200 dark:border-slate-800">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            {item.category === 'yojna'
              ? lang === 'en'
                ? `Scheme Benefits, Eligibility & Age Limit${item.totalPosts ? ` — ${item.totalPosts}` : ''}`
                : `योजना लाभ, पात्रता और आयु सीमा${item.totalPosts ? ` — ${item.totalPosts}` : ''}`
              : lang === 'en'
              ? `Vacancy Details, Qualification & Age Limit${item.totalPosts ? ` — ${item.totalPosts}` : ''}`
              : `पद विवरण, शैक्षिक योग्यता और आयु सीमा${item.totalPosts ? ` — ${item.totalPosts}` : ''}`}
          </h2>
          {item.ageLimit && (
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 font-mono-num">
              {lang === 'en' ? 'Age Limit:' : 'आयु सीमा:'} {item.ageLimit}
              {item.ageCutoffDate ? ` (${item.ageCutoffDate})` : ''}
            </p>
          )}
        </div>

        <div className="p-5 space-y-4">
          {/* Post-wise or Benefit-wise Cards */}
          {item.postBreakdown && item.postBreakdown.length > 0 ? (
            <div className="space-y-3">
              {item.postBreakdown.map((post, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-xl bg-slate-50 dark:bg-[#080f1d] border border-slate-200 dark:border-slate-800 space-y-2"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">{post.postName}</h3>
                    <span className="text-xs font-bold font-mono-num text-sky-600 dark:text-sky-400 shrink-0">
                      {post.vacancies}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    <strong className="text-slate-800 dark:text-slate-200">
                      {lang === 'en' ? 'Qualification:' : 'योग्यता:'}
                    </strong>{' '}
                    {post.qualification}
                  </p>
                  {post.salary && (
                    <p className="text-xs font-mono-num">
                      <strong className="text-slate-800 dark:text-slate-200 font-sans">
                        {item.category === 'yojna'
                          ? lang === 'en'
                            ? 'Benefit:'
                            : 'राशि:'
                          : lang === 'en'
                          ? 'Salary:'
                          : 'वेतन:'}
                      </strong>{' '}
                      <span className="text-emerald-600 dark:text-emerald-400 font-semibold">{post.salary}</span>
                    </p>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#080f1d] border border-slate-200 dark:border-slate-800 space-y-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {lang === 'en' ? 'Key Eligibility & Benefits' : 'प्रमुख पात्रता एवं लाभ'}
              </h3>
              <ul className="space-y-1.5 text-xs sm:text-sm text-slate-700 dark:text-slate-300">
                {(lang === 'en' ? item.eligibility.en : item.eligibility.hi).map((line, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <CheckSquare className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Selection Process & Age Relaxation */}
          <div className="pt-2 space-y-2 text-xs text-slate-600 dark:text-slate-300 border-t border-slate-200 dark:border-slate-800">
            {item.selectionProcess && (
              <div>
                <span className="font-bold text-slate-900 dark:text-white">
                  {lang === 'en' ? 'Selection Process:' : 'चयन प्रक्रिया:'}
                </span>{' '}
                <span>{(lang === 'en' ? item.selectionProcess.en : item.selectionProcess.hi).join(' → ')}</span>
              </div>
            )}
            {item.ageRelaxation && (
              <div>
                <span className="font-bold text-slate-900 dark:text-white">
                  {lang === 'en' ? 'Age Relaxation:' : 'आयु में छूट:'}
                </span>{' '}
                <span>{lang === 'en' ? item.ageRelaxation.en : item.ageRelaxation.hi}</span>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 5. IN-HAND MONTHLY SALARY & ALLOWANCES / FINANCIAL BENEFIT BREAKDOWN */}
      {(item.salaryBreakdown || salaryText) && (
        <section className="bg-white dark:bg-[#0d1526] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4">
          <div>
            <div className="flex items-center gap-2">
              <Wallet className="w-5 h-5 text-sky-500" />
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {item.category === 'yojna'
                  ? lang === 'en'
                    ? 'Financial Benefit & Installment Breakdown'
                    : 'वित्तीय सहायता व किस्त विवरण'
                  : lang === 'en'
                  ? 'In-Hand Monthly Salary & Allowances Breakdown'
                  : 'मासिक वेतन, भत्ते एवं इन-हैंड विवरण'}
              </h2>
            </div>
            <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 mt-1 font-mono-num">
              {item.salaryBreakdown?.netInHand || salaryText}
            </p>
          </div>

          {item.salaryBreakdown ? (
            <div className="space-y-2.5">
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#080f1d] border border-slate-200 dark:border-slate-800">
                <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                  {item.category === 'yojna'
                    ? lang === 'en'
                      ? 'Phase-1 Direct Benefit'
                      : 'प्रथम चरण लाभ'
                    : lang === 'en'
                    ? 'Basic / Consolidated Pay'
                    : 'मूल / समेकित वेतन'}
                </span>
                <span className="text-sm font-bold font-mono-num text-slate-900 dark:text-white mt-0.5 block">
                  {item.salaryBreakdown.basicPay}
                </span>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#080f1d] border border-slate-200 dark:border-slate-800">
                <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                  {item.category === 'yojna'
                    ? lang === 'en'
                      ? 'Additional Grant / Loan Support'
                      : 'अतिरिक्त अनुदान / ऋण'
                    : lang === 'en'
                    ? 'Allowances / PBI / HRA'
                    : 'भत्ते / HRA / अन्य'}
                </span>
                <span className="text-sm font-semibold text-sky-600 dark:text-sky-400 mt-0.5 block">
                  {item.salaryBreakdown.allowances}
                </span>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#080f1d] border border-slate-200 dark:border-slate-800">
                <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                  {lang === 'en' ? 'Est. Deductions / Terms' : 'अनुमानित कटौती / शर्तें'}
                </span>
                <span className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 mt-0.5 block">
                  {item.salaryBreakdown.deductions}
                </span>
              </div>

              <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30">
                <span className="text-[11px] text-emerald-700 dark:text-emerald-300 block">
                  {item.category === 'yojna'
                    ? lang === 'en'
                      ? 'Total Scheme Benefit'
                      : 'कुल योजना लाभ'
                    : lang === 'en'
                    ? 'Estimated Net In-Hand'
                    : 'अनुमानित शुद्ध इन-हैंड वेतन'}
                </span>
                <span className="text-sm font-bold font-mono-num text-emerald-700 dark:text-emerald-300 mt-0.5 block">
                  {item.salaryBreakdown.netInHand}
                </span>
              </div>
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-sm font-mono-num font-semibold text-emerald-700 dark:text-emerald-300">
              {salaryText}
            </div>
          )}
        </section>
      )}

      {/* 6. HOW TO APPLY (STEP-BY-STEP) */}
      <section className="bg-white dark:bg-[#0d1526] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4">
        <h2 className="text-base font-bold text-slate-900 dark:text-white">
          {lang === 'en' ? 'How to Apply (Step-by-Step)' : 'आवेदन कैसे करें (चरण-दर-चरण)'}
        </h2>
        <div className="space-y-3">
          {howToSteps.map((step, i) => (
            <div key={i} className="flex items-start gap-3">
              <span className="w-6 h-6 rounded-full bg-sky-600/20 text-sky-600 dark:text-sky-400 font-mono-num text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                {i + 1}
              </span>
              <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">{step}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 7. INTERACTIVE REQUIRED DOCUMENT CHECKLIST & IMPORTANT INSTRUCTIONS */}
      <section className="bg-white dark:bg-[#0d1526] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <CheckSquare className="w-5 h-5 text-sky-500" />
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              {lang === 'en' ? 'Required Document Checklist' : 'आवश्यक दस्तावेज चेकलिस्ट'}
            </h2>
          </div>
          <div className="flex items-center gap-3">
            {onOpenPhotoResizer && (
              <button
                type="button"
                onClick={onOpenPhotoResizer}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-600/15 hover:bg-sky-600/25 border border-sky-500/40 text-sky-700 dark:text-sky-300 text-xs font-semibold transition-colors"
              >
                <ImageIcon className="w-3.5 h-3.5" />
                <span>{lang === 'en' ? 'Resize Photo & Sign' : 'फोटो / साइन रीसाइज़'}</span>
              </button>
            )}
            <span className="font-mono-num text-xs font-bold text-emerald-600 dark:text-emerald-400">
              {checkedDocs.length}/{docsList.length} {lang === 'en' ? 'Ready' : 'तैयार'}
            </span>
          </div>
        </div>

        <div className="space-y-2.5">
          {docsList.map((doc, idx) => {
            const isChecked = checkedDocs.includes(idx);
            return (
              <button
                key={idx}
                type="button"
                onClick={() => toggleDocCheck(idx)}
                className={`w-full text-left p-3.5 rounded-xl border transition-colors flex items-start gap-3 ${
                  isChecked
                    ? 'bg-emerald-500/10 border-emerald-500/40 text-slate-900 dark:text-white'
                    : 'bg-slate-50 dark:bg-[#080f1d] border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:border-sky-500/50'
                }`}
              >
                {isChecked ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                ) : (
                  <Square className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                )}
                <span className={`text-xs sm:text-sm ${isChecked ? 'line-through opacity-80' : ''}`}>{doc}</span>
              </button>
            );
          })}
        </div>

        <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
          <h3 className="text-sm font-bold text-sky-600 dark:text-sky-400">
            {lang === 'en' ? 'Important Instructions Before Applying' : 'आवेदन से पहले महत्वपूर्ण निर्देश'}
          </h3>
          <ul className="space-y-1.5 text-xs sm:text-sm text-slate-600 dark:text-slate-300 list-disc list-inside">
            {instructionsList.map((inst, i) => (
              <li key={i}>{inst}</li>
            ))}
          </ul>
        </div>
      </section>

      {/* 8. FREQUENTLY ASKED QUESTIONS */}
      <section className="bg-white dark:bg-[#0d1526] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-2">
          <HelpCircle className="w-5 h-5 text-sky-500" />
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            {lang === 'en' ? 'Frequently Asked Questions' : 'अक्सर पूछे जाने वाले प्रश्न (FAQ)'}
          </h2>
        </div>

        <div className="divide-y divide-slate-200 dark:divide-slate-800">
          {resolvedFaqs.map((faq, idx) => (
            <div key={idx} className="py-3.5 first:pt-0 last:pb-0 space-y-1.5">
              <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                Q: {lang === 'en' ? faq.q.en : faq.q.hi}
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {lang === 'en' ? faq.a.en : faq.a.hi}
              </p>
            </div>
          ))}
        </div>

        <div className="pt-3 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 space-y-1">
          <div className="font-mono-num">
            {lang === 'en' ? 'Last Verified:' : 'अंतिम सत्यापन:'} {item.verification?.verifiedAt || item.startDate}
          </div>
          <div>
            {lang === 'en'
              ? 'Official notice is the final authoritative source.'
              : 'आधिकारिक अधिसूचना ही अंतिम प्रमाणिक स्रोत है।'}
          </div>
        </div>
      </section>

      {/* 9. INTERACTIVE AGE & ELIGIBILITY CALCULATOR */}
      <section className="bg-white dark:bg-[#0d1526] border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
        <div className="px-5 py-4 bg-sky-500/10 dark:bg-sky-950/50 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Calculator className="w-4 h-4 text-sky-500" />
            <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
              {lang === 'en' ? 'Interactive Age & Eligibility Calculator' : 'आयु एवं पात्रता कैलकुलेटर'}
            </h2>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 font-mono-num">
            {lang === 'en' ? 'Required:' : 'आवश्यक आयु:'} {ageBounds.minAge}–{ageBounds.maxAge} yrs (
            {lang === 'en' ? 'Cutoff:' : 'गणना तिथि:'} {cutoffDateStr})
          </p>
        </div>

        <div className="p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                {lang === 'en' ? 'Your Date of Birth' : 'आपकी जन्म तिथि'}
              </label>
              <input
                type="date"
                value={dobInput}
                onChange={(e) => setDobInput(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#080f1d] border border-slate-200 dark:border-slate-700 text-sm font-mono-num text-slate-900 dark:text-white focus:outline-none focus:border-sky-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                {lang === 'en' ? 'Category (for Govt Relaxation)' : 'श्रेणी (सरकारी आयु छूट हेतु)'}
              </label>
              <select
                value={relaxationCat}
                onChange={(e) => setRelaxationCat(e.target.value as 'gen' | 'obc' | 'scst' | 'pwbd' | 'esm')}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#080f1d] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-sky-500"
              >
                <option value="gen">General / UR / EWS</option>
                <option value="obc">OBC (Non-Creamy Layer) (+3 Yrs)</option>
                <option value="scst">SC / ST (+5 Yrs)</option>
                <option value="pwbd">PwBD (+10 Yrs)</option>
                <option value="esm">Ex-Servicemen (+3 Yrs)</option>
              </select>
            </div>
          </div>

          {exactAge ? (
            <div
              className={`p-4 rounded-xl border ${
                isAgeEligible
                  ? 'bg-emerald-500/10 border-emerald-500/30'
                  : 'bg-rose-500/10 border-rose-500/30'
              }`}
            >
              <div className="flex items-start gap-2.5">
                {isAgeEligible ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
                )}
                <div className="space-y-1">
                  <div
                    className={`text-sm font-bold ${
                      isAgeEligible ? 'text-emerald-700 dark:text-emerald-300' : 'text-rose-700 dark:text-rose-300'
                    }`}
                  >
                    {isAgeEligible
                      ? lang === 'en'
                        ? 'You are Eligible by Age Limit'
                        : 'आप आयु सीमा के अनुसार पात्र हैं'
                      : lang === 'en'
                      ? `Outside Age Limit (${ageBounds.minAge}–${effectiveMaxAge} yrs)`
                      : `आयु सीमा (${ageBounds.minAge}–${effectiveMaxAge} वर्ष) से बाहर`}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    {item.category === 'yojna'
                      ? lang === 'en'
                        ? `Scheme age limit: ${ageBounds.minAge} to ${ageBounds.maxAge} years.`
                        : `योजना आयु सीमा: ${ageBounds.minAge} से ${ageBounds.maxAge} वर्ष।`
                      : lang === 'en'
                      ? `Effective upper limit with category rule: ${effectiveMaxAge} years.`
                      : `श्रेणी नियम सहित अधिकतम आयु सीमा: ${effectiveMaxAge} वर्ष।`}
                  </p>
                  <div className="pt-2 mt-2 border-t border-slate-200/60 dark:border-slate-800/60 text-xs">
                    <span className="text-slate-500 dark:text-slate-400 block">
                      {lang === 'en' ? 'Exact Age on Cutoff' : 'कटऑफ तिथि पर सटीक आयु'}
                    </span>
                    <span className="text-base font-bold font-mono-num text-slate-900 dark:text-white">
                      {exactAge.years}y · {exactAge.months}m · {exactAge.days}d
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#080f1d] border border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
              {lang === 'en' ? 'Enter a valid Date of Birth prior to cutoff date.' : 'कृपया सही जन्म तिथि चुनें।'}
            </div>
          )}
        </div>
      </section>

      {/* 10. RELATED SCHEMES & VACANCIES (Matches Reference Bottom Stack) */}
      {relatedItems.length > 0 && (
        <section className="space-y-3 pt-2">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            {item.category === 'yojna'
              ? lang === 'en'
                ? 'Related Sarkari Yojana & State Schemes'
                : 'संबंधित सरकारी योजनाएं'
              : lang === 'en'
              ? 'Related Vacancies & Updates'
              : 'संबंधित भर्तियां एवं अपडेट'}
          </h2>

          <div className="space-y-3">
            {relatedItems.map((rel) => (
              <button
                key={rel.id}
                onClick={() => onSelectItem(rel)}
                className="w-full text-left p-4 rounded-2xl bg-white dark:bg-[#0d1526] border border-slate-200 dark:border-slate-800 hover:border-sky-500/70 transition-colors space-y-2"
              >
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  <span className="font-semibold text-sky-600 dark:text-sky-400">
                    {lang === 'en' ? rel.organization.en : rel.organization.hi}
                  </span>
                  <span aria-hidden="true" className="text-slate-400">·</span>
                  <span className="text-slate-500 dark:text-slate-400">{rel.state}</span>
                  {rel.totalPosts && (
                    <>
                      <span aria-hidden="true" className="text-slate-400">·</span>
                      <span className="font-mono-num text-slate-500 dark:text-slate-400">{rel.totalPosts}</span>
                    </>
                  )}
                </div>

                <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white line-clamp-2">
                  {lang === 'en' ? rel.title.en : rel.title.hi}
                </h3>

                <div className="flex items-center justify-between text-xs pt-1">
                  <span className="font-mono-num text-amber-600 dark:text-amber-400 font-semibold">
                    {rel.deadlineType === 'ongoing'
                      ? lang === 'en'
                        ? 'Ongoing / Active'
                        : 'निरंतर सक्रिय'
                      : `${lang === 'en' ? 'Last Date:' : 'अंतिम तिथि:'} ${rel.lastDate}`}
                  </span>
                  <span className="font-semibold text-sky-600 dark:text-sky-400 inline-flex items-center gap-1">
                    <span>{lang === 'en' ? 'Open' : 'खोलें'}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* JAN SEVA / GET FORM FILLED ONLINE MODAL */}
      {janSevaModalOpen && (
        <div
          className="fixed inset-0 z-[100] bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
          onClick={() => setJanSevaModalOpen(false)}
        >
          <div
            className="bg-white dark:bg-[#0d1526] border border-amber-400/50 dark:border-amber-400/40 rounded-2xl max-w-lg w-full max-h-[calc(100dvh-1.5rem)] overflow-y-auto p-5 sm:p-6 space-y-4 my-auto shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="relative w-16 h-14 flex items-center justify-center shrink-0 animate-mascot-3d-float">
                  <MascotWindSwirlsBack />
                  <img
                    src="/assets/poses/thumbsup.png"
                    alt="Fillupo Mascot"
                    className="w-12 h-12 object-contain relative z-10 drop-shadow-md"
                    draggable={false}
                  />
                  <MascotWindSwirlsFront />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white leading-snug">
                    {lang === 'en'
                      ? 'Smart Decision! Welcome to fillupo.in'
                      : 'सही निर्णय! fillupo.in में स्वागत है'}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-1">
                    {lang === 'en' ? item.title.en : item.title.hi}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setJanSevaModalOpen(false)}
                aria-label="Close"
                className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3.5 rounded-xl bg-amber-50/80 dark:bg-amber-950/25 border border-amber-200/80 dark:border-amber-500/30 text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-100 leading-relaxed">
              {lang === 'en'
                ? 'Thank you for trusting fillupo.in to fill your form! Wishing you a smooth submission and a bright future ahead.'
                : 'fillupo.in से फॉर्म भरने का सही निर्णय लेने के लिए धन्यवाद! आपके उज्ज्वल भविष्य की शुभकामनाएं।'}
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#080f1d] border border-slate-200 dark:border-slate-800 space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
              <div className="font-bold text-slate-900 dark:text-white">
                {lang === 'en'
                  ? `Document Readiness: ${checkedDocs.length}/${docsList.length} Ready`
                  : `आपके दस्तावेज़: ${checkedDocs.length}/${docsList.length} तैयार`}
              </div>
              <p>
                {lang === 'en'
                  ? `Keep your original documents and official fee (${item.fee}) ready for direct submission or nearby Jan Seva / CSC support.`
                  : `सीधे आवेदन या नज़दीकी CSC / जन सेवा केंद्र के लिए अपने मूल दस्तावेज़ और शुल्क (${item.fee}) तैयार रखें।`}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              {onOpenPhotoResizer && (
                <button
                  type="button"
                  onClick={() => {
                    setJanSevaModalOpen(false);
                    onOpenPhotoResizer();
                  }}
                  className="inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border border-sky-500/50 bg-sky-500/10 hover:bg-sky-500/20 text-sky-700 dark:text-sky-300 font-bold text-xs transition-colors"
                >
                  <ImageIcon className="w-3.5 h-3.5" />
                  <span>{lang === 'en' ? 'Resize Photo & Sign' : 'फोटो / साइन रीसाइज़'}</span>
                </button>
              )}
              <a
                href="https://locator.csccloud.in/"
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition-colors"
              >
                <span>{lang === 'en' ? 'Find Nearest Govt CSC Kendra' : 'नज़दीकी CSC केंद्र खोजें'}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <a
                href={item.applyUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => {
                  setJanSevaModalOpen(false);
                  onTriggerWish?.(
                    item,
                    item.applyUrl,
                    actionCopy.detailAction1BtnEn,
                    actionCopy.detailAction1BtnHi
                  );
                }}
                className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs transition-colors"
              >
                <span>{lang === 'en' ? 'Open Direct OTR / Apply Form' : 'सीधा OTR / आवेदन फॉर्म खोलें'}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
