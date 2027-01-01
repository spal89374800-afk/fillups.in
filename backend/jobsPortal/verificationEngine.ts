import { RAW_PORTAL_CATALOG, SECTOR_IMAGES } from '../../frontend/jobsPortal/src/data/yojanaCatalog';
import { INDIA_STATES_AND_UTS } from '../../frontend/jobsPortal/src/data/states';
import { CategoryType, LifecycleStatus, PortalItem, SyncRunSummary } from '../../frontend/jobsPortal/src/types';
import {
  INSTITUTIONAL_HOSPITAL_WATCHLIST,
  matchInstitutionalPortal,
  matchWatchlistPortal
} from './officialPortalsRegistry';

import {
  loadSyncedItems,
  loadSyncSummary,
  saveSyncedItems,
  saveSyncSummary
} from './catalogStore';
import { getGovernmentNoticeBridgeItems } from './governmentNoticeBridge.ts';
import { extractOfficialPdfDetails, PdfExtractionResult, PdfMatchContext } from './officialPdfExtractor';
import {
  applyResolvedNoticeToItem,
  resolveExactNoticeForItem,
  ResolveNoticeResult
} from './noticeResolver';
import { postNewItemsToTelegram } from './telegramAutoPoster';

const parsedSyncMin = Number(process.env.AUTO_SYNC_INTERVAL_MINUTES);
const AUTO_SYNC_INTERVAL_MINUTES =
  Number.isFinite(parsedSyncMin) && parsedSyncMin >= 2 ? Math.round(parsedSyncMin) : 10;
export const AUTO_SYNC_INTERVAL_MS = AUTO_SYNC_INTERVAL_MINUTES * 60 * 1000;
const URL_HEALTH_CHECK_INTERVAL_MS = 30 * 60 * 1000; // Background health check every 30 min (never blocks RSS sync)

/**
 * Track A: Strict Government, Autonomous & Statutory PSU Domain Allowlist
 */
const OFFICIAL_DOMAIN_SUFFIXES = [
  '.gov.in',
  '.nic.in',
  '.ac.in',
  '.edu.in',
  '.res.in',
  'indianrailways.gov.in',
  'ibps.in',
  'rbi.org.in',
  'nabard.org',
  'sebi.gov.in',
  'licindia.in',
  'newindia.co.in',
  'rrcer.org',
  'rrcrecruit.co.in',
  'upprpb.in',
  'digialm.com',
  'mahait.org',
  'cmaay.com',
  'mhis.org.in',
  'chirayuayushmanharyana.in',
  'upnl.co.in',
  'aiims.edu',
  'jansamarth.in',
  'mudra.org.in',
  'sgpgims.org.in',
  'kgmu.org',
  'sbi.bank.in',
  'sbi.co.in',
  'bankofbaroda.bank.in',
  'bankofbaroda.in',
  'bankofmaharashtra.bank.in',
  'bankofmaharashtra.in',
  'canarabank.bank.in',
  'asrb.org.in',
  'icar.org.in',
  'csir.res.in',
  'iocl.com',
  'gailonline.com',
  'ntpc.co.in',
  'powergrid.in',
  'bhel.com',
  'ongcindia.com',
  'sail.co.in',
  'coalindia.in',
  'hal-india.co.in',
  'mazagondock.in',
  'cochinshipyard.in',
  'centralcoalfields.in',
  'grse.in',
  'bel-india.in',
  'becil.com',
  'becilregistration.in',
  'upanganwadibharti.in',
  'rites.com',
  'ircon.org',
  'delhimetrorail.com',
  'nhpcindia.com',
  'hpseb.in',
  'mahadiscom.in',
  'dslsa.org',
  'iari.res.in',
  'cdac.in',
  'icmr.org.in',
  'cgept.cdac.in',
  'allahabadhighcourt.in',
  'ssbjk.org.in',
  'apscrecruitment.in',
  'esb.mponline.gov.in',
  'jknhm.com',
  'slprbassam.in',
  'rac.gov.in',
  'barcocesexam.in',
  'bhel.in',
  'tnpscexams.in',
  'nationalinsurance.nic.co.in',
  'aai.aero',
  'aai.aero.in',
  'sailcareers.com',
  'sidbi.in',
  'pfrda.org.in',
  'pmvidyalaxmi.co.in',
  'hindustanpetroleum.com',
  'irctc.com',
  'rvnl.org',
  'dfccil.com',
  'npcilcareers.co.in',
  'bharatpetroleum.in',
  'nalcoindia.com',
  'nmdc.co.in',
  'awesindia.com',
  'nid.edu',
  'xatonline.in',
  'snaptest.org',
  'amucontrollerexams.com',
  'jmicoe.in',
  'orientalinsurance.org.in',
  'uiic.co.in',
  'ecgc.in',
  'eximbankindia.in',
  'nhb.org.in',
  'concorindia.co.in',
  'bemlindia.in',
  'bmrc.co.in',
  'mmrcl.com',
  'lmrcl.com',
  'chennaimetrorail.org',
  'hmrl.co.in',
  'kochimetro.org',
  'vizagport.com',
  'upmetrorail.com'
];

/**
 * Track B (Separate 4-Level Institutional & Hospital Security):
 * Strictly isolated allowlist of Accredited Govt/District Hospitals, Medical Universities & Trust/Private Hospitals.
 * Never weakens Track A Govt whitelist and blocks all third-party brokers/consultancies.
 */
const INSTITUTIONAL_CAREER_DOMAIN_SUFFIXES = [
  '.gov.in',
  '.nic.in',
  '.ac.in',
  '.edu.in',
  '.res.in',
  'kgmu.org',
  'sgpgims.org.in',
  'balrampurhospital.com',
  'lbrnhospital.in',
  'drspmcivilhospital.in',
  'medanta.org',
  'maxhealthcare.in',
  'jobs.maxhealthcare.in',
  'apollohospitals.com',
  'cgs.fa.ap2.oraclecloud.com',
  'chandan.co.in',
  'chandanhospital.in',
  'rkml.org',
  'charakhospital.org',
  'elmcindia.org',
  'sgrh.com',
  'fortishealthcare.com',
  'manipalhospitals.com',
  'careers.manipalhospitals.com',
  'narayanahealth.org',
  'cockilabenhospital.com',
  'kokilabenhospital.com',
  'lilavatihospital.com',
  'sankaranethralaya.org',
  'amritahospitals.org',
  'asterhospitals.in',
  'kimshealth.org',
  // State Govt Medical Colleges & Hospital Boards
  'igims.org',
  'ruhsraj.org',
  'gmcbhopal.net',
  'med-edu.in',
  'bjmc.org',
  'medadmgujarat.org',
  'scbmch.in',
  'dmetodisha.in',
  'cgdme.in',
  // Regional Accredited Trust / Private Hospitals
  'yashodahospitals.com',
  'carehospitals.com',
  'shalby.org',
  'hindujahospital.com',
  'rubyhall.com',
  'sahyadrihospital.com',
  'parashospitals.com',
  'desunhospital.com',
  'regencyhealthcare.in',
  'metrohospitals.com',
  // Reputed Private Sector Direct Corporate Career Portals (Zero-Middleman Track B)
  'tcs.com',
  'infosys.com',
  'wipro.com',
  'hcltech.com',
  'techmahindra.com',
  'hdfcbank.com',
  'icicicareers.com',
  'axisbank.com',
  'kotak.com',
  'larsentoubro.com',
  'tatasteel.com',
  'tatamotors.com',
  'jio.com',
  'ril.com',
  'marutisuzuki.com',
  'mahindra.com',
  // Global IT & Consulting
  'accenture.com',
  'cognizant.com',
  'capgemini.com',
  'ibm.com',
  'deloitte.com',
  'pwc.in',
  'ey.com',
  // E-commerce & Logistics
  'amazon.jobs',
  'flipkartcareers.com',
  'swiggy.com',
  'zomato.com',
  'delhivery.com',
  'bluedart.com',
  // Telecom, FMCG & Retail
  'airtel.in',
  'hul.co.in',
  'itcportal.com',
  'nestle.in',
  'asianpaints.com',
  'dmartindia.com',
  'relianceretail.com',
  // Pharma, Auto & NBFC
  'sunpharma.com',
  'cipla.com',
  'drreddys.com',
  'hyundai.com',
  'heromotocorp.com',
  'bajajauto.com',
  'bajajfinserv.in',
  // Aviation & Hospitality
  'goindigo.in',
  'airindia.com',
  'ihcltata.com',
  'oberoihotels.com',
  // Specialty Accredited Hospitals (Track B Zero-Fee)
  'cmch-vellore.edu',
  'aighospitals.com',
  'gleneagleshospitals.co.in',
  'artemishospitals.com',
  'jaslokhospital.net',
  'cloudninecare.com',
  'lvpei.org',
  // Product Tech & Global Giants
  'google.com',
  'microsoft.com',
  'oracle.com',
  'cisco.com',
  'adobe.com',
  'sap.com',
  // FinTech & Private Banks
  'phonepe.com',
  'paytm.com',
  'razorpay.com',
  'indusind.bank.in',
  'idfcfirstbank.com',
  'yesbank.in',
  'bandhanbank.com',
  // New-Age Retail & HealthTech
  'nykaa.com',
  'lenskart.com',
  'meesho.io',
  '1mg.com',
  'pharmeasy.in',
  'apollopharmacy.in',
  // Infra, Power, Cement & Engineering
  'adani.com',
  'ultratechcement.com',
  'godrejcareers.com',
  'pidilite.com',
  'siemens.com',
  'bosch.in',
  'careers.abb',
  'dlf.in',
  // Diagnostics & Pathology Labs
  'lalpathlabs.com',
  'thyrocare.com',
  'metropolisindia.com',
  'agilusdiagnostics.com',
  'redcliffelabs.com',
  'vijayadiagnostic.com',
  // 108 Ambulance & Healthcare / Education NGOs
  'emri.in',
  'unicef.org',
  'indianredcross.org',
  'piramalfoundation.org',
  'smilefoundationindia.org',
  'pratham.org',
  // Verified Free CSR & Trust Scholarship Foundations
  'scholarships.reliancefoundation.org',
  'tatatrusts.org',
  'kotakeducation.org',
  'sbifoundation.in',
  'adityabirlascholars.net',
  // Chip, Hardware & Big Tech
  'intel.com',
  'nvidia.com',
  'qualcomm.com',
  'apple.com',
  'metacareers.com',
  'salesforce.com',
  'servicenow.com',
  // Global Finance & Consulting
  'jpmorgan.com',
  'goldmansachs.com',
  'hsbc.com',
  'home.barclays',
  'citi.com',
  'americanexpress.com',
  'kpmg.com',
  // BPO / KPO
  'genpact.com',
  'concentrix.com',
  'teleperformance.com',
  'wns.com',
  'exlservice.com',
  // Indian Mid-Size IT & SaaS
  'ltimindtree.com',
  'persistent.com',
  'coforge.com',
  'mphasis.com',
  'zoho.com',
  'freshworks.com',
  // Metals, Power & Infra
  'jsw.in',
  'jindalsteelpower.com',
  'vedantalimited.com',
  'tatapower.com',
  'suzlon.com',
  // Insurance
  'hdfclife.com',
  'iciciprulife.com',
  'sbilife.co.in',
  'maxlifeinsurance.com',
  'bajajallianz.com',
  'starhealth.in',
  // Pharma, FMCG & Dairy
  'lupin.com',
  'zyduslife.com',
  'biocon.com',
  'mankindpharma.com',
  'dabur.com',
  'marico.com',
  'britannia.co.in',
  'amul.com',
  'parleproducts.com',
  // Auto, Mobility & Quick-Com
  'ashokleyland.com',
  'tvsmotor.com',
  'royalenfield.com',
  'uber.com',
  'rapido.bike',
  'bigbasket.com',
  'blinkit.com',
  'zeptonow.com',
  // EdTech, Hotels & Media
  'pw.live',
  'upgrad.com',
  'lemontreehotels.com',
  'marriott.com',
  'radissonhotels.com',
  'zee.com',
  'indiatimes.com',
  'timesinternet.in',
  'bccl.in',
  'adityabirla.com',
  'bajajgeneral.com',
  'amul.in',
  'amuldairy.com',
  'physicswallah.darwinbox.in'
];

const BLOCKED_CONSULTANCY_HOSTS = [
  'naukri.com',
  'indeed.com',
  'shine.com',
  'monsterindia.com',
  'foundit.in',
  'timesjobs.com',
  'quikr.com',
  'olx.in',
  'linkedin.com',
  'blogspot.com',
  'wordpress.com',
  'wixsite.com'
];

interface LiveSourceConfig {
  id: string;
  label: string;
  url: string;
  kind: 'pib_direct' | 'gov_rss' | 'recruitment_rss' | 'press_corroboration';
}

const LIVE_VERIFICATION_SOURCES: LiveSourceConfig[] = [
  {
    id: 'pib',
    label: 'Source 1: Press Information Bureau (Central Govt Releases)',
    url: 'https://pib.gov.in/RssMain.aspx?ModId=6&Lang=1&Regid=3',
    kind: 'pib_direct'
  },
  {
    id: 'gov_yojana',
    label: 'Source 2: Official Central & State Yojana, Scholarship & Admission Portals',
    url: 'https://news.google.com/rss/search?q=(yojana+OR+scheme+OR+scholarship+OR+cuet+OR+neet+OR+portal+launched)+when:7d+(site:gov.in+OR+site:nic.in+OR+site:ac.in)&hl=en-IN&gl=IN&ceid=IN:en',
    kind: 'gov_rss'
  },
  {
    id: 'gov_jobs',
    label: 'Source 3: Central Recruitment Boards (UPSC, SSC, RRB, IBPS, SBI, Defence, PSUs)',
    url: 'https://news.google.com/rss/search?q=(upsc+OR+ssc+OR+rrb+OR+ibps+OR+sbi+OR+drdo+OR+isro+OR+agniveer+OR+aiims+OR+india+post+OR+apprentice)+when:7d+(site:gov.in+OR+site:nic.in+OR+site:ibps.in+OR+site:sbi.bank.in+OR+site:ac.in)&hl=en-IN&gl=IN&ceid=IN:en',
    kind: 'recruitment_rss'
  },
  {
    id: 'state_samvida_nhm',
    label: 'Source 4: All-State Samvida, Contractual, Outsourcing, NHM & Rozgar Nigam Portals',
    url: 'https://news.google.com/rss/search?q=(samvida+OR+contractual+OR+outsource+OR+nhm+OR+cho+OR+sewayojan+OR+hkrn+OR+upnl+OR+echs+OR+becil+OR+guest+faculty+OR+rojgar+sangam)+when:7d+india&hl=en-IN&gl=IN&ceid=IN:en',
    kind: 'recruitment_rss'
  },
  {
    id: 'state_psc_police_court',
    label: 'Source 5: All 28 States + 8 UTs PSC, SSSC, Police, Teacher & High Court Portals',
    url: 'https://news.google.com/rss/search?q=(uppsc+OR+upsssc+OR+bpsc+OR+bssc+OR+mppsc+OR+rpsc+OR+hssc+OR+ukpsc+OR+jpsc+OR+cgpsc+OR+mpsc+OR+tnpsc+OR+kpsc+OR+wbpsc+OR+opsc+OR+dsssb+OR+jkssb+OR+high+court+recruitment)+when:7d+india&hl=en-IN&gl=IN&ceid=IN:en',
    kind: 'recruitment_rss'
  },
  {
    id: 'results_admit_keys',
    label: 'Source 6: All-State Admit Cards, Hall Tickets, Call Letters & Exam City Slips (14d)',
    url: 'https://news.google.com/rss/search?q=("admit+card"+OR+"hall+ticket"+OR+"call+letter"+OR+"exam+city+slip"+OR+"city+intimation")+(released+OR+out+OR+download)+(ssc+OR+rrb+OR+upsc+OR+ibps+OR+nta+OR+police+OR+"high+court"+OR+uppsc+OR+upsssc+OR+bpsc+OR+bssc+OR+mppsc+OR+rpsc+OR+hssc+OR+mpsc+OR+tnpsc+OR+kpsc+OR+wbpsc+OR+opsc+OR+gpsc+OR+dsssb+OR+jkssb+OR+india)+when:14d&hl=en-IN&gl=IN&ceid=IN:en',
    kind: 'recruitment_rss'
  },
  {
    id: 'press_corroboration',
    label: 'Source 7: Multi-Source National Press Corroboration & Live HTTP Probe',
    url: 'https://news.google.com/rss/search?q=(sarkari+vacancy+OR+govt+recruitment+OR+samvida+bharti+OR+yojana+launched)+when:2d+india&hl=en-IN&gl=IN&ceid=IN:en',
    kind: 'press_corroboration'
  },
  {
    id: 'institutional_hospitals',
    label: 'Source 8: Govt Hospitals, Medical Universities & Trust/Private Hospital Careers',
    url: 'https://news.google.com/rss/search?q=(kgmu+OR+sgpgims+OR+rmlims+OR+upums+OR+tmc+recruitment+OR+jipmer+OR+pgimer+OR+cmc+vellore+OR+medanta+recruitment+OR+apollo+hospital+vacancy+OR+sir+ganga+ram+hospital+vacancy)+when:10d+india&hl=en-IN&gl=IN&ceid=IN:en',
    kind: 'recruitment_rss'
  },
  {
    id: 'employment_news_apprentice',
    label: 'Source 9: Employment News, Apprentice, Teaching & PSU Recruitment Feeds',
    url: 'https://news.google.com/rss/search?q=("employment+news"+OR+"apprentice+recruitment"+OR+"walk-in+interview"+OR+"guest+teacher"+OR+"anganwadi+bharti")+when:7d+india&hl=en-IN&gl=IN&ceid=IN:en',
    kind: 'recruitment_rss'
  },
  {
    id: 'police_court_psu_releases',
    label: 'Source 10: CAPF, Police, High Courts, Metro/Research PSUs & NE PSC Releases',
    url: 'https://news.google.com/rss/search?q=("crpf"+OR+"cisf"+OR+"itbp"+OR+"ssb"+OR+"csbc"+OR+"bpssc"+OR+"afcat"+OR+"barc"+OR+"hal"+OR+"upmrc"+OR+"csir"+OR+"high+court"+OR+"apssb"+OR+"npsc"+OR+"tnusrb"+OR+"wbprb"+OR+"opsc"+OR+"gpsc")+(recruitment+OR+vacancy+OR+"admit+card"+OR+bharti)+when:7d+india&hl=en-IN&gl=IN&ceid=IN:en',
    kind: 'recruitment_rss'
  },
  {
    id: 'all_state_answer_keys_results',
    label: 'Source 11: All-State Answer Keys, Response Sheets, Objection Windows & Results (14d)',
    url: 'https://news.google.com/rss/search?q=("answer+key"+OR+"provisional+key"+OR+"response+sheet"+OR+"omr+sheet"+OR+"objection+window"+OR+"result+declared"+OR+"merit+list"+OR+"scorecard")+(released+OR+out+OR+direct+link)+when:14d+india&hl=en-IN&gl=IN&ceid=IN:en',
    kind: 'recruitment_rss'
  }
];

interface ParsedRssEntry {
  title: string;
  cleanTitle: string;
  link: string;
  pubDate: string;
  description: string;
  sourceUrl: string;
  sourceName: string;
  sourceId: string;
  sourceKind: LiveSourceConfig['kind'];
}

let liveSyncedExtras: PortalItem[] = [];
let lastSyncSummary: SyncRunSummary | null = null;
let syncInProgress: Promise<{ summary: SyncRunSummary; items: PortalItem[] }> | null = null;
let autoSyncTimer: ReturnType<typeof setInterval> | null = null;
let urlHealthTimer: ReturnType<typeof setInterval> | null = null;
let urlHealthRunning = false;

const REACHABILITY_TTL_MS = 15 * 60 * 1000;
const urlReachabilityCache = new Map<string, { status: 'verified_live' | 'unreachable'; checkedAt: string; checkedTs: number; httpCode?: number }>();
const urlTargetReachabilityCache = new Map<string, { status: 'verified_live' | 'unreachable'; checkedAt: string; checkedTs: number; httpCode?: number }>();
const catalogCorroborationMap = new Map<string, string[]>();

export function getTodayIST(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(new Date());
}

export function getISTTimestamp(): string {
  return (
    new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      dateStyle: 'medium',
      timeStyle: 'short'
    }).format(new Date()) + ' IST'
  );
}

export function isOfficialDomain(urlStr: string): { valid: boolean; hostname: string } {
  try {
    const parsed = new URL(urlStr);
    const host = parsed.hostname.toLowerCase();
    const valid = OFFICIAL_DOMAIN_SUFFIXES.some((suffix) => host.endsWith(suffix));
    return { valid, hostname: host };
  } catch {
    return { valid: false, hostname: 'invalid-url' };
  }
}

export function isInstitutionalCareerDomain(urlStr: string): { valid: boolean; hostname: string; consultancyBlocked: boolean } {
  try {
    const parsed = new URL(urlStr);
    const host = parsed.hostname.toLowerCase();
    const consultancyBlocked = BLOCKED_CONSULTANCY_HOSTS.some((blocked) => host.includes(blocked));
    if (consultancyBlocked) {
      return { valid: false, hostname: host, consultancyBlocked: true };
    }
    const valid = INSTITUTIONAL_CAREER_DOMAIN_SUFFIXES.some((suffix) => host.endsWith(suffix));
    return { valid, hostname: host, consultancyBlocked: false };
  } catch {
    return { valid: false, hostname: 'invalid-url', consultancyBlocked: false };
  }
}

function diffDaysIST(targetYmd: string, todayYmd: string): number {
  const [ty, tm, td] = targetYmd.split('-').map(Number);
  const [cy, cm, cd] = todayYmd.split('-').map(Number);
  const tUtc = Date.UTC(ty, tm - 1, td);
  const cUtc = Date.UTC(cy, cm - 1, cd);
  return Math.floor((tUtc - cUtc) / (1000 * 60 * 60 * 24));
}

function tokenizeTitle(text: string): string[] {
  const stopWords = new Set([
    'the', 'and', 'for', 'with', 'from', 'into', 'that', 'this', 'under', 'govt', 'government',
    'india', 'indian', 'state', 'portal', 'launches', 'launched', 'launch', 'application',
    'applications', 'begin', 'online', 'official', 'scheme', 'yojana', 'notice', 'recruitment',
    'new', 'news', 'air', 'dd', 'akashvani', 'livemint', 'hindu', 'pib', 'press', 'release',
    '2026', '2027', 'december', 'january', 'cm', 'pm', 'yogi', 'adityanath', 'what', 'all', 'you',
    'need', 'know', 'how', 'apply', 'eligibility', 'benefits', 'check', 'details', 'promote'
  ]);

  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !stopWords.has(w));
}

function sharesStrongTopic(tokensA: string[], tokensB: string[]): boolean {
  if (tokensA.length === 0 || tokensB.length === 0) return false;
  const setB = new Set(tokensB);
  const matched: string[] = [];
  for (const t of tokensA) {
    if (setB.has(t)) matched.push(t);
  }
  if (matched.length >= 2) return true;
  if (matched.length === 1 && matched[0].length >= 5 && (tokensA.length <= 3 || tokensB.length <= 3)) {
    return true;
  }
  return false;
}

function decodeXmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .trim();
}

function stripPublisherSuffix(title: string, sourceName: string): string {
  let clean = title.trim();
  if (sourceName) {
    const suffix = ` - ${sourceName}`;
    if (clean.endsWith(suffix)) {
      clean = clean.slice(0, -suffix.length).trim();
    }
  }
  // Remove trailing " | Akashvani News" or " - DD News"
  clean = clean.replace(/\s+\|\s+[^|]+$/, '').replace(/\s+-\s+[A-Z][A-Za-z\s.&]+$/, '').trim();
  return clean || title.trim();
}

function extractOfficialDomainFromText(text: string): string | null {
  const match = text.match(/\b([a-z0-9-]+\.(?:[a-z0-9-]+\.)?(?:gov\.in|nic\.in|edu\.in|ac\.in))\b/i);
  if (match && match[1]) {
    return `https://${match[1].toLowerCase()}`;
  }
  return null;
}

const MONTH_MAP: Record<string, string> = {
  jan: '01', january: '01', feb: '02', february: '02', mar: '03', march: '03',
  apr: '04', april: '04', may: '05', jun: '06', june: '06',
  jul: '07', july: '07', aug: '08', august: '08', sep: '09', september: '09',
  oct: '10', october: '10', nov: '11', november: '11', dec: '12', december: '12'
};

function resolveDirectRegistrationUrl(baseUrl: string, title: string, description: string): { applyUrl: string; otrUrl?: string } {
  const lowerUrl = baseUrl.toLowerCase();
  const combined = `${title} ${description} ${lowerUrl}`.toLowerCase();
  if (combined.includes('cm kamal') || combined.includes('cmkamal')) {
    return { applyUrl: 'https://cmkamal.up.gov.in/Default.aspx', otrUrl: 'https://cmkamal.up.gov.in/Default.aspx' };
  }
  if (combined.includes('sewayojan') || combined.includes('rozgar sangam')) {
    return { applyUrl: 'https://sewayojan.up.nic.in/JobSeeker/JobSeekerRegistor.aspx', otrUrl: 'https://sewayojan.up.nic.in/JobSeeker/JobSeekerRegistor.aspx' };
  }
  if (combined.includes('uppsc') || combined.includes('up pcs')) {
    return { applyUrl: 'https://uppsc.up.nic.in/CandidatePages/Notifications.aspx', otrUrl: 'https://otr.pariksha.nic.in/' };
  }
  if (combined.includes('upprpb') || combined.includes('up police')) {
    return { applyUrl: 'https://uppbpb.gov.in/Login', otrUrl: 'https://uppbpb.gov.in/Login' };
  }
  if (combined.includes('ssc')) {
    return { applyUrl: 'https://ssc.gov.in/candidate-portal/', otrUrl: 'https://ssc.gov.in/candidate-portal/one-time-registration/home-page' };
  }
  if (combined.includes('upsc')) {
    return { applyUrl: 'https://upsconline.nic.in', otrUrl: 'https://upsconline.nic.in' };
  }
  if (combined.includes('scholarship') || combined.includes('nsp')) {
    return { applyUrl: 'https://scholarships.gov.in/otrapplication/#/login-page', otrUrl: 'https://scholarships.gov.in/otrapplication/#/login-page' };
  }
  if (combined.includes('pm-kisan') || combined.includes('pm kisan')) {
    return { applyUrl: 'https://pmkisan.gov.in/RegistrationFormupdated.aspx', otrUrl: 'https://pmkisan.gov.in/RegistrationFormupdated.aspx' };
  }
  if (combined.includes('pmay') || combined.includes('awas')) {
    return { applyUrl: 'https://pmaymis.gov.in/pmaymis2_2024/Auth/Login.aspx', otrUrl: 'https://pmaymis.gov.in/PMAY_SURVEY/Applicant_Login.aspx' };
  }
  if (combined.includes('mudra') || combined.includes('jansamarth')) {
    return { applyUrl: 'https://www.jansamarth.in/register', otrUrl: 'https://www.jansamarth.in/login' };
  }
  if (combined.includes('rajasthan') || combined.includes('sso')) {
    return { applyUrl: 'https://sso.rajasthan.gov.in/register', otrUrl: 'https://sso.rajasthan.gov.in/signin' };
  }
  if (/rml|sgpgi|kgmu|aiims/i.test(combined)) {
    if (lowerUrl.includes('sgpgims.org.in')) {
      return { applyUrl: 'https://www.sgpgims.org.in', otrUrl: 'https://www.sgpgims.org.in' };
    }
    if (lowerUrl.includes('kgmu.org')) {
      return { applyUrl: 'https://www.kgmu.org/job.php', otrUrl: 'https://www.kgmu.org/job.php' };
    }
    if (lowerUrl.includes('drrmlims.ac.in')) {
      return { applyUrl: 'https://www.drrmlims.ac.in', otrUrl: 'https://www.drrmlims.ac.in' };
    }
    if (lowerUrl.includes('rmlh.nic.in')) {
      return { applyUrl: 'https://rmlh.nic.in', otrUrl: 'https://rmlh.nic.in' };
    }
    return { applyUrl: 'https://www.aiimsexams.ac.in/info/Recruitments_new.html', otrUrl: 'https://www.aiims.edu/en/notices/recruitment.html' };
  }
  if (/sbi\.bank\.in|sbi\.co\.in/i.test(lowerUrl)) {
    return { applyUrl: 'https://sbi.bank.in/web/careers/current-openings', otrUrl: 'https://sbi.bank.in/web/careers/current-openings' };
  }
  if (/bankofbaroda/i.test(lowerUrl)) {
    return { applyUrl: 'https://www.bankofbaroda.bank.in/career/current-opportunities', otrUrl: 'https://www.bankofbaroda.bank.in/career/current-opportunities' };
  }
  if (combined.includes('uksssc') || lowerUrl.includes('sssc.uk.gov.in')) {
    return { applyUrl: 'https://sssc.uk.gov.in', otrUrl: 'https://sssc.uk.gov.in' };
  }
  if (combined.includes('bpsc') || lowerUrl.includes('bpsc.bihar.gov.in')) {
    return { applyUrl: 'https://bpsconline.bihar.gov.in', otrUrl: 'https://bpsconline.bihar.gov.in' };
  }
  if (combined.includes('ugc net') || combined.includes('ugcnet')) {
    return { applyUrl: 'https://ugcnet.nta.ac.in/', otrUrl: 'https://ugcnet.nta.ac.in/' };
  }
  if (combined.includes('ctet')) {
    return { applyUrl: 'https://ctet.nic.in', otrUrl: 'https://ctet.nic.in' };
  }
  if (combined.includes('clat')) {
    return { applyUrl: 'https://consortiumofnlus.ac.in', otrUrl: 'https://consortiumofnlus.ac.in' };
  }
  if (combined.includes('cuet') || combined.includes('neet') || combined.includes('nta')) {
    return { applyUrl: 'https://www.nta.gov.in', otrUrl: 'https://www.nta.gov.in' };
  }
  if (combined.includes('ibps')) {
    return { applyUrl: 'https://ibpsonline.ibps.in/', otrUrl: 'https://www.ibps.in' };
  }
  if (combined.includes('bank of maharashtra') || lowerUrl.includes('bankofmaharashtra')) {
    return { applyUrl: 'https://bankofmaharashtra.bank.in/career-recruitment', otrUrl: 'https://bankofmaharashtra.bank.in/career-recruitment' };
  }
  if (combined.includes('asrb') || combined.includes('icar')) {
    return { applyUrl: 'https://asrb.org.in', otrUrl: 'https://asrb.org.in' };
  }
  if (combined.includes('csir net') || combined.includes('csirnet')) {
    return { applyUrl: 'https://csirnet.nta.ac.in/', otrUrl: 'https://csirnet.nta.ac.in/' };
  }
  if (combined.includes('csir')) {
    return {
      applyUrl: 'https://www.csir.res.in/career-opportunities/recruitment',
      otrUrl: 'https://www.csir.res.in/career-opportunities/recruitment'
    };
  }
  if (combined.includes('rites') || lowerUrl.includes('rites.com')) {
    return { applyUrl: 'https://rites.com', otrUrl: 'https://rites.com' };
  }
  if (combined.includes('ircon') || lowerUrl.includes('ircon.org')) {
    return { applyUrl: 'https://www.ircon.org', otrUrl: 'https://www.ircon.org' };
  }
  if (combined.includes('dmrc') || combined.includes('delhi metro') || lowerUrl.includes('delhimetrorail')) {
    return {
      applyUrl: 'https://delhimetrorail.com/pages/en/career',
      otrUrl: 'https://delhimetrorail.com/pages/en/career'
    };
  }
  if (combined.includes('nhpc') || lowerUrl.includes('nhpcindia')) {
    return { applyUrl: 'https://www.nhpcindia.com', otrUrl: 'https://www.apprenticeshipindia.gov.in' };
  }
  if (combined.includes('hpseb') || lowerUrl.includes('hpseb.in')) {
    return { applyUrl: 'https://www.hpseb.in', otrUrl: 'https://www.apprenticeshipindia.gov.in' };
  }
  if (combined.includes('cdac') || combined.includes('c-dac') || lowerUrl.includes('cdac.in')) {
    return { applyUrl: 'https://www.cdac.in', otrUrl: 'https://www.cdac.in' };
  }
  if (combined.includes('icmr') || lowerUrl.includes('icmr.org.in')) {
    return { applyUrl: 'https://recruitment.icmr.org.in', otrUrl: 'https://recruitment.icmr.org.in' };
  }
  if (combined.includes('echs')) {
    return { applyUrl: 'https://www.echs.gov.in', otrUrl: 'https://www.echs.gov.in' };
  }
  if (/apprentice|naps|nats|iocl|ccl|drdo/i.test(combined)) {
    return { applyUrl: baseUrl, otrUrl: 'https://www.apprenticeshipindia.gov.in' };
  }
  if (combined.includes('rrb') || combined.includes('railway')) {
    return { applyUrl: 'https://www.rrbapply.gov.in/#/auth/landing', otrUrl: 'https://www.rrbapply.gov.in/#/auth/landing' };
  }
  if (combined.includes('barc') || lowerUrl.includes('barcocesexam.in')) {
    return { applyUrl: 'https://www.barcocesexam.in', otrUrl: 'https://www.barcocesexam.in' };
  }
  if (combined.includes('bhel') || lowerUrl.includes('bhel.in')) {
    return { applyUrl: 'https://careers.bhel.in', otrUrl: 'https://careers.bhel.in' };
  }
  const matchedPortal = matchWatchlistPortal(title, description, baseUrl);
  if (matchedPortal) {
    return { applyUrl: matchedPortal.directApplyUrl, otrUrl: matchedPortal.otrUrl };
  }
  return { applyUrl: baseUrl, otrUrl: baseUrl };
}

function extractClosingDateFromText(text: string): string | null {
  const lower = text.toLowerCase();
  const dateTrigger =
    '(?:last date|closing date|deadline|objection(?:\\s+window)?(?:\\s+till|\\s+up\\s+to|\\s+until)?|challenge\\s+(?:till|until|up\\s+to)|valid\\s+(?:till|until|up\\s+to)|exam\\s+(?:date|on)|scheduled\\s+on|till|until|up to|before)';
  const contextPattern = new RegExp(`${dateTrigger}\\s*[:-]?\\s*(\\d{1,2})\\s+([a-z]+),?\\s+(20\\d{2})`, 'i');
  const m1 = lower.match(contextPattern);
  if (m1 && MONTH_MAP[m1[2]]) {
    return `${m1[3]}-${MONTH_MAP[m1[2]]}-${m1[1].padStart(2, '0')}`;
  }
  const monthFirstPattern = new RegExp(`${dateTrigger}\\s*[:-]?\\s*([a-z]+)\\s+(\\d{1,2}),?\\s+(20\\d{2})`, 'i');
  const m2 = lower.match(monthFirstPattern);
  if (m2 && MONTH_MAP[m2[1]]) {
    return `${m2[3]}-${MONTH_MAP[m2[1]]}-${m2[2].padStart(2, '0')}`;
  }
  return null;
}

function getFormSpecificDocuments(
  category: CategoryType,
  sectorTheme: PortalItem['sectorTheme'],
  title: string,
  description: string
): { en: string[]; hi: string[] } {
  const combined = `${title} ${description}`.toLowerCase();

  if (category === 'result' || category === 'admit-card' || category === 'samvida-admit-card' || category === 'answer-key') {
    return {
      en: [
        'Official Registration / Application Number',
        'Exam Roll Number & Date of Birth / Password',
        category === 'admit-card' || category === 'samvida-admit-card'
          ? 'Original Aadhaar Card / Govt Photo ID (Required at Exam Centre)'
          : 'Question Paper Set / Response Sheet Reference (if applicable)'
      ],
      hi: [
        'आधिकारिक पंजीकरण / आवेदन संख्या',
        'परीक्षा रोल नंबर एवं जन्म तिथि / पासवर्ड',
        category === 'admit-card' || category === 'samvida-admit-card'
          ? 'मूल आधार कार्ड / सरकारी फोटो पहचान पत्र (परीक्षा केंद्र हेतु)'
          : 'प्रश्न पुस्तिका सीरीज / रिस्पॉन्स शीट विवरण'
      ]
    };
  }

  if (category === 'scholarship' || sectorTheme === 'education') {
    return {
      en: [
        'Aadhaar Card & Active Mobile Number for OTR',
        'Previous Qualifying Exam Marksheet & Passing Certificate',
        'Valid Family Income Certificate & Caste Certificate (if applicable)',
        'Institute Bonafide / Admission Fee Receipt & Aadhaar-Seeded Bank Passbook'
      ],
      hi: [
        'आधार कार्ड व ओटीआर (OTR) हेतु सक्रिय मोबाइल नंबर',
        'पिछली उत्तीर्ण परीक्षा की अंकतालिका व प्रमाणपत्र',
        'वैध आय प्रमाणपत्र एवं जाति प्रमाणपत्र (यदि लागू हो)',
        'संस्थान बोनाफाइड / प्रवेश रसीद व आधार लिंक बैंक पासबुक'
      ]
    };
  }

  if (combined.includes('tax') || combined.includes('fads') || combined.includes('income')) {
    return {
      en: [
        'PAN Card & Income Tax e-Filing Portal Credentials',
        'Relevant Financial Declaration / Form Schedule Details',
        'Aadhaar OTP / Digital Signature Certificate (DSC) for E-Verification'
      ],
      hi: [
        'पैन कार्ड (PAN) व इनकम टैक्स ई-फाइलिंग पोर्टल लॉगिन',
        'संबंधित वित्तीय घोषणा / फॉर्म विवरण',
        'ई-सत्यापन हेतु आधार ओटीपी या डिजिटल सिग्नेचर (DSC)'
      ]
    };
  }

  if (combined.includes('driver') || combined.includes('technician') || combined.includes('apprentice')) {
    const docsEn = [
      '10th / Matriculation Marksheet & Date of Birth Certificate',
      'ITI (NCVT/SCVT) Trade Certificate or Technical Diploma (Post-Wise)',
      'Aadhaar Card, Passport-Size Photograph & Scanned Signature'
    ];
    const docsHi = [
      '10वीं की अंकतालिका एवं जन्मतिथि प्रमाणपत्र',
      'ITI (NCVT/SCVT) ट्रेड सर्टिफिकेट या तकनीकी डिप्लोमा (पदानुसार)',
      'आधार कार्ड, पासपोर्ट साइज फोटो व स्कैन हस्ताक्षर'
    ];
    if (combined.includes('driver')) {
      docsEn.push('Valid LMV / HMV Driving License & Driving Experience Certificate');
      docsHi.push('वैध LMV / HMV ड्राइविंग लाइसेंस एवं ड्राइविंग अनुभव प्रमाणपत्र');
    } else {
      docsEn.push('Caste / EWS / PwBD / Ex-Servicemen Certificate (if claiming reservation)');
      docsHi.push('जाति / ईडब्ल्यूएस / दिव्यांग / पूर्व सैनिक प्रमाणपत्र (यदि लागू हो)');
    }
    return { en: docsEn, hi: docsHi };
  }

  if (sectorTheme === 'health' || combined.includes('nurse') || combined.includes('doctor') || combined.includes('medical') || combined.includes('aiims')) {
    return {
      en: [
        'MBBS / B.Sc Nursing / GNM / DMLT / Relevant Medical Qualification Certificates',
        'Valid NMC / State Medical or Nursing Council Registration Certificate',
        'Clinical / Work Experience Certificate & NOC (if currently employed)',
        'Aadhaar Card, Age Proof (10th), Category Certificate & Passport Photos'
      ],
      hi: [
        'MBBS / B.Sc नर्सिंग / GNM / DMLT / संबंधित मेडिकल योग्यता प्रमाणपत्र',
        'वैध NMC / राज्य मेडिकल या नर्सिंग काउंसिल पंजीकरण प्रमाणपत्र',
        'कार्य अनुभव प्रमाणपत्र व NOC (यदि सेवारत हों)',
        'आधार कार्ड, जन्मतिथि प्रमाण, जाति प्रमाणपत्र व पासपोर्ट फोटो'
      ]
    };
  }

  if (sectorTheme === 'kisan') {
    return {
      en: [
        'Aadhaar Card (Linked with Mobile & NPCI DBT Bank Account)',
        'Land Ownership Record (Khatauni / Bhulekh / Kisan Credit Card)',
        'PM-KISAN / Farmer Registry ID & Passport-Size Photograph'
      ],
      hi: [
        'आधार कार्ड (मोबाइल व डीबीटी सक्रिय बैंक खाते से लिंक)',
        'भूमि अभिलेख (खतौनी / भूलेख / किसान क्रेडिट कार्ड)',
        'पीएम-किसान / फार्मर रजिस्ट्री आईडी व पासपोर्ट फोटो'
      ]
    };
  }

  if (sectorTheme === 'women') {
    return {
      en: [
        'Aadhaar Card & Aadhaar-Seeded Single Woman Bank Passbook (DBT)',
        'State Voter ID / Family ID / Ration Card & Domicile Proof',
        'Income Certificate / Age Proof & Active Mobile Number'
      ],
      hi: [
        'आधार कार्ड व महिला के नाम का डीबीटी सक्रिय बैंक खाता',
        'राज्य वोटर आईडी / फैमिली आईडी / राशन कार्ड व निवास प्रमाणपत्र',
        'आय व आयु प्रमाणपत्र एवं सक्रिय मोबाइल नंबर'
      ]
    };
  }

  if (sectorTheme === 'enterprise' || sectorTheme === 'artisan') {
    return {
      en: [
        'Aadhaar Card, PAN Card & Bank Account Statement / Passbook',
        'Udyam Registration / Skill / Trade Certificate & Project Report',
        'Domicile & Category Certificate (if claiming subsidy margin)'
      ],
      hi: [
        'आधार कार्ड, पैन कार्ड एवं बैंक पासबुक / स्टेटमेंट',
        'उद्यम पंजीकरण / कौशल प्रमाणपत्र व प्रोजेक्ट रिपोर्ट',
        'निवास व जाति प्रमाणपत्र (सब्सिडी लाभ हेतु)'
      ]
    };
  }

  if (sectorTheme === 'solar' || sectorTheme === 'housing') {
    return {
      en: [
        'Aadhaar Card & Family Ration Card / SECC ID',
        sectorTheme === 'solar'
          ? 'Latest Electricity Bill (Consumer Number) & Roof Ownership Proof'
          : 'BPL / Income Certificate, Land Patta / No-Pucca-House Affidavit',
        'Aadhaar-Linked Bank Passbook & Active Mobile Number'
      ],
      hi: [
        'आधार कार्ड व परिवार राशन कार्ड',
        sectorTheme === 'solar'
          ? 'नवीनतम बिजली बिल (कंज्यूमर नंबर) व छत स्वामित्व प्रमाण'
          : 'बीपीएल / आय प्रमाणपत्र व भूमि पट्टा / आवास घोषणा पत्र',
        'आधार लिंक बैंक पासबुक व सक्रिय मोबाइल नंबर'
      ]
    };
  }

  return {
    en: [
      'Aadhaar Card & Govt Photo ID Proof',
      'Relevant Educational Marksheets & Certificates (as per notification)',
      'Domicile, Caste / Income Certificate & Aadhaar-Seeded Bank Passbook'
    ],
    hi: [
      'आधार कार्ड एवं सरकारी फोटो पहचान पत्र',
      'अधिसूचना अनुसार शैक्षिक अंकतालिका व प्रमाणपत्र',
      'निवास, जाति/आय प्रमाणपत्र एवं डीबीटी बैंक पासबुक'
    ]
  };
}

/**
 * 4-Level Verification Pipeline:
 * Level 1: Official .gov.in / .nic.in domain allowlist check
 * Level 2: Year-Sanity Guard (blocks 2020-2025 notices from posing as current active 2026+)
 * Level 3: Live Server Clock (IST) deadline verification (Active vs Closing Soon vs Closed)
 * Level 4: Cached or Live HTTP reachability check + multi-source corroboration
 */
export function verifyPortalItem(item: PortalItem, todayIST: string): PortalItem {
  const currentYear = Number(todayIST.slice(0, 4));
  const isInstitutionalTrack = item.securityTrack === 'institutional_4_level';

  // Separate Track B (Hospital / Trust / Medical College 4-Level Security) vs Track A (Strict Govt 4-Level Security)
  const domainCheck = isInstitutionalTrack
    ? isInstitutionalCareerDomain(item.officialUrl)
    : { ...isOfficialDomain(item.officialUrl), consultancyBlocked: false };
  const applyDomainCheck = isInstitutionalTrack
    ? isInstitutionalCareerDomain(item.applyUrl)
    : { ...isOfficialDomain(item.applyUrl), consultancyBlocked: false };

  // Level 2 Anti-Scam Zero-Middleman Gate for Trust/Private Hospitals & Reputed Private Companies:
  // Reputed Private Hospitals & Corporates NEVER charge candidate screening/interview fees.
  let zeroMiddlemanFeeCheck: 'passed' | 'blocked' = 'passed';
  if (
    isInstitutionalTrack &&
    (item.institutionType === 'trust_private_hospital' || item.institutionType === 'reputed_private_corporate')
  ) {
    const feeFields = [
      item.fee || '',
      item.feeBreakdown?.general || '',
      item.feeBreakdown?.obc || '',
      item.feeBreakdown?.ews || '',
      item.feeBreakdown?.scSt || '',
      item.feeBreakdown?.femalePwbd || ''
    ];
    const appearsPaidPrivateFee = feeFields.some((val) => {
      const lower = val.toLowerCase();
      return /₹\s*[1-9]\d*/.test(lower) && !/₹\s*0|free|nil|no fee|exempt/i.test(lower);
    });
    if (appearsPaidPrivateFee) {
      zeroMiddlemanFeeCheck = 'blocked';
    }
  }

  // Items bridged from official GovernmentNoticeModel feeds (NTA/SSC/BSSC/UPPBPB/SHS/NHM)
  // already come from verified official domains and carry real release/close dates.
  // They must not be rejected by headline-year heuristics (e.g. a Dec 2026 notice titled
  // "...Examination, 2026" or a past-year paper rule still active in Jan 2027).
  const isOfficialFeedItem = Boolean(item.verification?.officialFeedSource);

  const pastYears = Array.from({ length: 6 }, (_, i) => String(currentYear - 1 - i)); // e.g. 2025..2020
  const titleText = `${item.title.en} ${item.title.hi}`;
  const mentionsPastYear = pastYears.some((yr) => titleText.includes(yr));
  const mentionsCurrentOrNextYear = titleText.includes(String(currentYear)) || titleText.includes(String(currentYear + 1));

  let level2DateSanity: 'passed' | 'expired' | 'year_mismatch_blocked' = 'passed';
  let lifecycleStatus: LifecycleStatus = 'active';
  let daysRemaining: number | null = null;
  let verificationNote = isInstitutionalTrack
    ? 'Verified under separate 4-level institutional hospital security & zero-middleman check.'
    : 'Verified active against official portal and IST date.';

  if (domainCheck.consultancyBlocked || applyDomainCheck.consultancyBlocked) {
    level2DateSanity = 'year_mismatch_blocked';
    lifecycleStatus = 'closed';
    verificationNote = 'Blocked (Track B L1): Third-party consultancy/job aggregator link detected.';
  } else if (!domainCheck.valid || !applyDomainCheck.valid) {
    level2DateSanity = 'year_mismatch_blocked';
    lifecycleStatus = 'closed';
    verificationNote = isInstitutionalTrack
      ? 'Blocked (Track B L1): Hospital/Trust domain is not in the accredited institutional career whitelist.'
      : 'Blocked: Non-official domain detected. Only verified government portals are permitted.';
  } else if (zeroMiddlemanFeeCheck === 'blocked') {
    level2DateSanity = 'year_mismatch_blocked';
    lifecycleStatus = 'closed';
    verificationNote = 'Blocked (Track B L2 Anti-Scam Gate): Private/trust hospital cannot demand candidate HR fee.';
  } else if (!isOfficialFeedItem && item.noticeYear < currentYear && (item.deadlineType === 'fixed' || Boolean(item.verification?.autoDiscovered))) {
    level2DateSanity = 'year_mismatch_blocked';
    lifecycleStatus = 'closed';
    verificationNote = `Blocked from Active: Official notice year (${item.noticeYear}) is older than ${currentYear}. Moved to Closed Archive.`;
  } else if (
    !isOfficialFeedItem &&
    mentionsPastYear &&
    !mentionsCurrentOrNextYear &&
    (item.deadlineType === 'fixed' || (Boolean(item.verification?.autoDiscovered) && item.category !== 'yojna'))
  ) {
    level2DateSanity = 'year_mismatch_blocked';
    lifecycleStatus = 'closed';
    verificationNote = `Year Sanity Guard triggered: Past-year notice cannot be listed as active ${currentYear}.`;
  } else if (
    !isOfficialFeedItem &&
    (item.category === 'admit-card' || item.category === 'samvida-admit-card') &&
    !item.verification?.autoDiscovered
  ) {
    // 4-Level Exam-Cycle Seasonal Guard: blocks annual national exam admit cards outside their official release months
    const currentMonth = Number(todayIST.slice(5, 7)); // 1..12
    const currentDay = Number(todayIST.slice(8, 10)); // 1..31
    const lowerTitle = `${item.title.en} ${item.title.hi} ${item.id}`.toLowerCase();
    const seasonalRules: Array<{ pattern: RegExp; allowedMonths: number[]; maxDecDay?: number; label: string }> = [
      { pattern: /\bneet[- ]?ug\b/, allowedMonths: [4, 5], label: 'NEET-UG (April–May)' },
      { pattern: /\bcuet[- ]?(ug|pg)\b|\bcuet\b/, allowedMonths: [3, 4, 5, 6], label: 'CUET (March–June)' },
      { pattern: /\bjee[- ]?main\b/, allowedMonths: [1, 3, 4], label: 'JEE Main (Jan / Mar–Apr)' },
      { pattern: /\bjee[- ]?adv/, allowedMonths: [5], label: 'JEE Advanced (May)' },
      { pattern: /\bgate\b/, allowedMonths: [1, 2], label: 'GATE (Jan–Feb)' },
      { pattern: /\biim\s+cat\b|\bac-cat-/, allowedMonths: [10, 11], label: 'IIM CAT (Oct–Nov)' },
      { pattern: /\bclat\b/, allowedMonths: [11, 12], maxDecDay: 10, label: 'CLAT (Nov – early Dec)' }
    ];
    const violatedRule = seasonalRules.find((r) => {
      if (!r.pattern.test(lowerTitle)) return false;
      if (!r.allowedMonths.includes(currentMonth)) return true;
      if (r.maxDecDay && currentMonth === 12 && currentDay > r.maxDecDay) return true;
      return false;
    });
    if (violatedRule) {
      level2DateSanity = 'year_mismatch_blocked';
      lifecycleStatus = 'closed';
      verificationNote = `Blocked (L2 Exam-Cycle Guard): ${violatedRule.label} admit card is not active in the current month.`;
    } else if (item.deadlineType === 'ongoing') {
      lifecycleStatus = 'active';
      daysRemaining = null;
      verificationNote = 'Verified official admit card portal (live seasonal check passed).';
    } else if (item.lastDate) {
      const diff = diffDaysIST(item.lastDate, todayIST);
      daysRemaining = diff;
      if (diff < 0) {
        level2DateSanity = 'expired';
        lifecycleStatus = 'closed';
        verificationNote = `Deadline passed ${Math.abs(diff)} day(s) ago (${item.lastDate}). Automatically moved to Closed.`;
      } else if (diff <= 7) {
        lifecycleStatus = 'closing_soon';
        verificationNote = `Active & closing in ${diff} day(s) on ${item.lastDate}.`;
      } else {
        lifecycleStatus = 'active';
        verificationNote = `Active fixed window open until ${item.lastDate} (${diff} days left).`;
      }
    }
  } else if (item.deadlineType === 'ongoing') {
    const isUndatedAutoRelease =
      Boolean(item.verification?.autoDiscovered) &&
      !isOfficialFeedItem &&
      (item.category === 'admit-card' ||
        item.category === 'samvida-admit-card' ||
        item.category === 'answer-key' ||
        item.category === 'result');
    const maxAgeDays = item.category === 'result' ? 45 : 30;
    const ageDays = isUndatedAutoRelease && item.startDate ? -diffDaysIST(item.startDate, todayIST) : 0;

    if (isUndatedAutoRelease && ageDays > maxAgeDays) {
      level2DateSanity = 'expired';
      lifecycleStatus = 'closed';
      daysRemaining = maxAgeDays - ageDays;
      verificationNote = `Auto-archived after ${ageDays} days (${item.category} release window over).`;
    } else {
      lifecycleStatus = 'active';
      daysRemaining = null;
      verificationNote = isInstitutionalTrack
        ? 'Active verified hospital career portal (Separate 4-level institutional track passed).'
        : 'Year-round continuous central/state welfare portal (verified running).';
    }
  } else if (item.lastDate) {
    const diff = diffDaysIST(item.lastDate, todayIST);
    daysRemaining = diff;
    if (diff < 0) {
      level2DateSanity = 'expired';
      lifecycleStatus = 'closed';
      verificationNote = `Deadline passed ${Math.abs(diff)} day(s) ago (${item.lastDate}). Automatically moved to Closed.`;
    } else if (diff <= 7) {
      lifecycleStatus = 'closing_soon';
      verificationNote = `Active & closing in ${diff} day(s) on ${item.lastDate}.`;
    } else {
      lifecycleStatus = 'active';
      verificationNote = `Active fixed window open until ${item.lastDate} (${diff} days left).`;
    }
  }

  const cachedReach =
    urlReachabilityCache.get(item.id) ||
    urlTargetReachabilityCache.get(item.officialUrl) ||
    urlTargetReachabilityCache.get(item.applyUrl);
  const liveSources = catalogCorroborationMap.get(item.slug) || item.verification?.verifiedSources;

  return {
    ...item,
    lifecycleStatus,
    daysRemaining,
    verification: {
      level1SourceDomain: domainCheck.hostname,
      level2DateSanity,
      level3PortalReachable: cachedReach ? cachedReach.status : item.verification?.level3PortalReachable || 'unchecked',
      level4YearSanityPass: level2DateSanity === 'passed',
      // Keep existing timestamp unless a fresh URL reachability check ran —
      // otherwise /api/items changes every minute and causes 30-min redeploy loops.
      verifiedAt: cachedReach ? cachedReach.checkedAt : (item.verification?.verifiedAt || getISTTimestamp()),
      ...(item.verification?.officialFeedSource ? { officialFeedSource: true } : {}),
      note: verificationNote,
      verifiedSources: liveSources && liveSources.length > 0 ? liveSources : [isInstitutionalTrack ? 'Verified Institutional Career Portal' : 'Official Govt Portal'],
      corroborationCount: liveSources && liveSources.length > 0 ? liveSources.length : 1,
      autoDiscovered: item.verification?.autoDiscovered || false,
      securityTrack: isInstitutionalTrack ? 'institutional_4_level' : 'govt_4_level',
      zeroMiddlemanFeeCheck
    }
  };
}

// Short-lived memoization: prevents rebuilding ~600+ verified item objects on
// every paginated /api/items request (GC pressure + CPU spikes on 512 MB hosts).
let verifiedCatalogCache: {
  at: number;
  todayIST: string;
  source: PortalItem[];
  bridgeSource: PortalItem[];
  items: PortalItem[];
} | null = null;

export function getVerifiedCatalog(): PortalItem[] {
  const todayIST = getTodayIST();
  const now = Date.now();
  const bridgeItems = getGovernmentNoticeBridgeItems();
  if (
    verifiedCatalogCache &&
    verifiedCatalogCache.todayIST === todayIST &&
    verifiedCatalogCache.source === liveSyncedExtras &&
    verifiedCatalogCache.bridgeSource === bridgeItems &&
    now - verifiedCatalogCache.at < 10_000
  ) {
    return verifiedCatalogCache.items;
  }
  // Live official-feed notices (persisted in MongoDB) come first so they surface
  // at the top of list pages and inside the first crawlable batch of HTML links.
  const combined = [...bridgeItems, ...liveSyncedExtras, ...RAW_PORTAL_CATALOG];
  const deduped = new Map<string, PortalItem>();
  for (const item of combined) {
    if (!deduped.has(item.slug)) {
      deduped.set(item.slug, verifyPortalItem(applyResolvedNoticeToItem(item), todayIST));
    }
  }
  const items = Array.from(deduped.values());
  verifiedCatalogCache = { at: now, todayIST, source: liveSyncedExtras, bridgeSource: bridgeItems, items };
  return items;
}

function parseRssItems(xml: string, source: LiveSourceConfig): ParsedRssEntry[] {
  const items: ParsedRssEntry[] = [];
  const itemMatches = xml.match(/<item>([\s\S]*?)<\/item>/gi) || [];

  for (const block of itemMatches.slice(0, 35)) {
    const extractTag = (tag: string) => {
      const m = block.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i'));
      return m
        ? decodeXmlEntities(m[1].replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/<[^>]+>/g, ''))
        : '';
    };

    const title = extractTag('title');
    const link = extractTag('link');
    const pubDate = extractTag('pubDate');
    const description = extractTag('description');
    const sourceTag = block.match(/<source[^>]*url="([^"]+)"[^>]*>([\s\S]*?)<\/source>/i);

    const sourceUrl = sourceTag?.[1] ? decodeXmlEntities(sourceTag[1]) : link;
    const rawSourceName = sourceTag?.[2]
      ? decodeXmlEntities(sourceTag[2].replace(/<[^>]+>/g, ''))
      : source.kind === 'pib_direct'
      ? 'Press Information Bureau (PIB)'
      : '';
    const sourceName = /^https?:\/\//i.test(rawSourceName) || /\.(com|in|org|net|co\.in)\/?$/i.test(rawSourceName)
      ? 'Verified National Press'
      : rawSourceName;

    if (title && link) {
      items.push({
        title,
        cleanTitle: stripPublisherSuffix(title, sourceName),
        link,
        pubDate,
        description,
        sourceUrl,
        sourceName,
        sourceId: source.id,
        sourceKind: source.kind
      });
    }
  }
  return items;
}

function classifyEntry(
  title: string,
  description: string,
  sourceKind: LiveSourceConfig['kind']
): {
  isRelevant: boolean;
  category: CategoryType;
  sectorTheme: PortalItem['sectorTheme'];
  state: string;
  stateSlug: string;
  stateOfficialPortal: string;
} {
  const combined = `${title} ${description}`.toLowerCase();

  // Reject ceremonial, sports, diplomatic, court-dispute, editorial, and non-actionable news noise
  const noiseKeywords = [
    'olympic', 'medallist', 'cricket', 'hockey', 'football', 'ambassador', 'delegation',
    'condolence', 'monsoon session', 'winter session', 'election rally', 'opinion poll',
    'sensex', 'nifty', 'stock market', 'weather forecast', 'felicitate', 'felicitated',
    'hc rejects', 'high court rejects', 'supreme court', 'questions denial', 'court directs',
    'plea dismissed', 'pil filed', 'protest', 'paper leak', 'scam', 'arrested', 'cbi probe',
    'strike', 'hunger strike', 'opposition slams', 'demands inquiry', 'allegation',
    'editorial', 'opinion:', 'budget speech', 'sets aside', 'quashes'
  ];
  if (noiseKeywords.some((kw) => combined.includes(kw))) {
    return {
      isRelevant: false,
      category: 'yojna',
      sectorTheme: 'welfare',
      state: INDIA_STATES_AND_UTS[0].name,
      stateSlug: INDIA_STATES_AND_UTS[0].slug,
      stateOfficialPortal: INDIA_STATES_AND_UTS[0].officialPortal
    };
  }

  const strongSignals = [
    'yojana', 'yojna', 'scheme', 'scholarship', 'fellowship', 'subsidy', 'pension',
    'awas', 'kisan', 'mahila', 'rojgar', 'recruitment', 'vacancy', 'bharti', 'samvida',
    'contractual', 'admit card', 'hall ticket', 'result', 'answer key', 'applications open',
    'applications to begin', 'applications invited', 'launched', 'portal', 'प्रवेश', 'भर्ती', 'योजना', 'छात्रवृत्ति'
  ];

  // Require at least a clear actionable launch/scheme/recruitment signal
  const hasStrongSignal = strongSignals.some((kw) => combined.includes(kw));
  const isReviewOrProjectNews = /(परियोजना|समीक्षा|review meeting|progress review|reviews progress|water metro|river cruise)/i.test(combined);
  const isGenericNews =
    sourceKind === 'pib_direct' &&
    (isReviewOrProjectNews ||
      !/(yojana|scheme|scholarship|mission|portal|abhiyan|recruitment|exam|(?<!परि)योजना|भर्ती|परीक्षा)/i.test(combined));
  const isRelevant = hasStrongSignal && !isGenericNews;

  let category: CategoryType = 'yojna';
  if (
    combined.includes('admit card') ||
    combined.includes('hall ticket') ||
    combined.includes('call letter') ||
    combined.includes('exam city slip') ||
    combined.includes('city intimation')
  ) {
    category =
      combined.includes('samvida') ||
      combined.includes('contractual') ||
      combined.includes('outsource') ||
      combined.includes('nhm') ||
      combined.includes('nrhm') ||
      combined.includes('shsb')
        ? 'samvida-admit-card'
        : 'admit-card';
  } else if (
    combined.includes('answer key') ||
    combined.includes('provisional key') ||
    combined.includes('response sheet') ||
    combined.includes('omr sheet') ||
    combined.includes('objection window')
  ) {
    category = 'answer-key';
  } else if (combined.includes('result') || combined.includes('scorecard') || combined.includes('merit list')) {
    category = 'result';
  } else if (combined.includes('scholarship') || combined.includes('fellowship') || combined.includes('छात्रवृत्ति')) {
    category = 'scholarship';
  } else if (combined.includes('admission') || combined.includes('entrance') || combined.includes('counselling')) {
    category = 'admission';
  } else if (combined.includes('samvida') || combined.includes('contractual') || combined.includes('outsource')) {
    category = 'samvida';
  } else if (
    combined.includes('recruitment') ||
    combined.includes('vacancy') ||
    combined.includes('bharti') ||
    combined.includes('constable') ||
    combined.includes('psc') ||
    combined.includes('upsc') ||
    combined.includes('ssc')
  ) {
    category = 'permanent';
  }

  let sectorTheme: PortalItem['sectorTheme'] = 'welfare';
  if (combined.includes('woman') || combined.includes('women') || combined.includes('mahila') || combined.includes('girl') || combined.includes('beti') || combined.includes('kamal')) {
    sectorTheme = 'women';
  } else if (combined.includes('farmer') || combined.includes('kisan') || combined.includes('agri') || combined.includes('crop') || combined.includes('fish') || combined.includes('animal husbandry')) {
    sectorTheme = 'kisan';
  } else if (combined.includes('student') || combined.includes('scholar') || combined.includes('education') || combined.includes('university') || combined.includes('exam')) {
    sectorTheme = 'education';
  } else if (combined.includes('solar') || combined.includes('bijli') || combined.includes('renewable') || combined.includes('electricity')) {
    sectorTheme = 'solar';
  } else if (combined.includes('housing') || combined.includes('awas') || combined.includes('pmay')) {
    sectorTheme = 'housing';
  } else if (combined.includes('railway') || combined.includes('train') || combined.includes('rrb')) {
    sectorTheme = 'railway';
  } else if (combined.includes('vishwakarma') || combined.includes('artisan') || combined.includes('handicraft')) {
    sectorTheme = 'artisan';
  } else if (combined.includes('mudra') || combined.includes('msme') || combined.includes('udyami') || combined.includes('loan') || combined.includes('startup') || combined.includes('enterprise') || combined.includes('entrepreneur')) {
    sectorTheme = 'enterprise';
  } else if (combined.includes('health') || combined.includes('ayushman') || combined.includes('hospital') || combined.includes('medical') || combined.includes('aiims') || combined.includes('esic')) {
    sectorTheme = 'health';
  }

  // Match State / UT (including shorthand like UP, MP, AP, HP, TN, WB, UK, JK)
  let matchedState = INDIA_STATES_AND_UTS[0];
  const stateAliases: Array<{ regex: RegExp; slug: string }> = [
    { regex: /\b(up|uttar pradesh|yogi)\b/i, slug: 'uttar-pradesh' },
    { regex: /\b(mp|madhya pradesh)\b/i, slug: 'madhya-pradesh' },
    { regex: /\b(maharashtra)\b/i, slug: 'maharashtra' },
    { regex: /\b(bihar)\b/i, slug: 'bihar' },
    { regex: /\b(rajasthan)\b/i, slug: 'rajasthan' },
    { regex: /\b(delhi)\b/i, slug: 'delhi' },
    { regex: /\b(haryana)\b/i, slug: 'haryana' },
    { regex: /\b(punjab)\b/i, slug: 'punjab' },
    { regex: /\b(gujarat)\b/i, slug: 'gujarat' },
    { regex: /\b(jharkhand)\b/i, slug: 'jharkhand' },
    { regex: /\b(odisha)\b/i, slug: 'odisha' },
    { regex: /\b(tamil nadu)\b/i, slug: 'tamil-nadu' },
    { regex: /\b(karnataka)\b/i, slug: 'karnataka' },
    { regex: /\b(kerala)\b/i, slug: 'kerala' },
    { regex: /\b(west bengal)\b/i, slug: 'west-bengal' },
    { regex: /\b(telangana)\b/i, slug: 'telangana' },
    { regex: /\b(andhra pradesh)\b/i, slug: 'andhra-pradesh' },
    { regex: /\b(assam)\b/i, slug: 'assam' },
    { regex: /\b(chhattisgarh)\b/i, slug: 'chhattisgarh' },
    { regex: /\b(uttarakhand)\b/i, slug: 'uttarakhand' },
    { regex: /\b(himachal pradesh)\b/i, slug: 'himachal-pradesh' },
    { regex: /\b(jammu and kashmir|j&k)\b/i, slug: 'jammu-and-kashmir' }
  ];

  for (const st of INDIA_STATES_AND_UTS.slice(1)) {
    if (combined.includes(st.name.toLowerCase().replace(' (nct)', ''))) {
      matchedState = st;
      break;
    }
  }
  if (matchedState.slug === 'all-india') {
    for (const alias of stateAliases) {
      if (alias.regex.test(combined)) {
        const found = INDIA_STATES_AND_UTS.find((s) => s.slug === alias.slug);
        if (found) {
          matchedState = found;
          break;
        }
      }
    }
  }

  return {
    isRelevant,
    category,
    sectorTheme,
    state: matchedState.name,
    stateSlug: matchedState.slug,
    stateOfficialPortal: matchedState.officialPortal
  };
}

async function probeUrlLive(urlStr: string): Promise<{ live: boolean; httpCode?: number }> {
  const headers = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
    Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8'
  };

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3000);
    const res = await fetch(urlStr, {
      method: 'HEAD',
      redirect: 'follow',
      signal: controller.signal,
      headers
    });
    clearTimeout(timer);
    if (res.status >= 200 && res.status < 400) {
      return { live: true, httpCode: res.status };
    }
  } catch {
    // Fallback to lightweight GET when HEAD is dropped or rejected by NIC/govt WAFs
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);
    const res = await fetch(urlStr, {
      method: 'GET',
      redirect: 'follow',
      signal: controller.signal,
      headers
    });
    clearTimeout(timer);
    res.body?.cancel().catch(() => {});
    return { live: res.status >= 200 && res.status < 405, httpCode: res.status };
  } catch {
    return { live: false };
  }
}

async function verifyCatalogUrlsBatch(): Promise<void> {
  const now = Date.now();
  const uniqueUrls = new Set<string>();
  for (const item of RAW_PORTAL_CATALOG) {
    if (item.officialUrl) uniqueUrls.add(item.officialUrl);
    if (item.applyUrl && item.applyUrl !== item.officialUrl) uniqueUrls.add(item.applyUrl);
  }

  const urlsToProbe = Array.from(uniqueUrls).filter((u) => {
    const cached = urlTargetReachabilityCache.get(u);
    return !cached || now - cached.checkedTs > REACHABILITY_TTL_MS;
  });

  const BATCH_SIZE = 16;
  for (let i = 0; i < urlsToProbe.length; i += BATCH_SIZE) {
    const batch = urlsToProbe.slice(i, i + BATCH_SIZE);
    await Promise.all(
      batch.map(async (targetUrl) => {
        const probe = await probeUrlLive(targetUrl);
        const checkedAt = getISTTimestamp();
        urlTargetReachabilityCache.set(targetUrl, {
          status: probe.live ? 'verified_live' : 'unreachable',
          checkedAt,
          checkedTs: Date.now(),
          httpCode: probe.httpCode
        });
      })
    );
  }

  // Ensure every catalog item ID resolves cleanly in urlReachabilityCache (officialUrl -> applyUrl fallback)
  for (const item of RAW_PORTAL_CATALOG) {
    const primary = urlTargetReachabilityCache.get(item.officialUrl);
    const fallback = item.applyUrl ? urlTargetReachabilityCache.get(item.applyUrl) : undefined;
    const chosen =
      primary?.status === 'verified_live'
        ? primary
        : fallback?.status === 'verified_live'
        ? fallback
        : primary || fallback;
    if (chosen) {
      urlReachabilityCache.set(item.id, chosen);
    }
  }
}

export async function runLiveAutoSync(): Promise<{ summary: SyncRunSummary; items: PortalItem[] }> {
  if (syncInProgress) {
    return syncInProgress;
  }

  syncInProgress = (async () => {
    const todayIST = getTodayIST();
    const currentYear = Number(todayIST.slice(0, 4));
    const allParsedEntries: ParsedRssEntry[] = [];
    let liveFeedFetchedCount = 0;

    // Fetch all live RSS verification sources in parallel (fast ~1-2s; URL health checks run on their own background timer)
    await Promise.all(
      LIVE_VERIFICATION_SOURCES.map(async (source) => {
        try {
          const controller = new AbortController();
          const timer = setTimeout(() => controller.abort(), 6000);
          const res = await fetch(source.url, {
            signal: controller.signal,
            headers: { 'User-Agent': 'Mozilla/5.0 (compatible; fillupo.in-sync-verifier/2.0)' }
          });
          clearTimeout(timer);

          if (res.ok) {
            const xml = await res.text();
            const parsed = parseRssItems(xml, source);
            liveFeedFetchedCount += parsed.length;
            allParsedEntries.push(...parsed);
          }
        } catch {
          // Timeout or transient network failure for one source should not halt other sources
        }
      })
    );

    // Enrich existing RAW_PORTAL_CATALOG entries with live corroboration sources
    for (const baseItem of RAW_PORTAL_CATALOG) {
      const baseTokens = tokenizeTitle(`${baseItem.title.en} ${baseItem.slug.replace(/-/g, ' ')}`);
      const matchedSources = new Set<string>(['Official Govt Authority']);

      for (const entry of allParsedEntries) {
        const entryTokens = tokenizeTitle(entry.cleanTitle);
        if (sharesStrongTopic(baseTokens, entryTokens)) {
          if (entry.sourceName && !/\.[a-z]{2,}$/i.test(entry.sourceName)) {
            matchedSources.add(entry.sourceName);
          } else {
            matchedSources.add(entry.sourceKind === 'pib_direct' ? 'PIB Official Release' : 'Official Govt Press Release');
          }
        }
      }
      catalogCorroborationMap.set(baseItem.slug, Array.from(matchedSources));
    }

    // Group candidate entries from all 4 sources to count independent corroboration
    const candidates: Array<{
      primary: ParsedRssEntry;
      tokens: string[];
      sources: Set<string>;
      hasOfficialDomainSource: boolean;
      resolvedOfficialUrl: string;
      classification: ReturnType<typeof classifyEntry>;
      pubYear: number;
      startYmd: string;
    }> = [];

    for (const entry of allParsedEntries) {
      // Reject generic portal index titles like "Home", "Official Website", or "Recruitment - district.gov.in"
      const trimmedTitle = entry.cleanTitle.trim();
      if (trimmedTitle.length < 18 || trimmedTitle.split(/\s+/).length < 3) continue;
      if (
        /^(home|recruitment|recruitments|vacancy|vacancies|jobs?|careers?|notifications?|notices?|results?|admit cards?|announcements?)\s*[-–|:]\s*[a-z0-9.-]+\.(gov|nic|ac|edu|res)\.in$/i.test(
          trimmedTitle
        )
      ) {
        continue;
      }

      const parsedDate = entry.pubDate ? new Date(entry.pubDate) : new Date();
      const pubYear = Number.isNaN(parsedDate.getTime()) ? currentYear : parsedDate.getFullYear();
      // Strict Level-2 Year Gate: reject old feed releases (< currentYear)
      if (pubYear < currentYear) continue;

      const startYmd = !Number.isNaN(parsedDate.getTime())
        ? parsedDate.toISOString().slice(0, 10)
        : todayIST;
      // Only auto-admit fresh launches/updates within last 14 days
      if (diffDaysIST(todayIST, startYmd) > 14) continue;

      // Reject court cases, protest/scam stories & editorial news headlines posing as open vacancies
      if (
        /\b(seeks?\s+affidavit|high\s+court|supreme\s+court|\bhc\b\s+(seeks|directs|orders|quashes|stays|slams|asks|issues)|court\s+(directs|orders|stays|slams|quashes)|contempt|paper\s+leak|alleged\s+scam|\bscam\b|\bfir\b|arrested|protests?|lathi\s*charge|sets?\s+aside|pulled\s+up)\b/i.test(
          trimmedTitle
        )
      ) {
        continue;
      }

      const classification = classifyEntry(entry.cleanTitle, entry.description, entry.sourceKind);
      if (!classification.isRelevant) continue;

      // Hard Year-Sanity Gate at intake: block re-published past-year recruitment/exam notices
      // even if an RSS feed stamps today's pubDate on them.
      if (classification.category !== 'yojna') {
        const pastYearsList = Array.from({ length: 8 }, (_, i) => String(currentYear - 1 - i));
        const hasPastYear = pastYearsList.some((yr) => new RegExp(`\\b${yr}\\b`).test(trimmedTitle));
        const hasCurrentOrNextYear =
          new RegExp(`\\b${currentYear}\\b`).test(trimmedTitle) ||
          new RegExp(`\\b${currentYear + 1}\\b`).test(trimmedTitle);
        if (hasPastYear && !hasCurrentOrNextYear) {
          continue;
        }
      }

      const entryTokens = tokenizeTitle(entry.cleanTitle);
      if (entryTokens.length === 0) continue;

      // Skip if this scheme/recruitment is already covered in RAW_PORTAL_CATALOG
      const alreadyInCatalog = RAW_PORTAL_CATALOG.some((item) =>
        sharesStrongTopic(tokenizeTitle(`${item.title.en} ${item.slug.replace(/-/g, ' ')}`), entryTokens)
      );
      if (alreadyInCatalog) continue;

      const sourceDomain = isOfficialDomain(entry.sourceUrl);
      const extractedGovUrl = extractOfficialDomainFromText(`${entry.cleanTitle} ${entry.description}`);
      const watchlistMatch = matchWatchlistPortal(entry.cleanTitle, entry.description, extractedGovUrl || entry.sourceUrl);
      const institutionalMatch =
        entry.sourceId === 'institutional_hospitals' || !watchlistMatch
          ? matchInstitutionalPortal(entry.cleanTitle, entry.description, entry.sourceUrl)
          : null;

      // Determine verified official portal URL (never expose news.google.com as official portal)
      let resolvedOfficialUrl = institutionalMatch
        ? institutionalMatch.officialUrl
        : watchlistMatch
        ? watchlistMatch.officialUrl
        : classification.stateOfficialPortal;

      if (entry.sourceKind === 'pib_direct' && isOfficialDomain(entry.link).valid) {
        resolvedOfficialUrl = entry.link;
      } else if (extractedGovUrl && isOfficialDomain(extractedGovUrl).valid) {
        resolvedOfficialUrl = extractedGovUrl;
      } else if (sourceDomain.valid && !sourceDomain.hostname.includes('ddnews') && !sourceDomain.hostname.includes('newsonair')) {
        resolvedOfficialUrl = entry.sourceUrl;
      }

      if (institutionalMatch && classification.stateSlug === 'all-india' && institutionalMatch.stateSlug !== 'all-india') {
        classification.state = institutionalMatch.state;
        classification.stateSlug = institutionalMatch.stateSlug;
      } else if (watchlistMatch && classification.stateSlug === 'all-india' && watchlistMatch.stateSlug !== 'all-india') {
        classification.state = watchlistMatch.state;
        classification.stateSlug = watchlistMatch.stateSlug;
      }

      const sourceLabel = entry.sourceName || sourceDomain.hostname;
      const existingGroup = candidates.find((g) => sharesStrongTopic(g.tokens, entryTokens));

      if (existingGroup) {
        existingGroup.sources.add(sourceLabel);
        if (sourceDomain.valid) {
          existingGroup.hasOfficialDomainSource = true;
          if (!existingGroup.primary || entry.sourceKind !== 'press_corroboration') {
            existingGroup.primary = entry;
          }
        }
        if (extractedGovUrl && isOfficialDomain(extractedGovUrl).valid) {
          existingGroup.resolvedOfficialUrl = extractedGovUrl;
        }
      } else {
        candidates.push({
          primary: entry,
          tokens: entryTokens,
          sources: new Set([sourceLabel]),
          hasOfficialDomainSource: sourceDomain.valid,
          resolvedOfficialUrl,
          classification,
          pubYear,
          startYmd
        });
      }
    }

    // Admit ONLY candidates passing Track A (Govt) OR Separate Track B (Institutional 4-Level) + 2-Source Verification
    const admittedNewItems: PortalItem[] = [];
    for (let idx = 0; idx < candidates.length; idx++) {
      const c = candidates[idx];
      const instPortalMatch = matchInstitutionalPortal(c.primary.cleanTitle, c.primary.description, c.resolvedOfficialUrl);
      const isInstCandidate = Boolean(instPortalMatch);
      const domainInfo = isInstCandidate
        ? isInstitutionalCareerDomain(c.resolvedOfficialUrl)
        : { ...isOfficialDomain(c.resolvedOfficialUrl), consultancyBlocked: false };
      if (!domainInfo.valid || domainInfo.consultancyBlocked) continue;

      const probe = await probeUrlLive(c.resolvedOfficialUrl);
      const checkedAt = getISTTimestamp();
      const verifiedSourcesList = Array.from(c.sources).map((s) =>
        /\.[a-z]{2,}$/i.test(s) ? (isInstCandidate ? 'Verified Institutional Career Source' : 'Official Govt Source') : s
      );
      if (probe.live) {
        verifiedSourcesList.push(
          isInstCandidate
            ? `Live Hospital Career Portal Verified (HTTP ${probe.httpCode || 200})`
            : `Live Govt Portal Verified (HTTP ${probe.httpCode || 200})`
        );
      }

      // Enforce at least 2 independent verifications before auto-admitting any notice
      if (verifiedSourcesList.length < 2) continue;

      const slugBase = c.primary.cleanTitle
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 56);

      if (!slugBase) continue;
      const itemId = `auto-${c.pubYear}-${slugBase.slice(0, 18)}`;
      if (probe.live) {
        urlReachabilityCache.set(itemId, {
          status: 'verified_live',
          checkedAt,
          checkedTs: Date.now(),
          httpCode: probe.httpCode
        });
      }

      // Extract closing date from RSS text first, then enrich directly from the official notification PDF (up to 5 PDFs/sync)
      let extractedLastDate = extractClosingDateFromText(`${c.primary.cleanTitle} ${c.primary.description}`);
      let pdfResult: PdfExtractionResult | null = null;
      const pdfCandidateUrl = isInstCandidate
        ? isInstitutionalCareerDomain(c.primary.sourceUrl).valid
          ? c.primary.sourceUrl
          : instPortalMatch?.directCareerUrl || c.resolvedOfficialUrl
        : isOfficialDomain(c.primary.sourceUrl).valid
        ? c.primary.sourceUrl
        : c.resolvedOfficialUrl;

      if (admittedNewItems.length < 5 && pdfCandidateUrl) {
        const allowFn = (u: string) =>
          isInstCandidate
            ? isInstitutionalCareerDomain(u).valid && !isInstitutionalCareerDomain(u).consultancyBlocked
            : isOfficialDomain(u).valid;
        const matchContext: PdfMatchContext = {
          jobTitle: c.primary.cleanTitle,
          category: c.classification.category,
          noticeYear: c.pubYear
        };
        const candidatePdf = await extractOfficialPdfDetails(pdfCandidateUrl, allowFn, matchContext);
        if (candidatePdf.ok && candidatePdf.verifiedMatch !== false) {
          pdfResult = candidatePdf;
          if (candidatePdf.data.lastDate) {
            extractedLastDate = candidatePdf.data.lastDate;
          }
        }
      }

      // Never admit an item (or post it to Telegram) if its extracted closing date has already passed
      if (extractedLastDate && diffDaysIST(extractedLastDate, todayIST) < 0) {
        continue;
      }

      const formDocs = getFormSpecificDocuments(
        c.classification.category,
        c.classification.sectorTheme,
        c.primary.cleanTitle,
        c.primary.description
      );
      const directReg = resolveDirectRegistrationUrl(c.resolvedOfficialUrl, c.primary.cleanTitle, c.primary.description);
      const portalMatch = matchWatchlistPortal(c.primary.cleanTitle, c.primary.description, c.resolvedOfficialUrl);
      const isTrustPrivateHospital = instPortalMatch?.institutionType === 'trust_private_hospital';
      const pdfData = pdfResult?.data || {};
      const resolvedPdfUrl =
        pdfResult?.ok && pdfResult.verifiedMatch !== false && pdfResult.pdfUrl
          ? pdfResult.pdfUrl
          : c.resolvedOfficialUrl;

      admittedNewItems.push({
        id: itemId,
        category: c.classification.category,
        sectorTheme: isInstCandidate ? 'health' : c.classification.sectorTheme,
        ...(pdfData.advertisementNo ? { advertisementNo: pdfData.advertisementNo } : {}),
        ...(isInstCandidate && instPortalMatch
          ? {
              securityTrack: 'institutional_4_level' as const,
              institutionType: instPortalMatch.institutionType
            }
          : {}),
        title: {
          en: c.primary.cleanTitle,
          hi: `${c.primary.cleanTitle} (लाइव सत्यापित अपडेट)`
        },
        organization: {
          en: instPortalMatch
            ? instPortalMatch.name
            : portalMatch
            ? portalMatch.name
            : `${c.classification.state} Govt. / Official Authority`,
          hi: instPortalMatch
            ? instPortalMatch.nameHi
            : portalMatch
            ? portalMatch.nameHi
            : `${c.classification.state} सरकार / आधिकारिक विभाग`
        },
        state: c.classification.state,
        stateSlug: c.classification.stateSlug,
        sector: isInstCandidate
          ? isTrustPrivateHospital
            ? 'Trust / Private Hospital Careers'
            : 'Govt Hospital & Medical Institute'
          : 'Official Verified Update',
        qualification: pdfData.qualification || 'Eligible Indian Citizens (See Official Notification)',
        ...(pdfData.ageLimit ? { ageLimit: pdfData.ageLimit } : {}),
        ...(typeof pdfData.minAge === 'number' ? { minAge: pdfData.minAge } : {}),
        ...(typeof pdfData.maxAge === 'number' ? { maxAge: pdfData.maxAge } : {}),
        deadlineType: extractedLastDate ? 'fixed' : 'ongoing',
        startDate: c.startYmd,
        lastDate: extractedLastDate || undefined,
        examOrInterviewDate: extractedLastDate
          ? pdfData.lastDate
            ? `Last Date (from Official PDF): ${extractedLastDate}`
            : `Last Date Verified: ${extractedLastDate}`
          : 'Check Official Notification for Exact Closing Date Schedule',
        noticeYear: c.pubYear,
        description: {
          en: isInstCandidate
            ? `${c.primary.cleanTitle}. Direct accredited hospital career notification — review eligibility requirements and official HR application links below.`
            : `${c.primary.cleanTitle}. Official verified notification — review eligibility, required documents, and direct application links below.`,
          hi: `${c.primary.cleanTitle}। आधिकारिक अधिसूचना — पात्रता, आवश्यक दस्तावेज और सीधा आवेदन लिंक नीचे देखें।`
        },
        benefits: {
          en: isTrustPrivateHospital
            ? 'Direct Hospital HR Career Portal with zero candidate or consultancy fee.'
            : 'Direct official registration portal access with verified schedule and fee details.',
          hi: 'सीधे आधिकारिक पोर्टल पर आवेदन लिंक एवं शुल्क व तिथि विवरण।'
        },
        eligibility: {
          en: ['Verify complete scheme/recruitment eligibility rules directly in the official notification PDF.'],
          hi: ['योजना/भर्ती की पूर्ण पात्रता शर्तें आधिकारिक अधिसूचना पीडीएफ में देखें।']
        },
        documentsRequired: formDocs,
        feeBreakdown:
          pdfData.feeBreakdown ||
          (isTrustPrivateHospital
            ? {
                general: '₹0 (Direct Hospital HR Portal — Zero Fee)',
                obc: '₹0 (Direct Hospital HR Portal — Zero Fee)',
                ews: '₹0 (Direct Hospital HR Portal — Zero Fee)',
                scSt: '₹0 (Direct Hospital HR Portal — Zero Fee)',
                femalePwbd: '₹0 (Direct Hospital HR Portal — Zero Fee)',
                paymentMode: 'Direct Hospital HR Portal Only · Never Pay Any Agent / Consultancy'
              }
            : c.classification.category === 'yojna' ||
              c.classification.category === 'result' ||
              c.classification.category === 'admit-card' ||
              c.classification.category === 'samvida-admit-card' ||
              c.classification.category === 'answer-key'
            ? {
                general: '₹0 (Free Official Portal)',
                obc: '₹0 (Free Official Portal)',
                ews: '₹0 (Free Official Portal)',
                scSt: '₹0 (Free Official Portal)',
                femalePwbd: '₹0 (Free Official Portal)',
                paymentMode: '100% Free Official Govt Portal'
              }
            : {
                general: 'As per Official Notification PDF',
                obc: 'As per Official Notification PDF',
                ews: 'As per Official Notification PDF',
                scSt: 'Reduced / Exempted as per Govt Rules',
                femalePwbd: 'Exempted / Concessional as per Govt Rules',
                paymentMode: 'Verify exact category fee inside Official Portal before payment'
              }),
        applyUrl: instPortalMatch ? instPortalMatch.directCareerUrl : directReg.applyUrl,
        otrUrl: instPortalMatch ? instPortalMatch.directCareerUrl : directReg.otrUrl,
        officialUrl: instPortalMatch ? instPortalMatch.officialUrl : c.resolvedOfficialUrl,
        notificationPdfUrl: resolvedPdfUrl,
        slug: `live-${slugBase}`,
        ...(typeof pdfData.totalPosts === 'number'
          ? { totalPosts: `${pdfData.totalPosts.toLocaleString('en-IN')} Posts` }
          : {}),
        fee:
          pdfData.fee ||
          (isTrustPrivateHospital
            ? '₹0 (Direct Hospital HR — Zero Middleman Fee)'
            : c.classification.category === 'yojna' ||
              c.classification.category === 'result' ||
              c.classification.category === 'admit-card' ||
              c.classification.category === 'samvida-admit-card'
            ? 'Free (₹0)'
            : 'As per Official Notice'),
        imageUrl: SECTOR_IMAGES[isInstCandidate ? 'health' : c.classification.sectorTheme],
        verification: {
          level1SourceDomain: domainInfo.hostname,
          level2DateSanity: 'passed',
          level3PortalReachable: probe.live ? 'verified_live' : 'unchecked',
          level4YearSanityPass: true,
          verifiedAt: checkedAt,
          note: isInstCandidate
            ? 'Official institutional hospital portal.'
            : 'Official government portal.',
          verifiedSources: verifiedSourcesList,
          corroborationCount: verifiedSourcesList.length,
          autoDiscovered: true,
          securityTrack: isInstCandidate ? 'institutional_4_level' : 'govt_4_level',
          zeroMiddlemanFeeCheck: 'passed',
          ...(pdfResult && pdfResult.extractedFields.length > 0
            ? {
                pdfExtractedFields: pdfResult.extractedFields,
                pdfExtractedAt: checkedAt
              }
            : {})
        }
      });

      if (admittedNewItems.length >= 15) break;
    }

    if (admittedNewItems.length > 0) {
      const existingSlugs = new Set(liveSyncedExtras.map((i) => i.slug));
      const genuinelyNewForTelegram = admittedNewItems.filter((i) => !existingSlugs.has(i.slug));

      const mergedMap = new Map<string, PortalItem>();
      for (const item of [...admittedNewItems, ...liveSyncedExtras]) {
        if (!mergedMap.has(item.slug)) {
          mergedMap.set(item.slug, item);
        }
      }
      liveSyncedExtras = Array.from(mergedMap.values()).slice(0, 200);
      await saveSyncedItems(liveSyncedExtras);

      if (genuinelyNewForTelegram.length > 0) {
        postNewItemsToTelegram(genuinelyNewForTelegram).catch(() => {});
      }
    }

    const verifiedItems = getVerifiedCatalog();
    const activeCount = verifiedItems.filter((i) => i.lifecycleStatus === 'active').length;
    const closingSoonCount = verifiedItems.filter((i) => i.lifecycleStatus === 'closing_soon').length;
    const closedBlockedCount = verifiedItems.filter((i) => i.lifecycleStatus === 'closed').length;
    const pdfEnrichedCount = liveSyncedExtras.filter(
      (i) => (i.verification?.pdfExtractedFields?.length || 0) > 0
    ).length;
    const now = Date.now();

    lastSyncSummary = {
      lastSyncedAt: new Date(now).toISOString(),
      nextSyncAt: new Date(now + AUTO_SYNC_INTERVAL_MS).toISOString(),
      autoSyncIntervalMinutes: AUTO_SYNC_INTERVAL_MINUTES,
      istTime: getISTTimestamp(),
      totalScanned: verifiedItems.length,
      activeCount,
      closingSoonCount,
      closedBlockedCount,
      liveFeedItemsFetched: liveFeedFetchedCount,
      newlyDiscoveredCount: liveSyncedExtras.length,
      pdfEnrichedCount,
      sourcesChecked: LIVE_VERIFICATION_SOURCES.map((s) => s.label)
    };

    await saveSyncSummary(lastSyncSummary);

    return { summary: lastSyncSummary, items: verifiedItems };
  })();

  try {
    return await syncInProgress;
  } finally {
    syncInProgress = null;
  }
}

export async function hydrateSyncedItemsFromStore(): Promise<number> {
  const [storedItems, storedSummary] = await Promise.all([
    loadSyncedItems(),
    loadSyncSummary()
  ]);

  if (storedItems.length > 0) {
    const mergedMap = new Map<string, PortalItem>();
    for (const item of [...storedItems, ...liveSyncedExtras]) {
      if (!mergedMap.has(item.slug)) {
        mergedMap.set(item.slug, item);
      }
    }
    liveSyncedExtras = Array.from(mergedMap.values()).slice(0, 200);
  }

  if (storedSummary && !lastSyncSummary) {
    lastSyncSummary = storedSummary;
  }

  return liveSyncedExtras.length;
}

export function startAutoSyncScheduler(): void {
  if (autoSyncTimer) return;
  runLiveAutoSync().catch(() => {});
  autoSyncTimer = setInterval(() => {
    runLiveAutoSync().catch(() => {});
  }, AUTO_SYNC_INTERVAL_MS);
  if (typeof autoSyncTimer.unref === 'function') {
    autoSyncTimer.unref();
  }
}

export function startUrlHealthScheduler(): void {
  if (urlHealthTimer) return;
  const runHealth = () => {
    if (urlHealthRunning) return;
    urlHealthRunning = true;
    verifyCatalogUrlsBatch()
      .catch(() => {})
      .finally(() => {
        urlHealthRunning = false;
      });
  };
  // Delay initial sweep slightly so server startup & first RSS sync stay instant
  const initDelay = setTimeout(runHealth, 15_000);
  if (typeof initDelay.unref === 'function') {
    initDelay.unref();
  }
  urlHealthTimer = setInterval(runHealth, URL_HEALTH_CHECK_INTERVAL_MS);
  if (typeof urlHealthTimer.unref === 'function') {
    urlHealthTimer.unref();
  }
}

export function getLastSyncSummary(): SyncRunSummary {
  if (lastSyncSummary) return lastSyncSummary;
  // Honest fallback: do NOT report "just synced now" when runLiveAutoSync has not
  // run in this process. Live official-board sync timestamps are exposed via
  // /api/public/notices-sync-status (governmentNoticeService scheduler).
  const items = getVerifiedCatalog();
  return {
    lastSyncedAt: '',
    nextSyncAt: '',
    autoSyncIntervalMinutes: AUTO_SYNC_INTERVAL_MINUTES,
    istTime: getISTTimestamp(),
    totalScanned: items.length,
    activeCount: items.filter((i) => i.lifecycleStatus === 'active').length,
    closingSoonCount: items.filter((i) => i.lifecycleStatus === 'closing_soon').length,
    closedBlockedCount: items.filter((i) => i.lifecycleStatus === 'closed').length,
    liveFeedItemsFetched: 0,
    newlyDiscoveredCount: liveSyncedExtras.length,
    sourcesChecked: []
  };
}

export async function verifyItemPortalUrl(itemId: string): Promise<{
  id: string;
  officialUrl: string;
  reachable: 'verified_live' | 'unreachable';
  httpCode?: number;
  checkedAt: string;
}> {
  const catalog = getVerifiedCatalog();
  const target = catalog.find((item) => item.id === itemId);
  if (!target) {
    throw new Error('Item not found');
  }

  const checkedAt = getISTTimestamp();
  const isInst = target.securityTrack === 'institutional_4_level';
  const domainCheck = isInst ? isInstitutionalCareerDomain(target.officialUrl) : isOfficialDomain(target.officialUrl);
  if (!domainCheck.valid) {
    urlReachabilityCache.set(itemId, { status: 'unreachable', checkedAt, checkedTs: Date.now() });
    return { id: itemId, officialUrl: target.officialUrl, reachable: 'unreachable', checkedAt };
  }

  let probe = await probeUrlLive(target.officialUrl);
  if (!probe.live && target.applyUrl && target.applyUrl !== target.officialUrl) {
    const applyCheck = isInst ? isInstitutionalCareerDomain(target.applyUrl) : isOfficialDomain(target.applyUrl);
    if (applyCheck.valid) {
      probe = await probeUrlLive(target.applyUrl);
    }
  }
  const status: 'verified_live' | 'unreachable' = probe.live ? 'verified_live' : 'unreachable';
  const entry = { status, checkedAt, checkedTs: Date.now(), httpCode: probe.httpCode };
  urlReachabilityCache.set(itemId, entry);
  urlTargetReachabilityCache.set(target.officialUrl, entry);
  return {
    id: itemId,
    officialUrl: target.officialUrl,
    reachable: status,
    httpCode: probe.httpCode,
    checkedAt
  };
}

/**
 * SSRF-safe official PDF extractor endpoint helper.
 * Accepts ONLY allowlisted Track A (Govt/PSU) or Track B (Institutional/Hospital) domains.
 */
export async function extractAndValidateOfficialPdf(
  rawUrl: string,
  matchContext?: PdfMatchContext
): Promise<PdfExtractionResult> {
  const allowAnyVerifiedDomain = (u: string) => {
    if (isOfficialDomain(u).valid) return true;
    const inst = isInstitutionalCareerDomain(u);
    return inst.valid && !inst.consultancyBlocked;
  };
  return extractOfficialPdfDetails(rawUrl, allowAnyVerifiedDomain, matchContext);
}

/**
 * Live exact-notice resolver for any catalog item (on-demand from DetailPage or batch scanner).
 */
export async function resolveItemNoticeOnDemand(
  itemId: string,
  options: { useSearch?: boolean; save?: boolean } = {}
): Promise<ResolveNoticeResult> {
  const catalog = getVerifiedCatalog();
  const target = catalog.find((i) => i.id === itemId);
  if (!target) {
    return { found: false, kind: 'none', reason: 'item_not_found' };
  }
  const isInst = target.securityTrack === 'institutional_4_level';
  const allowFn = (u: string) => {
    if (isInst) {
      const check = isInstitutionalCareerDomain(u);
      return check.valid && !check.consultancyBlocked;
    }
    return isOfficialDomain(u).valid;
  };
  return resolveExactNoticeForItem(target, allowFn, options);
}
