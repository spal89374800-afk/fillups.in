/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  Building2,
  CalendarPlus,
  Check,
  ChevronDown,
  Clock,
  ExternalLink,
  Globe,
  GraduationCap,
  Image as ImageIcon,
  IndianRupee,
  LayoutGrid,
  List,
  MapPin,
  Menu,
  Moon,
  Search,
  Sun,
  UserCheck,
  X
} from 'lucide-react';
import { BestWishesModal, BestWishesModalData } from './components/BestWishesModal';
import { DetailPage } from './components/DetailPage';
import { FillupoLogo } from './components/FillupoLogo';
import { MascotLoader } from './components/MascotLoader';
import { MascotWindSwirlsBack, MascotWindSwirlsFront } from './components/MascotWindSwirls';
import { PhotoResizerModal } from './components/PhotoResizerModal';
import { INDIA_STATES_AND_UTS } from './data/states';
import { CategoryType, LanguageType, PortalItem } from './types';
import { apiUrl, fetchPortalWithRetry } from './utils/apiBase';
import { getCategoryActionCopy } from './utils/categoryActions';
import { getOrgMonogram, getSectorChipLabel, getSmartCardImage } from './utils/cardVisuals';
import { canAddCalendarReminder, downloadCalendarReminder } from './utils/calendarReminder';
import { getOfficialNoticeLinkMeta } from './utils/itemFilters';
import { pickGetFormDecisionWish, pickPoseAndWishForCategory } from './utils/wishesData';

const PAGE_SIZE = 15;

interface CategoryConfig {
  id: CategoryType;
  path: string;
  labelEn: string;
  labelHi: string;
  kickerEn: string;
  kickerHi: string;
  heroTitleEn: string;
  heroTitleHi: string;
  heroDescEn: string;
  heroDescHi: string;
}

const CATEGORIES: CategoryConfig[] = [
  {
    id: 'yojna',
    path: '/sarkari-yojana',
    labelEn: 'Sarkari Yojana',
    labelHi: 'सरकारी योजना',
    kickerEn: 'All 28 States, 8 UTs & Central Government Schemes',
    kickerHi: 'सभी 28 राज्य, 8 केंद्र शासित प्रदेश और केंद्रीय सरकारी योजनाएं',
    heroTitleEn: 'All-India & State Sarkari Yojana — Verified Running Schemes',
    heroTitleHi: 'अखिल भारतीय व राज्य सरकारी योजनाएं — सत्यापित सक्रिय योजनाएं',
    heroDescEn:
      'Auto-synced central and state welfare schemes across all 36 states & UTs with strict closing-date verification and direct registration access.',
    heroDescHi:
      'सभी 36 राज्यों और केंद्र शासित प्रदेशों की योजनाएं, सख्त अंतिम तिथि जाँच और सीधे ऑनलाइन पंजीकरण की सुविधा।'
  },
  {
    id: 'samvida',
    path: '/samvida-jobs',
    labelEn: 'Samvida Jobs',
    labelHi: 'संविदा नौकरियां',
    kickerEn: 'Hospital, NHM, AIIMS, SSC, Railways, Power, Teaching & IT',
    kickerHi: 'अस्पताल, एनएचएम, एम्स, रेलवे, बिजली, शिक्षण एवं आईटी',
    heroTitleEn: 'All-India Samvida Jobs — Extracted Dates, Fees & Direct Apply',
    heroTitleHi: 'अखिल भारतीय संविदा नौकरियां — तिथियां, शुल्क और सीधा आवेदन',
    heroDescEn:
      'Contractual vacancies across Hospital, NHM, Panchayat, Railways, and IT auto-synced with qualification pages and direct Apply Online links.',
    heroDescHi:
      'अस्पताल, एनएचएम, पंचायत, रेलवे और आईटी में संविदा भर्तियां, तिथि सत्यापन और सीधे ऑनलाइन आवेदन लिंक।'
  },
  {
    id: 'permanent',
    path: '/permanent-jobs',
    labelEn: 'Permanent Jobs',
    labelHi: 'स्थाई नौकरियां',
    kickerEn: 'UPSC, SSC, Railways, Banking, Police & State PSC',
    kickerHi: 'यूपीएससी, एसएससी, रेलवे, बैंकिंग, पुलिस और राज्य पीएससी',
    heroTitleEn: 'Permanent Sarkari Naukri — Central & State Govt Vacancies',
    heroTitleHi: 'स्थाई सरकारी नौकरी — केंद्र और राज्य सरकार की भर्तियां',
    heroDescEn:
      'Regular gazetted and non-gazetted government recruitments verified directly against official commission portals.',
    heroDescHi:
      'आधिकारिक आयोग पोर्टल्स से सत्यापित नियमित केंद्र और राज्य सरकारी भर्तियां।'
  },
  {
    id: 'private-jobs',
    path: '/private-jobs',
    labelEn: 'Private Jobs',
    labelHi: 'प्राइवेट नौकरियां',
    kickerEn: 'TCS, Infosys, Wipro, HDFC, ICICI, L&T, Tata, Reliance & Maruti Official Careers',
    kickerHi: 'टीसीएस, इंफोसिस, विप्रो, एचडीएफसी, आईसीआईसीआई, एलएंडटी, टाटा व रिलायंस करियर',
    heroTitleEn: 'Reputed Private Sector Careers — Direct Company Portals (Zero Fee)',
    heroTitleHi: 'प्रतिष्ठित प्राइवेट सेक्टर नौकरियां — सीधे कंपनी करियर पोर्टल (निःशुल्क)',
    heroDescEn:
      'Direct official career portals of India’s top IT, Banking, Engineering, Automotive & Telecom companies with zero middleman or consultancy charges.',
    heroDescHi:
      'देश की प्रमुख आईटी, बैंकिंग, इंजीनियरिंग व ऑटो कंपनियों के सीधे आधिकारिक करियर पोर्टल — बिना किसी एजेंट या शुल्क के।'
  },
  {
    id: 'admission',
    path: '/admission',
    labelEn: 'Admission',
    labelHi: 'प्रवेश',
    kickerEn: 'CUET, JEE, NEET, B.Ed, Polytechnic & University Portals',
    kickerHi: 'सीयूईटी, जेईई, नीट, बीएड और विश्वविद्यालय प्रवेश',
    heroTitleEn: 'Entrance Exams & Admissions — Active Registration Windows',
    heroTitleHi: 'प्रवेश परीक्षाएं और दाखिले — सक्रिय आवेदन विंडो',
    heroDescEn:
      'Verified national and state entrance test portals with official fee schedules and exam dates.',
    heroDescHi:
      'आधिकारिक शुल्क और परीक्षा तिथियों के साथ राष्ट्रीय व राज्य प्रवेश पोर्टल।'
  },
  {
    id: 'scholarship',
    path: '/scholarships',
    labelEn: 'Scholarships',
    labelHi: 'छात्रवृत्ति',
    kickerEn: 'NSP Central Schemes, State Post-Matric & Fellowship Grants',
    kickerHi: 'एनएसपी केंद्रीय छात्रवृत्ति व राज्य पोस्ट-मैट्रिक सहायता',
    heroTitleEn: 'Student Scholarships — Direct DBT Fee & Merit Grants',
    heroTitleHi: 'छात्रवृत्ति पोर्टल — सीधी डीबीटी शुल्क व मेधावी सहायता',
    heroDescEn:
      'School, college, and research scholarship portals checked for active renewal and fresh OTR deadlines.',
    heroDescHi:
      'स्कूल और कॉलेज छात्रों के लिए सक्रिय छात्रवृत्ति योजनाएं और सीधे आवेदन लिंक।'
  },
  {
    id: 'admit-card',
    path: '/admit-card',
    labelEn: 'Admit Card (Govt)',
    labelHi: 'सरकारी एडमिट कार्ड',
    kickerEn: 'Permanent Govt Hall Tickets, Exam City Intimation & Call Letters',
    kickerHi: 'स्थाई सरकारी परीक्षा प्रवेश पत्र, परीक्षा शहर और कॉल लेटर',
    heroTitleEn: 'Govt Admit Cards — Official Permanent Exam Hall Ticket Downloads',
    heroTitleHi: 'सरकारी एडमिट कार्ड — स्थाई भर्ती परीक्षा प्रवेश पत्र पोर्टल',
    heroDescEn:
      'Direct official portal links for Central & All-State permanent government recruitment and entrance examination admit cards.',
    heroDescHi:
      'केंद्र और सभी राज्यों की स्थाई सरकारी परीक्षाओं के एडमिट कार्ड डाउनलोड करने के सीधे आधिकारिक लिंक।'
  },
  {
    id: 'samvida-admit-card',
    path: '/samvida-admit-card',
    labelEn: 'Samvida Admit Card',
    labelHi: 'संविदा एडमिट कार्ड',
    kickerEn: 'NHM, CHO, Staff Nurse, ANM, District Hospital & Agency Call Letters',
    kickerHi: 'एनएचएम, सीएचओ, स्टाफ नर्स, एएनएम, जिला अस्पताल व संविदा एडमिट कार्ड',
    heroTitleEn: 'Samvida Admit Cards — NHM, Hospital & Contractual Hall Tickets',
    heroTitleHi: 'संविदा एडमिट कार्ड — एनएचएम, अस्पताल व आउटसोर्सिंग प्रवेश पत्र',
    heroDescEn:
      'Dedicated admit card & interview call-letter tracker for NHM, District Hospital, Trust Hospital & State Samvida exams — separated from Permanent Govt.',
    heroDescHi:
      'सरकारी संविदा (NHM, CHO, नर्सिंग, जिला अस्पताल व आउटसोर्सिंग) परीक्षा और साक्षात्कार कॉल लेटर का अलग पोर्टल।'
  },
  {
    id: 'result',
    path: '/results',
    labelEn: 'Results',
    labelHi: 'परिणाम',
    kickerEn: 'Merit Lists, Scorecards, Cutoffs & Final Selection',
    kickerHi: 'मेरिट सूची, स्कोरकार्ड, कटऑफ और अंतिम परिणाम',
    heroTitleEn: 'Sarkari Results — Official Scorecards & Selection Lists',
    heroTitleHi: 'सरकारी परिणाम — आधिकारिक स्कोरकार्ड और चयन सूची',
    heroDescEn:
      'Verified official result announcements with direct scorecard login links.',
    heroDescHi:
      'सीधे स्कोरकार्ड लॉगिन लिंक के साथ सत्यापित आधिकारिक परीक्षा परिणाम।'
  },
  {
    id: 'answer-key',
    path: '/answer-keys',
    labelEn: 'Answer Keys',
    labelHi: 'उत्तर कुंजी',
    kickerEn: 'Provisional Keys, Response Sheets & Objection Windows',
    kickerHi: 'अनंतिम उत्तर कुंजी, रिस्पॉन्स शीट और आपत्ति विंडो',
    heroTitleEn: 'Official Answer Keys — Response Sheets & Challenge Links',
    heroTitleHi: 'आधिकारिक उत्तर कुंजी — रिस्पॉन्स शीट और आपत्ति लिंक',
    heroDescEn:
      'Download official question paper keys and submit challenges before the objection deadline closes.',
    heroDescHi:
      'आधिकारिक उत्तर कुंजी डाउनलोड करें और अंतिम तिथि से पहले आपत्ति दर्ज करें।'
  },
  {
    id: 'syllabus',
    path: '/syllabus',
    labelEn: 'Syllabus',
    labelHi: 'पाठ्यक्रम',
    kickerEn: 'Exam Patterns, Marking Schemes & Subject PDFs',
    kickerHi: 'परीक्षा पैटर्न, अंक योजना और विषयवार पाठ्यक्रम',
    heroTitleEn: 'Complete Exam Syllabus — Official Commission Guidelines',
    heroTitleHi: 'संपूर्ण परीक्षा पाठ्यक्रम — आधिकारिक दिशानिर्देश',
    heroDescEn:
      'Updated Prelims, Mains, and Tier-wise syllabi verified from official notification brochures.',
    heroDescHi:
      'आधिकारिक अधिसूचना से सत्यापित अद्यतन प्रारंभिक और मुख्य परीक्षा पाठ्यक्रम।'
  }
];

interface FilterCounts {
  active: number;
  closingSoon: number;
  closed: number;
  saved: number;
  zeroFee: number;
  walkInNoExam: number;
}

const EMPTY_COUNTS: FilterCounts = {
  active: 0,
  closingSoon: 0,
  closed: 0,
  saved: 0,
  zeroFee: 0,
  walkInNoExam: 0
};

function formatCompactDate(dateStr?: string): string {
  if (!dateStr) return '—';
  const match = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return dateStr;
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const m = parseInt(match[2], 10);
  if (m < 1 || m > 12) return dateStr;
  return `${match[3]} ${months[m - 1]} ${match[1]}`;
}

export default function App() {
  const [lang, setLang] = useState<LanguageType>(() => {
    const saved = localStorage.getItem('fillupo_lang');
    return saved === 'hi' ? 'hi' : 'en';
  });
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    const saved = localStorage.getItem('fillupo_theme');
    return saved ? saved === 'dark' : true;
  });

  const [items, setItems] = useState<PortalItem[]>([]);
  const [totalItems, setTotalItems] = useState<number>(0);
  const [hasMore, setHasMore] = useState<boolean>(false);
  const [isLoadingInitial, setIsLoadingInitial] = useState<boolean>(true);
  const [isLoadingMore, setIsLoadingMore] = useState<boolean>(false);
  const [counts, setCounts] = useState<FilterCounts>(EMPTY_COUNTS);
  const [categoryActiveCounts, setCategoryActiveCounts] = useState<Record<string, number>>({});
  const [stateSchemeCounts, setStateSchemeCounts] = useState<Record<string, number>>({});
  const [availableDistricts, setAvailableDistricts] = useState<string[]>([]);
  const [availableSectors, setAvailableSectors] = useState<string[]>([]);

  const [activeCategory, setActiveCategory] = useState<CategoryType>('yojna');
  const [selectedStateSlug, setSelectedStateSlug] = useState<string>('all');
  const [selectedDistrict, setSelectedDistrict] = useState<string>('all');
  const [selectedQualification, setSelectedQualification] = useState<string>('all');
  const [selectedSector, setSelectedSector] = useState<string>('all');
  const [zeroFeeOnly, setZeroFeeOnly] = useState<boolean>(false);
  const [walkInNoExamOnly, setWalkInNoExamOnly] = useState<boolean>(false);
  const [statusTab, setStatusTab] = useState<'active' | 'closing_soon' | 'closed' | 'saved'>('active');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [debouncedSearch, setDebouncedSearch] = useState<string>('');
  const [sortBy, setSortBy] = useState<'latest' | 'closing'>('latest');
  const [viewMode, setViewMode] = useState<'card' | 'quick'>('card');
  const [savedIds, setSavedIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('fillupo_saved_ids');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);
  const [activeDetailItem, setActiveDetailItem] = useState<PortalItem | null>(null);
  const [detailRelatedItems, setDetailRelatedItems] = useState<PortalItem[]>([]);
  const [isLoadingDetail, setIsLoadingDetail] = useState<boolean>(false);
  const [drawerOpen, setDrawerOpen] = useState<boolean>(false);
  const [allStatesModalOpen, setAllStatesModalOpen] = useState<boolean>(false);
  const [stateSearch, setStateSearch] = useState<string>('');
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [copiedCardId, setCopiedCardId] = useState<string | null>(null);
  const [urgent48h, setUrgent48h] = useState<PortalItem[]>([]);
  const [urgent7d, setUrgent7d] = useState<PortalItem[]>([]);
  const [urgentCount48h, setUrgentCount48h] = useState<number>(0);
  const [urgentCount7d, setUrgentCount7d] = useState<number>(0);
  const [calendarSavedId, setCalendarSavedId] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<boolean>(false);
  const [splashPhase, setSplashPhase] = useState<'flying' | 'landing' | 'done'>('flying');
  const [wishModalData, setWishModalData] = useState<BestWishesModalData | null>(null);
  const [photoResizerOpen, setPhotoResizerOpen] = useState<boolean>(false);
  const [admitWatchlist, setAdmitWatchlist] = useState<
    Array<{
      id: string;
      slug: string;
      category: string;
      title: { en: string; hi: string };
      organization: { en: string; hi: string };
      state: string;
      officialUrl: string;
      applyUrl: string;
    }>
  >([]);

  const loadMoreRef = useRef<HTMLDivElement | null>(null);
  const requestSeqRef = useRef<number>(0);
  const hasCompletedFirstLoadRef = useRef<boolean>(false);
  const wishSeqRef = useRef<number>(0);

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
      localStorage.setItem('fillupo_theme', 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem('fillupo_theme', 'light');
    }
  }, [darkMode]);

  useEffect(() => {
    localStorage.setItem('fillupo_lang', lang);
  }, [lang]);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawerOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [drawerOpen]);

  useEffect(() => {
    try {
      localStorage.setItem('fillupo_saved_ids', JSON.stringify(savedIds));
    } catch {
      // ignore quota errors
    }
  }, [savedIds]);

  useEffect(() => {
    let cancelled = false;
    fetchPortalWithRetry(apiUrl('/api/urgent'))
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data) return;
        setUrgent48h(Array.isArray(data.within48h) ? data.within48h : []);
        setUrgent7d(Array.isArray(data.within7d) ? data.within7d : []);
        setUrgentCount48h(typeof data.count48h === 'number' ? data.count48h : 0);
        setUrgentCount7d(typeof data.count7d === 'number' ? data.count7d : 0);
      })
      .catch(() => {
        // Silent fail — strip stays hidden
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const isSplitCategory =
      activeCategory === 'admit-card' ||
      activeCategory === 'samvida-admit-card' ||
      activeCategory === 'answer-key' ||
      activeCategory === 'result';
    if (!isSplitCategory) {
      setAdmitWatchlist([]);
      return;
    }
    let cancelled = false;
    fetchPortalWithRetry(apiUrl(`/api/portal-watchlist?category=${encodeURIComponent(activeCategory)}`))
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data) return;
        setAdmitWatchlist(Array.isArray(data.portals) ? data.portals : []);
      })
      .catch(() => {
        if (!cancelled) setAdmitWatchlist([]);
      });
    return () => {
      cancelled = true;
    };
  }, [activeCategory]);

  // Debounce search so typing never spams requests
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery.trim());
    }, 250);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Build query params for paginated /api/items
  const buildQueryParams = useCallback(
    (offsetValue: number) => {
      const params = new URLSearchParams();
      params.set('category', activeCategory);
      params.set('state', selectedStateSlug);
      params.set('district', selectedDistrict);
      params.set('sector', selectedSector);
      params.set('qualification', selectedQualification);
      params.set('status', statusTab);
      params.set('sort', sortBy);
      params.set('limit', String(PAGE_SIZE));
      params.set('offset', String(offsetValue));
      if (debouncedSearch) params.set('search', debouncedSearch);
      if (zeroFeeOnly) params.set('zeroFee', '1');
      if (walkInNoExamOnly) params.set('walkIn', '1');
      if (savedIds.length > 0) params.set('ids', savedIds.join(','));
      return params.toString();
    },
    [
      activeCategory,
      selectedStateSlug,
      selectedDistrict,
      selectedSector,
      selectedQualification,
      statusTab,
      sortBy,
      debouncedSearch,
      zeroFeeOnly,
      walkInNoExamOnly,
      savedIds
    ]
  );

  // Fetch initial 15 cards whenever filters/category/search change
  const fetchPage = useCallback(
    async (offsetValue: number, append: boolean) => {
      const seq = append ? requestSeqRef.current : ++requestSeqRef.current;
      if (append) {
        setIsLoadingMore(true);
      } else {
        setIsLoadingInitial(true);
        setLoadError(false);
      }
      try {
        const res = await fetchPortalWithRetry(apiUrl(`/api/items?${buildQueryParams(offsetValue)}`));
        if (!res.ok) {
          if (!append && seq === requestSeqRef.current) {
            setLoadError(true);
          }
          return;
        }
        const data = await res.json();
        if (seq !== requestSeqRef.current) return; // ignore stale responses

        if (Array.isArray(data.items)) {
          setItems((prev) => {
            if (!append) return data.items;
            const seen = new Set(prev.map((x) => x.id));
            const merged = [...prev];
            for (const next of data.items as PortalItem[]) {
              if (!seen.has(next.id)) merged.push(next);
            }
            return merged;
          });
        }
        setTotalItems(typeof data.total === 'number' ? data.total : 0);
        setHasMore(Boolean(data.hasMore));
        if (data.counts) setCounts(data.counts);
        if (data.categoryActiveCounts) setCategoryActiveCounts(data.categoryActiveCounts);
        if (data.stateSchemeCounts) setStateSchemeCounts(data.stateSchemeCounts);
        if (Array.isArray(data.availableDistricts)) setAvailableDistricts(data.availableDistricts);
        if (Array.isArray(data.availableSectors)) setAvailableSectors(data.availableSectors);
        setLoadError(false);
        if (!hasCompletedFirstLoadRef.current) {
          hasCompletedFirstLoadRef.current = true;
          setSplashPhase('landing');
          setTimeout(() => setSplashPhase('done'), 900);
        }
      } catch {
        if (!append && seq === requestSeqRef.current) {
          setLoadError(true);
        }
      } finally {
        if (seq === requestSeqRef.current) {
          setIsLoadingInitial(false);
          setIsLoadingMore(false);
        }
      }
    },
    [buildQueryParams]
  );

  useEffect(() => {
    fetchPage(0, false);
  }, [fetchPage]);

  // Progressive infinite scroll: load next 15 cards ONLY when user scrolls near bottom
  const handleLoadMore = useCallback(() => {
    if (isLoadingInitial || isLoadingMore || !hasMore) return;
    fetchPage(items.length, true);
  }, [fetchPage, hasMore, isLoadingInitial, isLoadingMore, items.length]);

  useEffect(() => {
    const sentinel = loadMoreRef.current;
    if (!sentinel || !hasMore || selectedSlug) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          handleLoadMore();
        }
      },
      { rootMargin: '250px' }
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [handleLoadMore, hasMore, selectedSlug, items.length]);

  // Lazy single-item detail loader (never loads full details unless clicked or opened directly)
  useEffect(() => {
    if (!selectedSlug) {
      setActiveDetailItem(null);
      setDetailRelatedItems([]);
      setIsLoadingDetail(false);
      return;
    }
    let cancelled = false;
    setIsLoadingDetail(true);
    fetchPortalWithRetry(apiUrl(`/api/items/${encodeURIComponent(selectedSlug)}`))
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data?.item) return;
        setActiveDetailItem(data.item);
        setDetailRelatedItems(Array.isArray(data.relatedItems) ? data.relatedItems : []);
      })
      .catch(() => {
        // ignore transient network failure
      })
      .finally(() => {
        if (!cancelled) setIsLoadingDetail(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedSlug]);

  // Parse URL path to sync category, stateSlug, and detail slug
  const syncFromUrlPath = useCallback(() => {
    const pathname = window.location.pathname.replace(/\/+$/, '') || '/';
    if (pathname === '/') {
      setActiveCategory('yojna');
      setSelectedStateSlug('all');
      setSelectedSlug(null);
      return;
    }

    // /sarkari-yojana/state/:stateSlug
    const stateMatch = pathname.match(/^\/sarkari-yojana\/state\/([a-z0-9-]+)$/);
    if (stateMatch) {
      setActiveCategory('yojna');
      setSelectedStateSlug(stateMatch[1]);
      setSelectedSlug(null);
      return;
    }

    // Category root paths
    const catMatch = CATEGORIES.find((c) => c.path === pathname);
    if (catMatch) {
      setActiveCategory(catMatch.id);
      setSelectedSlug(null);
      return;
    }

    // /sarkari-yojana/:slug or /:category/:slug
    const detailMatch = pathname.match(/^\/([a-z-]+)\/([a-z0-9-]+)$/);
    if (detailMatch) {
      const [, prefix, slug] = detailMatch;
      const cat = CATEGORIES.find((c) => c.path === `/${prefix}` || `/${c.id}` === `/${prefix}`);
      if (cat) {
        setActiveCategory(cat.id);
      }
      setSelectedSlug(slug);
    }
  }, []);

  useEffect(() => {
    syncFromUrlPath();
    const onPop = () => syncFromUrlPath();
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [syncFromUrlPath]);

  const navigateUrl = (path: string) => {
    if (window.location.pathname !== path) {
      window.history.pushState({}, '', path);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectCategory = (catId: CategoryType) => {
    const cat = CATEGORIES.find((c) => c.id === catId);
    setActiveCategory(catId);
    setSelectedSlug(null);
    setSelectedStateSlug('all');
    setSelectedDistrict('all');
    setSelectedSector('all');
    setSelectedQualification('all');
    setZeroFeeOnly(false);
    setWalkInNoExamOnly(false);
    setDrawerOpen(false);
    if (cat) navigateUrl(cat.path);
  };

  const handleSelectState = (stateSlug: string) => {
    if (selectedSlug) {
      setActiveCategory('yojna');
      setSelectedSlug(null);
      setSelectedStateSlug(stateSlug);
      setSelectedDistrict('all');
      setAllStatesModalOpen(false);
      if (stateSlug === 'all') {
        navigateUrl('/sarkari-yojana');
      } else {
        navigateUrl(`/sarkari-yojana/state/${stateSlug}`);
      }
      return;
    }
    setSelectedStateSlug(stateSlug);
    setSelectedDistrict('all');
    setAllStatesModalOpen(false);
    if (activeCategory === 'yojna') {
      if (stateSlug === 'all') {
        navigateUrl('/sarkari-yojana');
      } else {
        navigateUrl(`/sarkari-yojana/state/${stateSlug}`);
      }
    }
  };

  const handleOpenItem = (item: PortalItem) => {
    const prefix = item.category === 'yojna' ? '/sarkari-yojana' : `/${item.category}`;
    setSelectedSlug(item.slug);
    navigateUrl(`${prefix}/${item.slug}`);
  };

  const handleBackFromDetail = () => {
    setSelectedSlug(null);
    if (activeCategory === 'yojna' && selectedStateSlug !== 'all') {
      navigateUrl(`/sarkari-yojana/state/${selectedStateSlug}`);
    } else {
      const cat = CATEGORIES.find((c) => c.id === activeCategory);
      navigateUrl(cat ? cat.path : '/sarkari-yojana');
    }
  };

  const toggleSave = (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setSavedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const triggerBestWish = useCallback(
    (
      source: {
        title: { en: string; hi: string };
        organization: { en: string; hi: string };
        category: CategoryType;
      },
      targetUrl: string,
      actionLabelEn: string,
      actionLabelHi: string
    ) => {
      if (!targetUrl) return;
      const seq = wishSeqRef.current++;
      const { pose, wish } = pickPoseAndWishForCategory(source.category, seq);
      setWishModalData({
        titleEn: source.title.en,
        titleHi: source.title.hi,
        orgEn: source.organization.en,
        orgHi: source.organization.hi,
        category: source.category,
        targetUrl,
        actionLabelEn,
        actionLabelHi,
        pose,
        wish
      });
    },
    []
  );

  const triggerGetFormWish = useCallback(
    (item: PortalItem, actionLabelEn: string, actionLabelHi: string) => {
      const targetUrl = item.applyUrl || item.officialUrl;
      if (!targetUrl) return;
      const seq = wishSeqRef.current++;
      const { pose, wish } = pickGetFormDecisionWish(seq);
      setWishModalData({
        titleEn: item.title.en,
        titleHi: item.title.hi,
        orgEn: item.organization.en,
        orgHi: item.organization.hi,
        category: item.category,
        targetUrl,
        actionLabelEn,
        actionLabelHi,
        pose,
        wish
      });
    },
    []
  );

  const currentCategoryConfig = CATEGORIES.find((c) => c.id === activeCategory) || CATEGORIES[0];
  const currentStateObj = INDIA_STATES_AND_UTS.find((s) => s.slug === selectedStateSlug);

  // Update page <title>, meta description, canonical & OpenGraph tags for SEO on list/state views
  useEffect(() => {
    if (selectedSlug) return; // DetailPage handles its own metadata
    const baseUrl = window.location.origin || 'https://fillupo.in';
    const currentPath = window.location.pathname || '/';
    const normalizedPath = currentPath === '/' || currentPath.endsWith('/') ? currentPath : `${currentPath}/`;
    const canonicalUrl = `${baseUrl}${normalizedPath}`;
    let pageTitle = 'fillupo — All-India Sarkari Jobs, Samvida & Yojana Portal';
    let pageDesc =
      'Check live auto-synced All-State Sarkari Yojana, Samvida Jobs, Permanent Sarkari Naukri, Admit Cards, Results & Scholarships with direct .gov.in apply links.';

    if (activeCategory === 'yojna' && currentStateObj) {
      pageTitle = `${currentStateObj.name} Sarkari Yojana — Active Schemes | fillupo`;
      pageDesc = `Latest verified ${currentStateObj.name} Sarkari Yojana and government welfare schemes with eligibility, documents, and direct .gov.in apply links on fillupo.`;
    } else if (currentStateObj) {
      pageTitle = `${currentStateObj.name} ${currentCategoryConfig.labelEn} | fillupo`;
      pageDesc = `Latest verified ${currentStateObj.name} ${currentCategoryConfig.labelEn} with closing-date checks and direct official links on fillupo.`;
    } else {
      pageTitle = `${currentCategoryConfig.labelEn} — All-India Live Updates | fillupo`;
      pageDesc = `Live auto-synced ${currentCategoryConfig.labelEn} across all 28 States & 8 UTs with verified dates and direct official .gov.in links on fillupo.in.`;
    }

    document.title = pageTitle;
    const setMeta = (selector: string, attr: string, val: string) => {
      const el = document.querySelector(selector);
      if (el) el.setAttribute(attr, val);
    };
    setMeta('meta[name="description"]', 'content', pageDesc);
    setMeta('link[rel="canonical"]', 'href', canonicalUrl);
    setMeta('meta[property="og:title"]', 'content', pageTitle);
    setMeta('meta[property="og:description"]', 'content', pageDesc);
    setMeta('meta[property="og:url"]', 'content', canonicalUrl);
    setMeta('meta[name="twitter:title"]', 'content', pageTitle);
    setMeta('meta[name="twitter:description"]', 'content', pageDesc);
  }, [selectedSlug, activeCategory, currentStateObj, currentCategoryConfig]);

  const visibleItems = items;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-[#060b14] dark:text-slate-100 transition-colors">
      {/* TOP BAR CONTRACT: 3 ZONES — BRAND WORDMARK | NAV LINKS | PRIMARY ACTION */}
      <header className="sticky top-0 z-40 bg-white/95 dark:bg-[#080f1d]/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            onClick={() => handleSelectCategory('yojna')}
            className="flex items-center whitespace-nowrap shrink-0 focus:outline-none py-1"
            aria-label="fillupo home"
          >
            <FillupoLogo showTagline size="md" />
          </button>

          {/* Zone 2: 4–5 concise single-line text nav links */}
          <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300">
            {CATEGORIES.slice(0, 5).map((cat) => (
              <button
                key={cat.id}
                onClick={() => handleSelectCategory(cat.id)}
                className={`whitespace-nowrap shrink-0 transition-colors hover:text-sky-600 dark:hover:text-sky-400 ${
                  activeCategory === cat.id && !selectedSlug
                    ? 'text-sky-600 dark:text-sky-400 font-semibold underline underline-offset-8 decoration-2'
                    : ''
                }`}
              >
                {lang === 'en' ? cat.labelEn : cat.labelHi}
              </button>
            ))}
            <button
              onClick={() => setDrawerOpen(!drawerOpen)}
              className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 hover:text-sky-600 dark:hover:text-sky-400 transition-colors"
            >
              <span>{lang === 'en' ? 'More' : 'अन्य'}</span>
              <ChevronDown className="w-3.5 h-3.5" />
            </button>
          </nav>

          {/* Zone 3: Single compact control cluster / Menu */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              onClick={() => setLang((prev) => (prev === 'en' ? 'hi' : 'en'))}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-sky-500 transition-colors whitespace-nowrap shrink-0"
            >
              <Globe className="w-3.5 h-3.5 text-sky-500" />
              <span>{lang === 'en' ? 'हिंदी' : 'English'}</span>
            </button>

            <button
              onClick={() => setDarkMode((prev) => !prev)}
              aria-label="Toggle Light/Dark Theme"
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-amber-500 dark:text-amber-400 hover:border-sky-500 transition-colors shrink-0"
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              onClick={() => setDrawerOpen(!drawerOpen)}
              aria-label="Open All Categories Menu"
              className="lg:hidden p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 shrink-0"
            >
              {drawerOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* PROMINENT RED CSC TRUST BANNER (Polished Royal Crimson & Gold + Telegram Support) */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-3 pb-1">
        <div className="rounded-2xl bg-gradient-to-r from-red-800 via-rose-700 to-red-900 border border-amber-400/60 ring-1 ring-inset ring-white/10 p-3.5 sm:p-5 text-white shadow-[0_12px_32px_rgba(127,29,29,0.35)] relative overflow-hidden flex flex-col md:flex-row items-center justify-between gap-3 sm:gap-4">
          {/* Subtle top gold hairline accent */}
          <div className="absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-amber-300/80 to-transparent pointer-events-none" />

          {/* Left mascot emblem & golden premium verified badge */}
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
              {/* Golden Premium Verified Checkmark Seal */}
              <span
                className="absolute -bottom-1.5 -right-1.5 w-6 h-6 flex items-center justify-center drop-shadow-[0_2px_6px_rgba(0,0,0,0.5)]"
                aria-label="Golden Verified Badge"
                title="Verified"
              >
                <svg viewBox="0 0 24 24" className="w-6 h-6" aria-hidden="true">
                  <defs>
                    <linearGradient id="fillupo-gold-seal" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#fef08a" />
                      <stop offset="45%" stopColor="#facc15" />
                      <stop offset="100%" stopColor="#b45309" />
                    </linearGradient>
                  </defs>
                  <path
                    d="M12 1.6l2.42 1.78 3-.1 1.02 2.83 2.5 1.67-.84 2.88.84 2.88-2.5 1.67-1.02 2.83-3-.1L12 22.4l-2.42-1.78-3 .1-1.02-2.83-2.5-1.67.84-2.88-.84-2.88 2.5-1.67 1.02-2.83 3 .1L12 1.6z"
                    fill="url(#fillupo-gold-seal)"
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
                {lang === 'en' ? 'Authorized CSC & Jan Seva Network' : 'सत्यापित CSC और जन सेवा नेटवर्क'}
              </p>
            </div>
          </div>

          {/* Center message */}
          <div className="text-center md:text-left space-y-1 z-10 flex-1 px-1 sm:px-2">
            <h4 className="text-[11px] sm:text-xs font-bold text-amber-200 uppercase tracking-wider">
              {lang === 'en'
                ? 'Verified Jan Seva Help — Error-Free Form Filling'
                : 'सत्यापित जन सेवा सहायता — बिना त्रुटि फॉर्म भरवाएं'}
            </h4>
            <p className="text-sm sm:text-base font-extrabold text-white leading-snug">
              {lang === 'en'
                ? 'Need help with any form? Message us directly on Telegram!'
                : 'किसी भी फॉर्म में मदद चाहिए? सीधे Telegram पर मैसेज करें!'}
            </p>
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-x-3.5 gap-y-1 text-[11px] font-medium text-rose-100 pt-0.5">
              <span className="inline-flex items-center gap-1">
                <svg viewBox="0 0 16 16" className="w-3.5 h-3.5 text-amber-300 shrink-0" fill="none" aria-hidden="true">
                  <path d="M3.5 8.3l2.8 2.8 6.2-6.2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                {lang === 'en' ? 'Live Preview' : 'लाइव प्रीव्यू'}
              </span>
              <span className="inline-flex items-center gap-1">
                <svg viewBox="0 0 16 16" className="w-3.5 h-3.5 text-amber-300 shrink-0" fill="none" aria-hidden="true">
                  <path d="M3.5 8.3l2.8 2.8 6.2-6.2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                {lang === 'en' ? '100% Safe Documents' : '100% सुरक्षित दस्तावेज़'}
              </span>
              <span className="inline-flex items-center gap-1">
                <svg viewBox="0 0 16 16" className="w-3.5 h-3.5 text-amber-300 shrink-0" fill="none" aria-hidden="true">
                  <path d="M3.5 8.3l2.8 2.8 6.2-6.2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                {lang === 'en' ? 'Official PDF Receipt' : 'आधिकारिक PDF रसीद'}
              </span>
            </div>
          </div>

          {/* Right Telegram action button */}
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
              <span>{lang === 'en' ? 'Message on Telegram' : 'Telegram पर मैसेज करें'}</span>
            </a>
          </div>

          {/* Warm ambient glows */}
          <div className="absolute -left-10 -top-10 w-36 h-36 bg-amber-300/15 rounded-full blur-2xl pointer-events-none" />
          <div className="absolute -right-12 -bottom-12 w-44 h-44 bg-black/25 rounded-full blur-2xl pointer-events-none" />
        </div>
      </div>

      {/* FULL MENU DRAWER (Scrollable on all desktop & mobile heights, click backdrop or Esc to close) */}
      {drawerOpen && (
        <div
          className="fixed inset-0 top-16 z-50 bg-black/50 backdrop-blur-[2px] flex flex-col"
          onClick={() => setDrawerOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label={lang === 'en' ? 'All Categories Menu' : 'सभी श्रेणियां मेनू'}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-h-[calc(100vh-4rem)] overflow-y-auto overscroll-contain bg-white dark:bg-[#080f1d] border-b border-slate-200 dark:border-slate-800 shadow-2xl"
          >
            <div className="max-w-5xl mx-auto px-4 sm:px-6 py-4 space-y-3">
              <div className="flex items-center justify-between px-1">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {lang === 'en' ? 'All Categories' : 'सभी श्रेणियां'} ({CATEGORIES.length})
                </span>
                <button
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Close menu"
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:border-sky-500 transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>{lang === 'en' ? 'Close' : 'बंद करें'}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {CATEGORIES.map((cat) => {
                  const isSelected = activeCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      onClick={() => handleSelectCategory(cat.id)}
                      className={`w-full text-left px-4 py-3 rounded-xl text-sm font-semibold transition-colors flex items-center justify-between gap-2 border ${
                        isSelected
                          ? 'bg-sky-500/15 border-sky-500/40 text-sky-700 dark:text-sky-300'
                          : 'bg-slate-50 dark:bg-[#0d1526] border-slate-200/70 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:border-sky-500/50 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                      }`}
                    >
                      <span className="truncate">{lang === 'en' ? cat.labelEn : cat.labelHi}</span>
                      <span className="font-mono-num text-xs px-2 py-0.5 rounded-md bg-white/70 dark:bg-slate-900/70 text-slate-600 dark:text-slate-300 shrink-0">
                        {categoryActiveCounts[cat.id] || 0}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 px-1">
                <span>{lang === 'en' ? 'All-India Recruitment & Yojana Portal' : 'अखिल भारतीय भर्ती एवं योजना पोर्टल'}</span>
                <button
                  type="button"
                  onClick={() => {
                    setDrawerOpen(false);
                    setPhotoResizerOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-600/15 hover:bg-sky-600/25 border border-sky-500/40 text-sky-700 dark:text-sky-300 font-semibold transition-colors"
                >
                  <ImageIcon className="w-3.5 h-3.5" />
                  <span>{lang === 'en' ? 'Photo & Sign Resize Tool' : 'फोटो व साइन रीसाइज़ टूल'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* DETAIL PAGE ROUTE OR MAIN PORTAL VIEW */}
      {selectedSlug ? (
        isLoadingDetail && !activeDetailItem ? (
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-20 flex flex-col items-center justify-center">
            <MascotLoader
              mode="flying"
              size="lg"
              message="Loading verified details..."
            />
          </div>
        ) : activeDetailItem ? (
          <DetailPage
            item={activeDetailItem}
            allItems={items}
            relatedItems={detailRelatedItems}
            lang={lang}
            isSaved={savedIds.includes(activeDetailItem.id)}
            onToggleSave={(id) => toggleSave(id)}
            onBack={handleBackFromDetail}
            onSelectState={handleSelectState}
            onSelectItem={handleOpenItem}
            onTriggerWish={triggerBestWish}
            onOpenPhotoResizer={() => setPhotoResizerOpen(true)}
          />
        ) : (
          <div className="max-w-2xl mx-auto px-4 py-16 text-center space-y-4">
            <p className="text-base font-bold text-slate-900 dark:text-white">
              {lang === 'en' ? 'Notice not found or archived' : 'यह सूचना उपलब्ध नहीं है'}
            </p>
            <button
              onClick={handleBackFromDetail}
              className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold"
            >
              {lang === 'en' ? 'Back to Portal' : 'वापस पोर्टल पर'}
            </button>
          </div>
        )
      ) : (
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* URGENT CLOSING DEADLINE STRIP (strictly truthful: 48h vs 7d) */}
          {(urgent48h.length > 0 || urgent7d.length > 0) && (() => {
            const is48h = urgent48h.length > 0;
            const stripItems = is48h ? urgent48h : urgent7d;
            const stripCount = is48h ? urgentCount48h : urgentCount7d;
            return (
              <section
                aria-label={is48h ? 'Closing within 48 hours' : 'Closing within 7 days'}
                className={`mb-6 rounded-2xl border p-3.5 sm:p-4 ${
                  is48h
                    ? 'bg-rose-500/8 dark:bg-rose-950/35 border-rose-500/35'
                    : 'bg-amber-500/8 dark:bg-amber-950/30 border-amber-500/35'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-flex h-2 w-2 rounded-full ${
                        is48h ? 'bg-rose-500' : 'bg-amber-500'
                      }`}
                    />
                    <h2
                      className={`text-xs sm:text-sm font-bold tracking-tight ${
                        is48h
                          ? 'text-rose-700 dark:text-rose-300'
                          : 'text-amber-700 dark:text-amber-300'
                      }`}
                    >
                      {is48h
                        ? lang === 'en'
                          ? `Closing Within 48 Hours (${stripCount})`
                          : `48 घंटे में बंद होने वाले (${stripCount})`
                        : lang === 'en'
                        ? `Closing Within 7 Days (${stripCount})`
                        : `अगले 7 दिनों में बंद होने वाले (${stripCount})`}
                    </h2>
                  </div>
                  <button
                    onClick={() => {
                      setStatusTab('closing_soon');
                      setSortBy('closing');
                    }}
                    className={`inline-flex items-center gap-1 text-xs font-semibold hover:underline ${
                      is48h
                        ? 'text-rose-700 dark:text-rose-300'
                        : 'text-amber-700 dark:text-amber-300'
                    }`}
                  >
                    <span>{lang === 'en' ? 'View All Closing' : 'सभी अंतिम तिथि देखें'}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="flex gap-2.5 overflow-x-auto pb-1 scrollbar-thin">
                  {stripItems.map((u) => {
                    const days = typeof u.daysRemaining === 'number' ? u.daysRemaining : null;
                    const dueLabel =
                      days === null
                        ? ''
                        : days <= 0
                        ? lang === 'en'
                          ? 'Ends today'
                          : 'आज अंतिम दिन'
                        : days === 1
                        ? lang === 'en'
                          ? '1 day left'
                          : '1 दिन शेष'
                        : lang === 'en'
                        ? `${days} days left`
                        : `${days} दिन शेष`;
                    const isCalSaved = calendarSavedId === u.id;
                    return (
                      <div
                        key={u.id}
                        onClick={() => handleOpenItem(u)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            handleOpenItem(u);
                          }
                        }}
                        className="group flex items-center justify-between gap-3 shrink-0 min-w-[260px] max-w-[330px] px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#0d1526] border border-slate-200 dark:border-slate-800 hover:border-sky-500 transition-colors cursor-pointer"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-900 dark:text-white truncate group-hover:text-sky-600 dark:group-hover:text-sky-400">
                            {lang === 'en' ? u.title.en : u.title.hi}
                          </p>
                          <div className="flex items-center gap-2 mt-0.5 text-[11px] font-medium">
                            <span
                              className={`inline-flex items-center gap-1 ${
                                is48h
                                  ? 'text-rose-600 dark:text-rose-400'
                                  : 'text-amber-600 dark:text-amber-400'
                              }`}
                            >
                              <Clock className="w-3 h-3" />
                              {dueLabel}
                            </span>
                            {u.lastDate && (
                              <span className="text-slate-400 dark:text-slate-500 font-mono-num">
                                {formatCompactDate(u.lastDate)}
                              </span>
                            )}
                          </div>
                        </div>
                        {canAddCalendarReminder(u) && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              const ok = downloadCalendarReminder(u, lang);
                              if (ok) {
                                setCalendarSavedId(u.id);
                                setTimeout(() => {
                                  setCalendarSavedId((curr) => (curr === u.id ? null : curr));
                                }, 2500);
                              }
                            }}
                            title={lang === 'en' ? 'Save last date to calendar (.ics)' : 'अंतिम तिथि कैलेंडर में सेव करें (.ics)'}
                            aria-label={lang === 'en' ? 'Save last date to calendar' : 'अंतिम तिथि कैलेंडर में सेव करें'}
                            className={`shrink-0 inline-flex items-center justify-center w-8 h-8 rounded-lg border transition-colors ${
                              isCalSaved
                                ? 'border-emerald-500/60 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                                : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#080f1d] text-slate-600 dark:text-slate-300 hover:border-emerald-500 hover:text-emerald-600 dark:hover:text-emerald-400'
                            }`}
                          >
                            {isCalSaved ? <Check className="w-3.5 h-3.5" /> : <CalendarPlus className="w-3.5 h-3.5" />}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })()}

          {/* HERO SECTION */}
          <section className="mb-8">
            <p className="text-sm font-semibold text-sky-600 dark:text-sky-400 mb-2">
              {lang === 'en' ? currentCategoryConfig.kickerEn : currentCategoryConfig.kickerHi}
            </p>
            <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-slate-900 dark:text-white max-w-3xl text-balance mb-3">
              {activeCategory === 'yojna' && currentStateObj
                ? `${lang === 'en' ? currentStateObj.name : currentStateObj.nameHi} — ${lang === 'en' ? 'Sarkari Yojana' : 'सरकारी योजनाएं'}`
                : lang === 'en'
                ? currentCategoryConfig.heroTitleEn
                : currentCategoryConfig.heroTitleHi}
            </h1>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed mb-6">
              {lang === 'en' ? currentCategoryConfig.heroDescEn : currentCategoryConfig.heroDescHi}
            </p>

            {/* Search + Auto-Sync Verification Action Row */}
            <div className="flex flex-col md:flex-row md:items-center gap-3">
              <div className="relative flex-1 max-w-xl">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={
                    lang === 'en'
                      ? 'Search scheme, state, department, qualification...'
                      : 'योजना, राज्य, विभाग या योग्यता खोजें...'
                  }
                  className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-white dark:bg-[#0d1526] border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-sky-500"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => setPhotoResizerOpen(true)}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white dark:bg-[#0d1526] border border-sky-500/50 hover:border-sky-500 hover:bg-sky-50 dark:hover:bg-sky-950/40 text-sky-700 dark:text-sky-300 text-xs sm:text-sm font-bold transition-colors whitespace-nowrap shrink-0"
              >
                <ImageIcon className="w-4 h-4 text-sky-500 shrink-0" />
                <span>{lang === 'en' ? 'Photo & Sign Resize Tool' : 'फोटो व साइन रीसाइज़ टूल'}</span>
              </button>
            </div>
          </section>

          {(activeCategory === 'samvida' || activeCategory === 'private-jobs') && (
            <section className="mb-6 p-3 rounded-2xl bg-slate-100 dark:bg-[#0d1526] border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => handleSelectCategory('samvida')}
                  className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-colors whitespace-nowrap ${
                    activeCategory === 'samvida'
                      ? 'bg-sky-600 text-white shadow'
                      : 'bg-white dark:bg-[#080f1d] text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:border-sky-500'
                  }`}
                >
                  {lang === 'en' ? 'Samvida & Hospital Jobs' : 'संविदा व अस्पताल भर्तियां'} (
                  <span className="font-mono-num">
                    {categoryActiveCounts['samvida'] || 0}
                  </span>
                  )
                </button>
                <button
                  onClick={() => handleSelectCategory('private-jobs')}
                  className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-colors whitespace-nowrap ${
                    activeCategory === 'private-jobs'
                      ? 'bg-emerald-600 text-white shadow'
                      : 'bg-white dark:bg-[#080f1d] text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:border-emerald-500'
                  }`}
                >
                  {lang === 'en' ? 'Private Sector (Reputed Companies)' : 'प्राइवेट सेक्टर (प्रतिष्ठित कंपनियां)'} (
                  <span className="font-mono-num">
                    {categoryActiveCounts['private-jobs'] || 0}
                  </span>
                  )
                </button>
              </div>
              <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
                {lang === 'en'
                  ? 'Govt/Hospital Samvida & Reputed Private Company Portals are kept cleanly separate.'
                  : 'सरकारी/अस्पताल संविदा और प्रतिष्ठित प्राइवेट कंपनी पोर्टल अलग-अलग रखे गए हैं।'}
              </p>
            </section>
          )}

          {(activeCategory === 'admit-card' || activeCategory === 'samvida-admit-card') && (
            <section className="mb-6 p-3 rounded-2xl bg-slate-100 dark:bg-[#0d1526] border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => handleSelectCategory('admit-card')}
                  className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-colors whitespace-nowrap ${
                    activeCategory === 'admit-card'
                      ? 'bg-sky-600 text-white shadow'
                      : 'bg-white dark:bg-[#080f1d] text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:border-sky-500'
                  }`}
                >
                  {lang === 'en' ? 'Admit Card (Govt)' : 'सरकारी एडमिट कार्ड'} (
                  <span className="font-mono-num">
                    {categoryActiveCounts['admit-card'] || 0}
                  </span>
                  )
                </button>
                <button
                  onClick={() => handleSelectCategory('samvida-admit-card')}
                  className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-colors whitespace-nowrap ${
                    activeCategory === 'samvida-admit-card'
                      ? 'bg-amber-500 text-slate-950 shadow'
                      : 'bg-white dark:bg-[#080f1d] text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:border-amber-500'
                  }`}
                >
                  {lang === 'en' ? 'Samvida Admit Card' : 'संविदा एडमिट कार्ड'} (
                  <span className="font-mono-num">
                    {categoryActiveCounts['samvida-admit-card'] || 0}
                  </span>
                  )
                </button>
              </div>
              <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
                {lang === 'en'
                  ? 'Permanent Govt & Samvida / NHM Admit Cards are maintained strictly separate.'
                  : 'स्थाई सरकारी और संविदा / NHM एडमिट कार्ड बिल्कुल अलग-अलग रखे गए हैं।'}
              </p>
            </section>
          )}

          {/* ALL-STATE YOJANA QUICK SELECTOR (28 States + 8 UTs + All India) */}
          {activeCategory === 'yojna' && (
            <section className="mb-8 p-4 rounded-2xl bg-white dark:bg-[#0d1526] border border-slate-200 dark:border-slate-800">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
                  <MapPin className="w-4 h-4 text-sky-500" />
                  <span>
                    {lang === 'en'
                      ? 'Browse All 28 States & 8 Union Territories'
                      : 'सभी 28 राज्यों और 8 केंद्र शासित प्रदेशों की योजनाएं'}
                  </span>
                </div>
                <button
                  onClick={() => setAllStatesModalOpen(true)}
                  className="text-xs font-semibold text-sky-600 dark:text-sky-400 hover:underline whitespace-nowrap shrink-0"
                >
                  {lang === 'en' ? 'View All 37 States & UTs Directory →' : 'सभी 37 राज्य देखें →'}
                </button>
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
                <button
                  onClick={() => handleSelectState('all')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                    selectedStateSlug === 'all'
                      ? 'bg-sky-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800'
                  }`}
                >
                  {lang === 'en' ? 'All States' : 'सभी राज्य'}
                </button>
                {INDIA_STATES_AND_UTS.slice(0, 14).map((st) => (
                  <button
                    key={st.slug}
                    onClick={() => handleSelectState(st.slug)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                      selectedStateSlug === st.slug
                        ? 'bg-sky-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800'
                    }`}
                  >
                    {lang === 'en' ? st.name.replace(' (Central)', '') : st.nameHi.replace(' (केंद्रीय)', '')}
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* FILTER & VIEW BAR (Status Tabs + Sort/View + Zero Fee & Walk-in Chips + Expired Archive + Qualification/State/District/Sector Dropdowns) */}
          <section className="space-y-3 mb-6 pb-5 border-b border-slate-200 dark:border-slate-800">
            {/* Row 1: Active / Closing Soon / Saved | Sort & View Toggle */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-[#0d1526] border border-slate-200 dark:border-slate-800">
                <button
                  onClick={() => setStatusTab('active')}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    statusTab === 'active'
                      ? 'bg-white dark:bg-sky-600/25 text-sky-700 dark:text-sky-300 border border-sky-500/40 shadow-sm'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {lang === 'en' ? 'Active' : 'सक्रिय'} (<span className="font-mono-num">{counts.active}</span>)
                </button>
                <button
                  onClick={() => setStatusTab('closing_soon')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    statusTab === 'closing_soon'
                      ? 'bg-white dark:bg-amber-600/25 text-amber-700 dark:text-amber-300 border border-amber-500/40 shadow-sm'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Clock className="w-3.5 h-3.5" />
                  <span>
                    {lang === 'en' ? 'Closing Soon' : 'जल्द बंद'} (<span className="font-mono-num">{counts.closingSoon}</span>)
                  </span>
                </button>
                <button
                  onClick={() => setStatusTab('saved')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    statusTab === 'saved'
                      ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Bookmark className="w-3.5 h-3.5" />
                  <span>
                    {lang === 'en' ? 'Saved' : 'सहेजे गए'} (<span className="font-mono-num">{counts.saved}</span>)
                  </span>
                </button>
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-3">
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white dark:bg-[#0d1526] border border-slate-200 dark:border-slate-800 text-xs">
                  <span className="text-slate-500 dark:text-slate-400">{lang === 'en' ? 'Sort:' : 'क्रम:'}</span>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as 'latest' | 'closing')}
                    className="bg-transparent text-slate-900 dark:text-white font-semibold focus:outline-none cursor-pointer"
                  >
                    <option value="latest" className="bg-white dark:bg-[#0d1526]">
                      {lang === 'en' ? 'Latest' : 'नवीनतम'}
                    </option>
                    <option value="closing" className="bg-white dark:bg-[#0d1526]">
                      {lang === 'en' ? 'Closing Soon' : 'अंतिम तिथि'}
                    </option>
                  </select>
                </div>

                <div className="flex items-center p-1 rounded-xl bg-slate-100 dark:bg-[#0d1526] border border-slate-200 dark:border-slate-800">
                  <button
                    onClick={() => setViewMode('card')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      viewMode === 'card'
                        ? 'bg-white dark:bg-sky-600/25 text-sky-700 dark:text-sky-300 border border-sky-500/40 shadow-sm'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <LayoutGrid className="w-3.5 h-3.5" />
                    <span>{lang === 'en' ? 'Card View' : 'कार्ड व्यू'}</span>
                  </button>
                  <button
                    onClick={() => setViewMode('quick')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      viewMode === 'quick'
                        ? 'bg-white dark:bg-sky-600/25 text-sky-700 dark:text-sky-300 border border-sky-500/40 shadow-sm'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <List className="w-3.5 h-3.5" />
                    <span>{lang === 'en' ? 'Quick List' : 'त्वरित सूची'}</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Row 2: Quick Pills (Zero Fee ₹0 + Walk-in / No Exam) + Expired Archive & Live Count */}
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => setZeroFeeOnly((prev) => !prev)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border text-xs font-semibold transition-colors whitespace-nowrap ${
                    zeroFeeOnly
                      ? 'bg-emerald-600 border-emerald-500 text-white'
                      : 'bg-white dark:bg-[#0d1526] border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:border-emerald-500/60'
                  }`}
                >
                  <IndianRupee className="w-3.5 h-3.5 text-emerald-500" />
                  <span className={zeroFeeOnly ? 'text-white' : ''}>
                    {lang === 'en' ? 'Zero Fee ₹0' : 'शून्य शुल्क ₹0'} (<span className="font-mono-num">{counts.zeroFee}</span>)
                  </span>
                </button>

                <button
                  onClick={() => setWalkInNoExamOnly((prev) => !prev)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border text-xs font-semibold transition-colors whitespace-nowrap ${
                    walkInNoExamOnly
                      ? 'bg-sky-600 border-sky-500 text-white'
                      : 'bg-white dark:bg-[#0d1526] border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:border-sky-500/60'
                  }`}
                >
                  <UserCheck className="w-3.5 h-3.5 text-sky-500" />
                  <span className={walkInNoExamOnly ? 'text-white' : ''}>
                    {lang === 'en' ? 'Walk-in / No Exam' : 'बिना परीक्षा / सीधी मेरिट'} (
                    <span className="font-mono-num">{counts.walkInNoExam}</span>)
                  </span>
                </button>

                <button
                  onClick={() => setStatusTab((prev) => (prev === 'closed' ? 'active' : 'closed'))}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border text-xs font-semibold transition-colors whitespace-nowrap ${
                    statusTab === 'closed'
                      ? 'bg-rose-600 border-rose-500 text-white'
                      : 'bg-white dark:bg-[#0d1526] border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-rose-500/60'
                  }`}
                >
                  <span>
                    {lang === 'en' ? 'Expired Archive' : 'समाप्त पुरालेख'} (<span className="font-mono-num">{counts.closed}</span>)
                  </span>
                </button>
              </div>

              <span className="text-xs text-slate-500 dark:text-slate-400 font-medium font-mono-num">
                {lang === 'en'
                  ? `Showing ${visibleItems.length} of ${totalItems} ${
                      statusTab === 'closed' ? 'expired' : statusTab === 'closing_soon' ? 'closing soon' : statusTab === 'saved' ? 'saved' : 'active'
                    } ${currentCategoryConfig.labelEn}`
                  : `${totalItems} में से ${visibleItems.length} ${currentCategoryConfig.labelHi} प्रदर्शित`}
              </span>
            </div>

            {/* Row 3: Qualification, State + District/City, and Field/Sector Multi-Facet Dropdowns */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 pt-1">
              <div className="md:col-span-4 relative flex items-center">
                <GraduationCap className="w-4 h-4 text-sky-500 absolute left-3.5 pointer-events-none" />
                <select
                  value={selectedQualification}
                  onChange={(e) => setSelectedQualification(e.target.value)}
                  aria-label="Filter by Qualification"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white dark:bg-[#0d1526] border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-800 dark:text-slate-100 focus:outline-none focus:border-sky-500 cursor-pointer"
                >
                  <option value="all">
                    {lang === 'en' ? 'All Qualifications (10th, 12th, Grad...)' : 'सभी योग्यताएं (10वीं, 12वीं, स्नातक...)'}
                  </option>
                  <option value="10th">{lang === 'en' ? '10th Pass / Matriculation' : '10वीं पास / मैट्रिक'}</option>
                  <option value="12th">{lang === 'en' ? '12th Pass / 10+2 Intermediate' : '12वीं पास / इंटरमीडिएट'}</option>
                  <option value="iti-diploma">{lang === 'en' ? 'ITI / Diploma / Polytechnic' : 'आईटीआई / डिप्लोमा'}</option>
                  <option value="medical-nursing">{lang === 'en' ? 'Medical / Nursing / ANM / GNM' : 'मेडिकल / नर्सिंग / एएनएम / जीएनएम'}</option>
                  <option value="graduate">{lang === 'en' ? 'Graduate / Bachelor Degree' : 'स्नातक (Graduate)'}</option>
                  <option value="pg-tech">{lang === 'en' ? 'Post Graduate / B.Tech / Master' : 'परास्नातक / बी.टेक / एम.टेक'}</option>
                </select>
              </div>

              <div className="md:col-span-2">
                <select
                  value={selectedStateSlug}
                  onChange={(e) => handleSelectState(e.target.value)}
                  aria-label="Filter by State"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#0d1526] border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-800 dark:text-slate-100 focus:outline-none focus:border-sky-500 cursor-pointer"
                >
                  <option value="all">{lang === 'en' ? 'All States' : 'सभी राज्य'}</option>
                  {INDIA_STATES_AND_UTS.map((st) => (
                    <option key={st.slug} value={st.slug}>
                      {lang === 'en' ? st.name : st.nameHi}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-3 relative flex items-center">
                <MapPin className="w-4 h-4 text-sky-500 absolute left-3.5 pointer-events-none" />
                <select
                  value={selectedDistrict}
                  onChange={(e) => setSelectedDistrict(e.target.value)}
                  aria-label="Filter by District or City"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white dark:bg-[#0d1526] border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-800 dark:text-slate-100 focus:outline-none focus:border-sky-500 cursor-pointer"
                >
                  <option value="all">{lang === 'en' ? 'All Districts / Cities' : 'सभी जिले / शहर'}</option>
                  {availableDistricts.map((dist) => (
                    <option key={dist} value={dist}>
                      {dist}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-3">
                <select
                  value={selectedSector}
                  onChange={(e) => setSelectedSector(e.target.value)}
                  aria-label="Filter by Sector or Field"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#0d1526] border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-800 dark:text-slate-100 focus:outline-none focus:border-sky-500 cursor-pointer"
                >
                  <option value="all">{lang === 'en' ? 'All Fields / Sectors' : 'सभी क्षेत्र / विभाग'}</option>
                  {availableSectors.map((sec) => (
                    <option key={sec} value={sec}>
                      {sec}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </section>

          {/* RESULTS DISPLAY */}
          {loadError ? (
            <div className="py-16 px-6 rounded-2xl bg-white dark:bg-[#0d1526] border border-slate-200 dark:border-slate-800 flex items-center justify-center">
              <MascotLoader
                mode="error"
                size="lg"
                message="Site is not loading right now"
                subMessage="Please check your internet connection and try again."
                onRetry={() => fetchPage(0, false)}
                retryLabel="Try Again"
              />
            </div>
          ) : splashPhase !== 'done' || isLoadingInitial ? (
            <div className="py-16 px-6 rounded-2xl bg-white dark:bg-[#0d1526] border border-slate-200 dark:border-slate-800 flex items-center justify-center">
              <MascotLoader
                mode={splashPhase === 'landing' && !isLoadingInitial ? 'landing' : 'flying'}
                size="lg"
                message={
                  splashPhase === 'landing' && !isLoadingInitial
                    ? 'Site loaded!'
                    : 'Loading latest verified updates...'
                }
              />
            </div>
          ) : visibleItems.length === 0 ? (
            <div className="p-12 rounded-2xl bg-white dark:bg-[#0d1526] border border-slate-200 dark:border-slate-800 text-center">
              <p className="text-base font-bold text-slate-900 dark:text-white mb-2">
                {statusTab === 'closed'
                  ? lang === 'en'
                    ? 'No Expired / Closed Notices in this Category'
                    : 'इस श्रेणी में कोई बंद योजना नहीं है'
                  : admitWatchlist.length > 0 && statusTab === 'active'
                  ? lang === 'en'
                    ? activeCategory === 'answer-key'
                      ? 'No Newly Released Answer Keys Live Right Now'
                      : activeCategory === 'result'
                      ? 'No Newly Released Results Live Right Now'
                      : 'No Newly Released Admit Cards Live Right Now'
                    : activeCategory === 'answer-key'
                    ? 'अभी कोई नई आधिकारिक आंसर की जारी नहीं हुई है'
                    : activeCategory === 'result'
                    ? 'अभी कोई नया आधिकारिक परिणाम जारी नहीं हुआ है'
                    : 'अभी कोई नया आधिकारिक एडमिट कार्ड जारी नहीं हुआ है'
                  : lang === 'en'
                  ? 'No Active Listings Match Your Filter'
                  : 'आपके फ़िल्टर से कोई सक्रिय परिणाम नहीं मिला'}
              </p>
              <p className="text-sm text-slate-500 dark:text-slate-400 mb-5">
                {admitWatchlist.length > 0 && statusTab === 'active'
                  ? lang === 'en'
                    ? 'Check the Official Board Watchlist below — new releases are auto-added to this Live list as soon as published.'
                    : 'नीचे आधिकारिक बोर्ड वॉचलिस्ट देखें — जैसे ही नया नोटिस जारी होगा, वह अपने आप ऊपर Live सूची में जुड़ जाएगा।'
                  : lang === 'en'
                  ? 'Try resetting filters or switching back to Active listings.'
                  : 'कृपया फ़िल्टर रीसेट करें या सक्रिय टैब चुनकर दोबारा देखें।'}
              </p>
              <button
                onClick={() => {
                  setStatusTab('active');
                  setSearchQuery('');
                  setSelectedQualification('all');
                  setSelectedDistrict('all');
                  setSelectedSector('all');
                  setZeroFeeOnly(false);
                  setWalkInNoExamOnly(false);
                  handleSelectState('all');
                }}
                className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold transition-colors"
              >
                {lang === 'en' ? 'Show All Active' : 'सभी सक्रिय दिखाएं'}
              </button>
            </div>
          ) : viewMode === 'card' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {visibleItems.map((item) => {
                const status = item.lifecycleStatus || 'active';
                const isClosed = status === 'closed';
                const isClosingSoon = status === 'closing_soon';
                const imgBroken = failedImages[item.id];
                const actionCopy = getCategoryActionCopy(item.category);
                const monogram = getOrgMonogram(item);
                const sectorLabel = getSectorChipLabel(item, lang);
                const cardImage = getSmartCardImage(item);

                return (
                  <article
                    key={item.id}
                    onClick={() => handleOpenItem(item)}
                    className={`group card-3d-lift bg-white dark:bg-[#0d1526] border border-slate-200 dark:border-slate-800 hover:border-sky-500/70 rounded-2xl overflow-hidden cursor-pointer flex flex-col justify-between ${
                      isClosed ? 'opacity-80' : ''
                    }`}
                  >
                    <div>
                      {/* Sector-Matched Photograph + Distinct Org Monogram Badge */}
                      <div className="relative aspect-video w-full bg-slate-900 overflow-hidden">
                        {!imgBroken ? (
                          <img
                            src={cardImage}
                            alt={lang === 'en' ? item.title.en : item.title.hi}
                            loading="lazy"
                            decoding="async"
                            referrerPolicy="no-referrer"
                            onError={() => setFailedImages((p) => ({ ...p, [item.id]: true }))}
                            className={`w-full h-full object-cover transition-transform duration-300 group-hover:scale-105 ${
                              isClosed ? 'grayscale opacity-75' : ''
                            }`}
                          />
                        ) : (
                          <div className="w-full h-full bg-gradient-to-br from-slate-800 to-slate-950 flex items-center justify-center">
                            <Building2 className="w-10 h-10 text-slate-500" />
                          </div>
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/25 pointer-events-none" />
                        <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2 pointer-events-none">
                          <span
                            className={`inline-flex items-center justify-center px-2 py-0.5 rounded-md text-[10px] font-extrabold tracking-wide text-white shadow-md ${monogram.bgClass}`}
                          >
                            {monogram.code}
                          </span>
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-black/60 text-white backdrop-blur-sm truncate">
                            {sectorLabel}
                          </span>
                        </div>
                      </div>

                      <div className="p-4 sm:p-5 space-y-3.5">
                        {/* 4-Box Summary Grid Directly Below Photo */}
                        <div className="grid grid-cols-2 bg-slate-50 dark:bg-[#080f1d] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden text-xs">
                          {/* Box 1: Total Vacancies / Coverage */}
                          <div className="p-2.5 border-b border-r border-slate-200 dark:border-slate-800 space-y-0.5">
                            <span className="text-[10px] text-slate-500 dark:text-slate-400 block">
                              {item.category === 'yojna'
                                ? lang === 'en'
                                  ? 'Total Scope / Beneficiaries'
                                  : 'योजना लक्ष्य'
                                : lang === 'en'
                                ? 'Total Vacancies'
                                : 'कुल पद'}
                            </span>
                            <span className="font-bold font-mono-num text-slate-900 dark:text-white block truncate">
                              {item.totalPosts || (lang === 'en' ? 'Official Notice' : 'आधिकारिक सूचना')}
                            </span>
                          </div>

                          {/* Box 2: Verified Start Date & Last Date */}
                          <div className="p-2.5 border-b border-slate-200 dark:border-slate-800 space-y-0.5">
                            <span className="text-[10px] text-slate-500 dark:text-slate-400 flex items-center justify-between gap-1">
                              <span className="truncate">
                                {lang === 'en' ? 'Start & Last Date' : 'प्रारंभ व अंतिम तिथि'}
                              </span>
                              <span className="text-[9px] font-semibold text-emerald-600 dark:text-emerald-400 shrink-0">
                                {lang === 'en' ? 'Verified' : 'सत्यापित'}
                              </span>
                            </span>
                            <div className="font-mono-num leading-tight space-y-0.5">
                              <div className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold truncate">
                                {lang === 'en' ? 'Start:' : 'शुरू:'} {formatCompactDate(item.startDate)}
                              </div>
                              <div
                                className={`text-[11px] font-bold truncate ${
                                  isClosed ? 'text-rose-500' : 'text-amber-600 dark:text-amber-400'
                                }`}
                              >
                                {lang === 'en' ? 'Last:' : 'अंतिम:'}{' '}
                                {item.deadlineType === 'ongoing'
                                  ? lang === 'en'
                                    ? 'Ongoing'
                                    : 'निरंतर'
                                  : formatCompactDate(item.lastDate)}
                              </div>
                            </div>
                          </div>

                          {/* Box 3: In-Hand Salary / Benefit */}
                          <div className="p-2.5 border-r border-slate-200 dark:border-slate-800 space-y-0.5">
                            <span className="text-[10px] text-slate-500 dark:text-slate-400 block truncate">
                              {item.category === 'yojna'
                                ? lang === 'en'
                                  ? 'Benefit / Grant'
                                  : 'योजना लाभ'
                                : lang === 'en'
                                ? 'Est. In-Hand Salary'
                                : 'इन-हैंड सैलरी'}
                            </span>
                            <span className="font-bold text-emerald-600 dark:text-emerald-400 block truncate">
                              {item.salaryBreakdown?.netInHand ||
                                (item.salaryDetails
                                  ? lang === 'en'
                                    ? item.salaryDetails.en
                                    : item.salaryDetails.hi
                                  : lang === 'en'
                                  ? item.benefits.en
                                  : item.benefits.hi)}
                            </span>
                          </div>

                          {/* Box 4: Application Fee */}
                          <div className="p-2.5 space-y-0.5">
                            <span className="text-[10px] text-slate-500 dark:text-slate-400 block truncate">
                              {lang === 'en' ? 'Application Fee' : 'आवेदन शुल्क'}
                            </span>
                            <span className="font-semibold text-slate-900 dark:text-white block truncate">
                              {item.fee}
                            </span>
                          </div>
                        </div>

                        {/* Unboxed Metadata Line + Live Synced Badge */}
                        <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                          <div className="flex items-center gap-1.5 truncate">
                            <span className="font-semibold text-slate-700 dark:text-slate-200 truncate">
                              {item.state}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="text-emerald-600 dark:text-emerald-400 font-semibold shrink-0">
                              {lang === 'en' ? 'Live Synced' : 'लाइव सिंक्ड'}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="truncate">{item.sector}</span>
                          </div>
                          <span
                            className={`font-semibold shrink-0 ${
                              isClosed
                                ? 'text-rose-500'
                                : isClosingSoon
                                ? 'text-amber-500'
                                : 'text-emerald-600 dark:text-emerald-400'
                            }`}
                          >
                            {isClosed
                              ? lang === 'en'
                                ? 'Closed'
                                : 'बंद'
                              : isClosingSoon
                              ? lang === 'en'
                                ? `${item.daysRemaining}d Left · Open`
                                : `${item.daysRemaining} दिन · खुला`
                              : item.daysRemaining !== null && item.daysRemaining !== undefined
                              ? lang === 'en'
                                ? `${item.daysRemaining}d Left · Open`
                                : `${item.daysRemaining} दिन · खुला`
                              : lang === 'en'
                              ? 'Open · Ongoing'
                              : 'सक्रिय · चालू'}
                          </span>
                        </div>

                        {/* Title */}
                        <h2 className="text-base font-bold text-slate-900 dark:text-white group-hover:text-sky-600 dark:group-hover:text-sky-400 transition-colors line-clamp-2 leading-snug">
                          {lang === 'en' ? item.title.en : item.title.hi}
                        </h2>

                        {/* Organization */}
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          {lang === 'en' ? item.organization.en : item.organization.hi}
                        </p>

                        {/* Brief Description */}
                        <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed">
                          {lang === 'en' ? item.description.en : item.description.hi}
                        </p>
                      </div>
                    </div>

                    {/* Hairline Footer */}
                    <div className="px-5 py-3.5 border-t border-slate-100 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="font-mono-num text-slate-600 dark:text-slate-300 truncate pr-2">
                        {item.securityTrack === 'institutional_4_level'
                          ? item.institutionType === 'reputed_private_corporate'
                            ? lang === 'en'
                              ? 'Direct Company Portal'
                              : 'सीधा कंपनी पोर्टल'
                            : item.institutionType === 'trust_private_hospital'
                            ? lang === 'en'
                              ? 'Direct Hospital Portal'
                              : 'सीधा अस्पताल पोर्टल'
                            : lang === 'en'
                            ? 'Govt Hospital Portal'
                            : 'सरकारी अस्पताल पोर्टल'
                          : lang === 'en'
                          ? 'Official Govt Portal'
                          : 'आधिकारिक सरकारी पोर्टल'}
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 w-full pt-2">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleOpenItem(item);
                          }}
                          className="flex-1 min-w-[100px] px-2.5 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-semibold inline-flex items-center justify-center gap-1 text-[11px] transition-colors"
                        >
                          <span>{lang === 'en' ? 'View Details' : 'विवरण देखें'}</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>
                        <a
                          href={item.applyUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => {
                            e.stopPropagation();
                            triggerBestWish(
                              item,
                              item.applyUrl,
                              actionCopy.primaryBtnEn,
                              actionCopy.primaryBtnHi
                            );
                          }}
                          className="flex-1 min-w-[100px] px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold inline-flex items-center justify-center gap-1 text-[11px] transition-colors"
                        >
                          <span>{lang === 'en' ? actionCopy.primaryBtnEn : actionCopy.primaryBtnHi}</span>
                          <Globe className="w-3 h-3" />
                        </a>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            if (!actionCopy.showSecondaryAsHelp) {
                              triggerGetFormWish(
                                item,
                                actionCopy.detailAction1BtnEn,
                                actionCopy.detailAction1BtnHi
                              );
                            } else {
                              handleOpenItem(item);
                            }
                          }}
                          className="w-full px-2.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold inline-flex items-center justify-center gap-1 text-[11px] transition-colors"
                        >
                          <span>{lang === 'en' ? actionCopy.secondaryBtnEn : actionCopy.secondaryBtnHi}</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>
                        {(() => {
                          const noticeMeta = getOfficialNoticeLinkMeta(item);
                          return (
                            <a
                              href={noticeMeta.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={(e) => {
                                e.stopPropagation();
                                triggerBestWish(
                                  item,
                                  noticeMeta.url,
                                  noticeMeta.labelEn,
                                  noticeMeta.labelHi
                                );
                              }}
                              className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#080f1d] text-slate-700 dark:text-slate-200 hover:border-sky-500 font-medium inline-flex items-center justify-center gap-1 text-[11px] transition-colors"
                            >
                              <span>{lang === 'en' ? noticeMeta.labelEn : noticeMeta.labelHi}</span>
                            </a>
                          );
                        })()}
                        {actionCopy.showSyllabusChip && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleOpenItem(item);
                            }}
                            className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#080f1d] text-slate-700 dark:text-slate-200 hover:border-sky-500 font-medium inline-flex items-center justify-center gap-1 text-[11px] transition-colors"
                          >
                            <span>{lang === 'en' ? 'Syllabus' : 'सिलेबस'}</span>
                          </button>
                        )}
                        <a
                          href={`https://t.me/share/url?url=${encodeURIComponent(
                            `${window.location.origin}${
                              item.category === 'yojna' ? '/sarkari-yojana' : `/${item.category}`
                            }/${item.slug}`
                          )}&text=${encodeURIComponent(
                            `${lang === 'en' ? item.title.en : item.title.hi} (${item.state})${
                              item.lastDate && item.deadlineType !== 'ongoing' ? ` — Last Date: ${item.lastDate}` : ''
                            } | fillupo.in`
                          )}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          title={lang === 'en' ? 'Share on Telegram' : 'Telegram पर शेयर करें'}
                          aria-label={lang === 'en' ? 'Share on Telegram' : 'Telegram पर शेयर करें'}
                          className="px-2 py-1.5 rounded-lg border border-sky-200 dark:border-sky-800/70 bg-sky-50 dark:bg-sky-950/50 text-sky-600 dark:text-sky-300 hover:bg-sky-500 hover:text-white hover:border-sky-500 font-medium inline-flex items-center justify-center transition-colors"
                        >
                          <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 fill-current" aria-hidden="true">
                            <path d="M21.94 4.66a1.5 1.5 0 0 0-2.06-1.35L3.1 10.02a1.25 1.25 0 0 0 .08 2.35l4.23 1.4 1.62 5.05a1 1 0 0 0 1.64.44l2.46-2.25 4.38 3.22a1.4 1.4 0 0 0 2.2-.84l2.22-14.2a1.5 1.5 0 0 0 .01-.53ZM9.36 13.68l8.18-5.05-6.43 6.2-.25 2.55-1.5-3.7Z" />
                          </svg>
                        </a>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            const prefix = item.category === 'yojna' ? '/sarkari-yojana' : `/${item.category}`;
                            const shareUrl = `${window.location.origin}${prefix}/${item.slug}`;
                            if (navigator.share) {
                              navigator.share({ title: item.title.en, url: shareUrl }).catch(() => {});
                            } else {
                              navigator.clipboard?.writeText(shareUrl).catch(() => {});
                              setCopiedCardId(item.id);
                              setTimeout(() => setCopiedCardId((curr) => (curr === item.id ? null : curr)), 2000);
                            }
                          }}
                          className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#080f1d] text-slate-700 dark:text-slate-200 hover:border-sky-500 font-medium inline-flex items-center justify-center gap-1 text-[11px] transition-colors"
                        >
                          <span>
                            {copiedCardId === item.id
                              ? lang === 'en'
                                ? 'Copied'
                                : 'कॉपी'
                              : lang === 'en'
                              ? 'Share'
                              : 'शेयर'}
                          </span>
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            /* QUICK LIST VIEW */
            <div className="bg-white dark:bg-[#0d1526] border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#080e1a] text-slate-500 dark:text-slate-400 text-xs">
                      <th className="py-3.5 px-4 font-semibold">{lang === 'en' ? 'State' : 'राज्य'}</th>
                      <th className="py-3.5 px-4 font-semibold">{lang === 'en' ? 'Scheme / Recruitment Title' : 'योजना / भर्ती नाम'}</th>
                      <th className="py-3.5 px-4 font-semibold">{lang === 'en' ? 'Status' : 'स्थिति'}</th>
                      <th className="py-3.5 px-4 font-semibold">{lang === 'en' ? 'Closing Date' : 'अंतिम तिथि'}</th>
                      <th className="py-3.5 px-4 text-right font-semibold">{lang === 'en' ? 'Action' : 'कार्रवाई'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                    {visibleItems.map((item) => {
                      const isClosed = item.lifecycleStatus === 'closed';
                      const isClosingSoon = item.lifecycleStatus === 'closing_soon';
                      return (
                        <tr
                          key={item.id}
                          onClick={() => handleOpenItem(item)}
                          className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
                        >
                          <td className="py-3.5 px-4 whitespace-nowrap text-slate-600 dark:text-slate-300 font-medium">
                            {item.state}
                          </td>
                          <td className="py-3.5 px-4 font-semibold text-slate-900 dark:text-white max-w-md truncate">
                            {lang === 'en' ? item.title.en : item.title.hi}
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap text-xs font-semibold">
                            <span
                              className={
                                isClosed
                                  ? 'text-rose-500'
                                  : isClosingSoon
                                  ? 'text-amber-500'
                                  : 'text-emerald-600 dark:text-emerald-400'
                              }
                            >
                              {isClosed ? 'Closed' : isClosingSoon ? `Closing (${item.daysRemaining}d)` : 'Running'}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap font-mono-num text-slate-600 dark:text-slate-300">
                            {item.deadlineType === 'ongoing' ? 'Ongoing' : item.lastDate}
                          </td>
                          <td className="py-3.5 px-4 text-right whitespace-nowrap">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleOpenItem(item);
                              }}
                              className="px-3 py-1 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold"
                            >
                              {lang === 'en' ? 'Open' : 'देखें'}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* PROGRESSIVE 15-CARD SCROLL SENTINEL & FALLBACK BUTTON */}
          {!isLoadingInitial && visibleItems.length > 0 && (
            <div ref={loadMoreRef} className="mt-8 flex flex-col items-center justify-center gap-3">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400 font-mono-num">
                {lang === 'en'
                  ? `Showing ${visibleItems.length} of ${totalItems} verified listings`
                  : `${totalItems} में से ${visibleItems.length} सत्यापित परिणाम दिखाए जा रहे हैं`}
              </p>

              {hasMore && (
                <button
                  onClick={handleLoadMore}
                  disabled={isLoadingMore}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-white dark:bg-[#0d1526] border border-slate-300 dark:border-slate-700 hover:border-sky-500 text-slate-800 dark:text-slate-100 text-xs sm:text-sm font-semibold shadow-sm transition-colors disabled:opacity-60"
                >
                  {isLoadingMore ? (
                    <>
                      <MascotLoader mode="flying" size="xs" />
                      <span>Loading next 15...</span>
                    </>
                  ) : (
                    <span>
                      {lang === 'en'
                        ? `Load 15 More (${Math.max(0, totalItems - visibleItems.length)} left)`
                        : `अगले 15 और देखें (${Math.max(0, totalItems - visibleItems.length)} बाकी)`}
                    </span>
                  )}
                </button>
              )}
            </div>
          )}

          {/* MONITORED BOARD PORTALS (Admit Cards, Answer Keys & Results not released yet — auto-added to Live list when published) */}
          {(activeCategory === 'admit-card' ||
            activeCategory === 'samvida-admit-card' ||
            activeCategory === 'answer-key' ||
            activeCategory === 'result') &&
            admitWatchlist.length > 0 && (
              <section className="mt-10 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-[#0b1322] p-5 sm:p-6">
                <div className="mb-4">
                  <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                    {lang === 'en'
                      ? activeCategory === 'answer-key'
                        ? `Official Answer Key Portals — Auto-Sync Watchlist (${admitWatchlist.length})`
                        : activeCategory === 'result'
                        ? `Official Result Portals — Auto-Sync Watchlist (${admitWatchlist.length})`
                        : `Official Board Portals — Auto-Sync Watchlist (${admitWatchlist.length})`
                      : activeCategory === 'answer-key'
                      ? `आधिकारिक आंसर की पोर्टल — रिलीज होते ही ऑटो-सिंक (${admitWatchlist.length})`
                      : activeCategory === 'result'
                      ? `आधिकारिक परिणाम पोर्टल — रिलीज होते ही ऑटो-सिंक (${admitWatchlist.length})`
                      : `आधिकारिक बोर्ड पोर्टल — रिलीज होते ही ऑटो-सिंक (${admitWatchlist.length})`}
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1">
                    {lang === 'en'
                      ? activeCategory === 'answer-key'
                        ? 'These boards have no dated answer key live right now. As soon as a new official answer key or response sheet is released, it appears in the Live list above automatically.'
                        : activeCategory === 'result'
                        ? 'These boards have no dated result live right now. As soon as a new official result or merit list is declared, it appears in the Live list above automatically.'
                        : 'These boards have no newly released admit card yet. As soon as an official admit card is published, it moves into the Live list above automatically.'
                      : activeCategory === 'answer-key'
                      ? 'इन बोर्ड्स की अभी कोई नई तारीख वाली आंसर की जारी नहीं हुई है। जैसे ही नई आंसर की या रिस्पॉन्स शीट आएगी, वह ऊपर Live सूची में अपने आप जुड़ जाएगी।'
                      : activeCategory === 'result'
                      ? 'इन बोर्ड्स का अभी कोई नया तारीख वाला परिणाम जारी नहीं हुआ है। जैसे ही नया परिणाम या मेरिट लिस्ट जारी होगी, वह ऊपर Live सूची में अपने आप जुड़ जाएगी।'
                      : 'इन बोर्ड्स का अभी नया एडमिट कार्ड जारी नहीं हुआ है। जैसे ही आधिकारिक एडमिट कार्ड जारी होगा, वह ऊपर Live सूची में अपने आप जुड़ जाएगा।'}
                  </p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {admitWatchlist.map((portal) => (
                    <div
                      key={portal.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1526] px-4 py-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src="/favicon-32.png"
                          alt=""
                          aria-hidden="true"
                          width={28}
                          height={28}
                          loading="lazy"
                          className="w-7 h-7 rounded-lg shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
                            {lang === 'en' ? portal.organization.en : portal.organization.hi}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                            {portal.state} · {lang === 'en' ? 'Monitoring for new release' : 'नए रिलीज की निगरानी'}
                          </p>
                        </div>
                      </div>
                      <a
                        href={portal.applyUrl || portal.officialUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() =>
                          triggerBestWish(
                            {
                              title: portal.title,
                              organization: portal.organization,
                              category: (portal.category as CategoryType) || activeCategory
                            },
                            portal.applyUrl || portal.officialUrl,
                            'Open Official Portal',
                            'आधिकारिक पोर्टल खोलें'
                          )
                        }
                        className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#080f1d] text-slate-700 dark:text-slate-200 hover:border-sky-500 hover:text-sky-600 dark:hover:text-sky-400 text-xs font-semibold transition-colors whitespace-nowrap"
                      >
                        <span>{lang === 'en' ? 'Open Portal' : 'पोर्टल खोलें'}</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  ))}
                </div>
              </section>
            )}
        </main>
      )}

      {/* ALL 37 STATES & UTs DIRECTORY MODAL */}
      {allStatesModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#0d1526] border border-slate-200 dark:border-slate-800 rounded-2xl max-w-4xl w-full max-h-[85vh] flex flex-col">
            <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  {lang === 'en' ? 'All 28 States & 8 Union Territories' : 'सभी 28 राज्य व 8 केंद्र शासित प्रदेश'}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {lang === 'en' ? 'Select any state to view its verified active Yojanas.' : 'किसी भी राज्य की सरकारी योजनाएं देखने के लिए चुनें।'}
                </p>
              </div>
              <button
                onClick={() => setAllStatesModalOpen(false)}
                className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 border-b border-slate-200 dark:border-slate-800">
              <input
                type="text"
                value={stateSearch}
                onChange={(e) => setStateSearch(e.target.value)}
                placeholder={lang === 'en' ? 'Search state or UT name...' : 'राज्य का नाम खोजें...'}
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-[#080e1a] border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-sky-500"
              />
            </div>

            <div className="p-5 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {INDIA_STATES_AND_UTS.filter((st) => {
                if (!stateSearch.trim()) return true;
                const q = stateSearch.toLowerCase();
                return st.name.toLowerCase().includes(q) || st.nameHi.includes(stateSearch);
              }).map((st) => (
                <button
                  key={st.slug}
                  onClick={() => handleSelectState(st.slug)}
                  className={`p-3.5 rounded-xl border text-left transition-colors flex items-center justify-between ${
                    selectedStateSlug === st.slug
                      ? 'border-sky-500 bg-sky-500/10'
                      : 'border-slate-200 dark:border-slate-800 hover:border-sky-500/60 bg-slate-50 dark:bg-[#080e1a]'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {lang === 'en' ? st.name : st.nameHi}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {lang === 'en' ? 'Verified State Schemes' : 'राज्य की सक्रिय योजनाएं'}
                    </div>
                  </div>
                  <span className="font-mono-num text-xs font-semibold text-sky-600 dark:text-sky-400 ml-2 shrink-0">
                    {stateSchemeCounts[st.slug] || 0}+
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* PROMINENT TELEGRAM JOIN BANNER */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12">
        <div className="rounded-2xl bg-gradient-to-r from-sky-600 via-sky-700 to-indigo-600 p-6 sm:p-8 text-white flex flex-col sm:flex-row items-center justify-between gap-6 shadow-xl relative overflow-hidden">
          <div className="space-y-2 text-center sm:text-left z-10">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 text-xs font-bold uppercase tracking-wide">
              <span>📢 {lang === 'en' ? 'Instant Alerts' : 'तत्काल अपडेट'}</span>
            </span>
            <h3 className="text-xl sm:text-2xl font-extrabold tracking-tight">
              {lang === 'en' ? 'Join Our Official Telegram Channel for Instant Sarkari Job Alerts!' : 'तुरंत Sarkari Job अपडेट पाने के लिए हमारा Telegram Channel Join करें!'}
            </h3>
            <p className="text-xs sm:text-sm text-sky-100 max-w-xl">
              {lang === 'en'
                ? 'Never miss a single Sarkari Naukri, Samvida Vacancy, Admit Card, or Result update. Get direct notifications on Telegram.'
                : 'कोई भी सरकारी नौकरी, संविदा भर्ती, एडमिट कार्ड या रिजल्ट मिस न करें। सीधे टेलीग्राम पर नोटिफिकेशन पाएं।'}
            </p>
          </div>
          <a
            href="https://t.me/fillupo_india_bot"
            target="_blank"
            rel="noopener noreferrer"
            className="z-10 px-6 py-3 rounded-xl bg-white text-sky-700 hover:bg-sky-50 font-extrabold text-sm shadow-lg transition-transform hover:scale-105 whitespace-nowrap inline-flex items-center gap-2"
          >
            <span>{lang === 'en' ? 'Join Telegram Channel Now' : 'अभी टेलीग्राम चैनल ज्वाइन करें'}</span>
            <ArrowRight className="w-4 h-4" />
          </a>
          <div className="absolute -right-10 -bottom-10 w-48 h-48 bg-white/10 rounded-full blur-2xl pointer-events-none" />
        </div>
      </div>

      {/* QUIET FOOTER */}
      <footer className="border-t border-slate-200 dark:border-slate-800 mt-12 py-10 text-xs text-slate-500 dark:text-slate-400">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-5 gap-y-2">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                onClick={() => handleSelectCategory(cat.id)}
                className="hover:text-sky-500 transition-colors font-medium whitespace-nowrap"
              >
                {lang === 'en' ? cat.labelEn : cat.labelHi}
              </button>
            ))}
          </div>
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-slate-200/70 dark:border-slate-800/70">
            <div>
              <FillupoLogo showTagline size="sm" />
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <span>© {new Date().getFullYear()} fillupo.in</span>
            </div>
          </div>
        </div>
      </footer>
      {/* BEST WISHES & SMILING 3D MASCOT CELEBRATION MODAL */}
      <BestWishesModal
        data={wishModalData}
        lang={lang}
        onClose={() => setWishModalData(null)}
      />

      {/* FREE BROWSER-SIDE PHOTO & SIGNATURE RESIZE TOOL */}
      <PhotoResizerModal
        open={photoResizerOpen}
        lang={lang}
        onClose={() => setPhotoResizerOpen(false)}
      />
    </div>
  );
}
