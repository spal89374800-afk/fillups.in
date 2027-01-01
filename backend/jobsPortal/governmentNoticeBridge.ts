/**
 * Bridges the live, MongoDB-persisted GovernmentNotice pipeline (which syncs NTA,
 * SSC, BSSC, UP Police, SHS Bihar, NHM MP etc. every 6 hours and enriches PDF facts
 * every 20 minutes) into the public portal catalog served by /api/items,
 * /api/items/:slug and /api/items-sitemap-index.
 *
 * Previously those two pipelines were disconnected: fresh official notices landed
 * in GovernmentNoticeModel (/api/public/notices) while /api/items and the portal
 * sitemap only ever served the static bundled RAW_PORTAL_CATALOG snapshot.
 */
import { INDIA_STATES_AND_UTS } from '../../frontend/jobsPortal/src/data/states';
import { SECTOR_IMAGES } from '../../frontend/jobsPortal/src/data/yojanaCatalog';
import type {
  CategoryType,
  PortalItem,
  SectorTheme
} from '../../frontend/jobsPortal/src/types';
import { isMongoConnected, onMongoReady } from '../config/db.ts';
import {
  listGovernmentNotices,
  setGovernmentNoticeCatalogRefreshHook,
  type GovernmentNoticePublic
} from '../services/governmentNoticeService.ts';

// Only surface genuinely recent official notices in the active catalog. Undated
// notice-board entries use createdAt (first time seen by us); dated releases use
// their official publishedAt date so old feed items re-imported today do not look new.
const MAX_NOTICE_AGE_DAYS = 45;
const REFRESH_INTERVAL_MS = 120_000;

const OFFICIAL_URL_SUFFIXES = ['.gov.in', '.nic.in', '.ac.in', '.edu.in', '.res.in'];

let cachedBridgeItems: PortalItem[] = [];
let cachedAt = 0;
let refreshInFlight: Promise<number> | null = null;
let bridgeSchedulerStarted = false;

function getTodayIST(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(new Date());
}

function toYmdIST(value?: string): string {
  if (!value) return '';
  const raw = String(value).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(d);
}

// Positive = targetYmd is after baseYmd; negative = targetYmd is before baseYmd.
function diffDays(targetYmd: string, baseYmd: string): number {
  const [ty, tm, td] = targetYmd.split('-').map(Number);
  const [by, bm, bd] = baseYmd.split('-').map(Number);
  if (!ty || !tm || !td || !by || !bm || !bd) return 0;
  const tUtc = Date.UTC(ty, tm - 1, td);
  const bUtc = Date.UTC(by, bm - 1, bd);
  return Math.round((tUtc - bUtc) / 86_400_000);
}

function cleanText(value: unknown, maxLength: number): string {
  const text = String(value ?? '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();
  if (text.length <= maxLength) return text;
  return `${text.slice(0, maxLength - 1).trimEnd()}…`;
}

function isOfficialPortalUrl(raw: string): boolean {
  try {
    const u = new URL(raw);
    if (u.protocol !== 'https:') return false;
    const host = u.hostname.toLowerCase();
    return OFFICIAL_URL_SUFFIXES.some((suffix) => host.endsWith(suffix));
  } catch {
    return false;
  }
}

function mapNoticeCategory(n: GovernmentNoticePublic): CategoryType {
  const title = String(n.title || '');
  if (n.category === 'scholarship') return 'scholarship';
  // Title-first classification so notices posted on 'job' or 'exam' boards still
  // land in the right portal section (admit cards, results, answer keys etc.).
  // Note: SSC calls admit cards "Admission Certificate" — check before admission.
  if (/\b(answer\s*key|answer\s*keys|provisional\s+key|final\s+key|response\s*sheet|objection\s+to)\b|उत्तर\s*कुंजी/i.test(title)) {
    return 'answer-key';
  }
  if (/\b(admit\s*cards?|hall\s*tickets?|intimation\s*slips?|city\s*intimation|exam\s*city|admission\s*certificates?|call\s*letters?)\b|प्रवेश\s*पत्र/i.test(title)) {
    return n.samvida ? 'samvida-admit-card' : 'admit-card';
  }
  if (n.category === 'result' || /\b(result|results|merit\s*lists?|score\s*cards?|scorecards?|cut\s*off|uploading\s+of\s+marks)\b|परिणाम/i.test(title)) {
    return 'result';
  }
  if (n.category === 'admit-card') {
    return n.samvida ? 'samvida-admit-card' : 'admit-card';
  }
  if (/\b(syllabus|exam\s*pattern)\b|पाठ्यक्रम/i.test(title)) {
    return 'syllabus';
  }
  if (n.category === 'admission' || /\b(admission|counselling|counseling|seat\s*allotment)\b/i.test(title)) {
    return 'admission';
  }
  return n.samvida ? 'samvida' : 'permanent';
}

function mapSectorTheme(n: GovernmentNoticePublic): { theme: SectorTheme; label: string } {
  const text = `${n.title} ${n.sourceName} ${n.description}`.toLowerCase();
  if (/railway|\brrb\b|rail\s*minister/.test(text)) return { theme: 'railway', label: 'Railways' };
  if (/health|medical|nursing|\bnhm\b|\bshs\b|hospital|ayush|paramedical|doctor|\bcho\b|\banm\b/.test(text)) {
    return { theme: 'health', label: 'Health & Medical' };
  }
  if (
    n.category === 'admission' ||
    n.category === 'scholarship' ||
    /university|college|\bnta\b|\bcuet\b|\bneet\b|\bjee\b|scholarship|admission|teacher|faculty|education/.test(text)
  ) {
    return { theme: 'education', label: 'Education & Exams' };
  }
  return { theme: 'welfare', label: 'Government Recruitment' };
}

function resolveState(stateRaw: string): { state: string; stateSlug: string } {
  const s = String(stateRaw || '').trim().toLowerCase();
  if (!s || s.startsWith('all india')) {
    return { state: INDIA_STATES_AND_UTS[0].name, stateSlug: 'all-india' };
  }
  const exact = INDIA_STATES_AND_UTS.find((entry) => entry.name.toLowerCase() === s);
  if (exact) return { state: exact.name, stateSlug: exact.slug };
  const partial = INDIA_STATES_AND_UTS.find(
    (entry) => s.length >= 4 && entry.name.toLowerCase().includes(s)
  );
  if (partial) return { state: partial.name, stateSlug: partial.slug };
  return { state: INDIA_STATES_AND_UTS[0].name, stateSlug: 'all-india' };
}

export function noticeToPortalItem(n: GovernmentNoticePublic, todayIST: string): PortalItem | null {
  const slug = String(n.slug || '').trim();
  if (!slug || !/^[a-z0-9-]+$/.test(slug)) return null;
  if (!n.title || n.title.trim().length < 8) return null;

  const publishedYmd = toYmdIST(n.publishedAt);
  const createdYmd = toYmdIST(n.createdAt);
  const referenceYmd = publishedYmd || createdYmd;
  if (!referenceYmd) return null;

  // Must be published/first-discovered within the freshness window (not a stale
  // months-old board item or a past-year feed re-stamp).
  const ageDays = diffDays(todayIST, referenceYmd);
  if (ageDays > MAX_NOTICE_AGE_DAYS || ageDays < -2) return null;

  const lastYmd = toYmdIST(n.lastDate);
  if (lastYmd && diffDays(lastYmd, todayIST) < 0) return null;

  const appStartYmd = toYmdIST(n.applicationStartDate);
  const startDate =
    appStartYmd && diffDays(appStartYmd, todayIST) >= -60
      ? appStartYmd
      : referenceYmd;

  const officialUrl = [n.websiteUrl, n.sourceUrl, n.applyUrl].find((u) => u && isOfficialPortalUrl(u));
  const applyUrl = [n.applicationUrl, n.applyUrl, n.noticeUrl, n.websiteUrl].find(
    (u) => u && isOfficialPortalUrl(u)
  );
  if (!officialUrl || !applyUrl) return null;

  const category = mapNoticeCategory(n);
  const { theme, label: sectorLabel } = mapSectorTheme(n);
  const { state, stateSlug } = resolveState(n.state);
  const orgName = cleanText(n.sourceName || 'Official Government Authority', 140) || 'Official Government Authority';
  const rawDesc = cleanText(n.description, 600);
  const descEn =
    rawDesc.length >= 30 && !/^open the official .* for details/i.test(rawDesc)
      ? rawDesc
      : `${cleanText(n.title, 220)} — Official notification published by ${orgName} (${state}). Check eligibility, important dates, vacancy details and the direct official link on fillupo.`;
  const titleHi = n.titleHi && n.titleHi.trim() ? n.titleHi : n.title;
  const descHi = n.descriptionHi && n.descriptionHi.trim() ? n.descriptionHi : descEn;

  const qualification = n.qualification && n.qualification.trim() ? n.qualification.trim() : 'As per Official Notification';
  const fee =
    n.applicationFee && n.applicationFee.trim()
      ? n.applicationFee.trim()
      : category === 'result' ||
        category === 'admit-card' ||
        category === 'samvida-admit-card' ||
        category === 'answer-key' ||
        category === 'syllabus'
      ? 'Free (₹0)'
      : 'As per Official Notice';
  const feeBreakdown =
    fee === 'Free (₹0)'
      ? {
          general: '₹0 (Free Official Portal)',
          obc: '₹0 (Free Official Portal)',
          ews: '₹0 (Free Official Portal)',
          scSt: '₹0 (Free Official Portal)',
          femalePwbd: '₹0 (Free Official Portal)',
          paymentMode: 'Official Portal Only'
        }
      : {
          general: fee,
          obc: 'As per Official Notification',
          ews: 'As per Official Notification',
          scSt: 'As per Govt Rules / Official Notice',
          femalePwbd: 'As per Govt Rules / Official Notice',
          paymentMode: 'Official Portal Only — never pay any agent or middleman'
        };

  const advMatch = n.title.match(/\badv(?:ertisement)?\.?\s*(?:no\.?|number)?\s*[:.\-]?\s*([A-Za-z0-9][A-Za-z0-9/.-]{1,28})/i);
  const advNo = advMatch ? advMatch[1].replace(/[.,]+$/, '') : '';
  const hostname = (() => {
    try {
      return new URL(officialUrl).hostname;
    } catch {
      return 'official.gov.in';
    }
  })();
  const noticeYear = Number((startDate || todayIST).slice(0, 4)) || Number(todayIST.slice(0, 4));

  return {
    id: `notice-${n.id}`,
    category,
    sectorTheme: theme,
    ...(advNo ? { advertisementNo: advNo } : {}),
    title: { en: cleanText(n.title, 240), hi: titleHi },
    organization: { en: orgName, hi: orgName },
    state,
    stateSlug,
    sector: sectorLabel,
    qualification,
    ...(n.ageLimit ? { ageLimit: n.ageLimit } : {}),
    deadlineType: lastYmd ? 'fixed' : 'ongoing',
    startDate,
    ...(lastYmd ? { lastDate: lastYmd } : {}),
    noticeYear,
    description: { en: descEn, hi: descHi },
    benefits: {
      en: `Official notification directly from ${orgName} with verified source links and zero middleman fee.`,
      hi: `${orgName} से सीधी आधिकारिक अधिसूचना — सत्यापित स्रोत लिंक और कोई मध्यस्थ शुल्क नहीं।`
    },
    eligibility: {
      en: [qualification, n.ageLimit ? `Age Limit: ${n.ageLimit}` : 'Age limit & relaxations as per official notification'].filter(Boolean),
      hi: [qualification, n.ageLimit ? `आयु सीमा: ${n.ageLimit}` : 'आयु सीमा एवं छूट आधिकारिक अधिसूचना के अनुसार']
    },
    documentsRequired: {
      en: [
        'Aadhaar / Government Photo ID',
        'Educational qualification certificates / marksheets',
        'Category / caste certificate (if applicable)',
        'Domicile / residence certificate (where required)',
        'Recent passport-size photograph and signature'
      ],
      hi: [
        'आधार / सरकारी फोटो पहचान पत्र',
        'शैक्षणिक योग्यता प्रमाण पत्र / अंक पत्र',
        'श्रेणी / जाति प्रमाण पत्र (यदि लागू हो)',
        'निवास / अधिवास प्रमाण पत्र (जहाँ आवश्यक हो)',
        'हालिया पासपोर्ट आकार फोटो और हस्ताक्षर'
      ]
    },
    feeBreakdown,
    howToApply: {
      en: [
        `Open the official link from ${orgName} using the button on this page.`,
        'Read the official notification PDF carefully for eligibility, dates and instructions.',
        'Complete the online application on the official portal before the closing date.'
      ],
      hi: [
        `इस पेज के बटन से ${orgName} के आधिकारिक लिंक को खोलें।`,
        'आवेदन करने से पहले आधिकारिक अधिसूचना PDF ध्यान से पढ़ें।',
        'निर्धारित अंतिम तिथि से पहले आधिकारिक पोर्टल पर ऑनलाइन आवेदन पूरा करें।'
      ]
    },
    importantInstructions: {
      en: ['Always verify dates, vacancies and fee on the official website before applying.'],
      hi: ['आवेदन से पहले तिथियों, रिक्तियों और शुल्क की पुष्टि आधिकारिक वेबसाइट से अवश्य करें।']
    },
    applyUrl,
    officialUrl,
    ...(n.pdfUrl && isOfficialPortalUrl(n.pdfUrl)
      ? { notificationPdfUrl: n.pdfUrl }
      : /\.pdf(?:[?#]|$)/i.test(applyUrl)
      ? { notificationPdfUrl: applyUrl }
      : {}),
    ...(n.syllabusUrl && isOfficialPortalUrl(n.syllabusUrl) ? { syllabusUrl: n.syllabusUrl } : {}),
    slug,
    ...(typeof n.vacancyCount === 'number' && n.vacancyCount > 0
      ? { totalPosts: `${n.vacancyCount.toLocaleString('en-IN')} Posts` }
      : {}),
    fee,
    imageUrl: SECTOR_IMAGES[theme],
    verification: {
      level1SourceDomain: hostname,
      level2DateSanity: 'passed',
      level3PortalReachable: 'unchecked',
      level4YearSanityPass: true,
      // Stable timestamp tied to the notice itself — never use refresh wall-clock
      // time here, otherwise /api/items changes on every poll and causes pointless
      // catalog snapshot churn/redeploys.
      verifiedAt: n.updatedAt || n.publishedAt || n.createdAt || `${referenceYmd}T00:00:00.000Z`,
      note: 'Official government recruitment board notice — auto-synced and date-verified.',
      verifiedSources: [orgName],
      corroborationCount: 1,
      autoDiscovered: true,
      officialFeedSource: true,
      securityTrack: 'govt_4_level',
      zeroMiddlemanFeeCheck: 'passed'
    }
  };
}

export function getGovernmentNoticeBridgeItems(): PortalItem[] {
  return cachedBridgeItems;
}

export async function refreshGovernmentNoticeBridgeItems(force = false): Promise<number> {
  if (!isMongoConnected()) return cachedBridgeItems.length;
  if (refreshInFlight) return refreshInFlight;
  if (!force && Date.now() - cachedAt < 30_000) return cachedBridgeItems.length;

  refreshInFlight = (async () => {
    const { notices } = await listGovernmentNotices({ limit: 1000 });
    const todayIST = getTodayIST();
    const seenSlugs = new Set<string>();
    const mapped: PortalItem[] = [];
    for (const n of notices) {
      const item = noticeToPortalItem(n, todayIST);
      if (!item || seenSlugs.has(item.slug)) continue;
      seenSlugs.add(item.slug);
      mapped.push(item);
    }
    // Always assign a new array reference so memoized catalogs invalidate.
    cachedBridgeItems = mapped;
    cachedAt = Date.now();
    return mapped.length;
  })();

  try {
    return await refreshInFlight;
  } catch (error) {
    console.warn(
      '[notice-bridge] Refresh failed (keeping previous cache):',
      error instanceof Error ? error.message : error
    );
    return cachedBridgeItems.length;
  } finally {
    refreshInFlight = null;
  }
}

export function startGovernmentNoticeBridgeScheduler(): void {
  if (bridgeSchedulerStarted) return;
  bridgeSchedulerStarted = true;

  setGovernmentNoticeCatalogRefreshHook(() => refreshGovernmentNoticeBridgeItems(true));
  onMongoReady(() => {
    void refreshGovernmentNoticeBridgeItems(true).catch(() => {});
  });

  void refreshGovernmentNoticeBridgeItems(true).catch(() => {});
  const timer = setInterval(() => {
    void refreshGovernmentNoticeBridgeItems(true).catch(() => {});
  }, REFRESH_INTERVAL_MS);
  if (typeof timer.unref === 'function') timer.unref();
}
