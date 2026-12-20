import { LanguageType, PortalItem } from '../types';

import womenImg from '../assets/images/yojana_women_welfare_1797533713891.jpg';
import kisanImg from '../assets/images/sector_pure_agriculture_1797684583848.jpg';
import educationImg from '../assets/images/yojana_student_education_1797533714083.jpg';
import solarImg from '../assets/images/yojana_solar_housing_1797533714872.jpg';
import healthImg from '../assets/images/yojana_health_clinic_1797533715545.jpg';
import artisanImg from '../assets/images/yojana_artisan_skill_1797533716220.jpg';
import railwayImg from '../assets/images/yojana_railway_train_1797534299552.jpg';
import welfareImg from '../assets/images/yojana_citizen_welfare_1797534301472.jpg';
import businessImg from '../assets/images/yojana_business_mudra_1797534302051.jpg';
import housingImg from '../assets/images/yojana_awas_home_1797534303284.jpg';

import itTechImg from '../assets/images/sector_it_tech_office_1797683003283.jpg';
import bankingImg from '../assets/images/sector_banking_finance_1797683002543.jpg';
import defenceImg from '../assets/images/sector_defence_police_1797683004973.jpg';
import pharmaImg from '../assets/images/sector_pharma_diagnostics_1797683004808.jpg';
import manufacturingImg from '../assets/images/sector_manufacturing_auto_1797683064054.jpg';
import aviationImg from '../assets/images/sector_aviation_hospitality_1797683065001.jpg';
import judiciaryImg from '../assets/images/sector_judiciary_govt_1797683067117.jpg';
import examImg from '../assets/images/sector_exam_admit_card_1797683064237.jpg';
import logisticsImg from '../assets/images/sector_logistics_retail_1797683064892.jpg';

type VisualKey =
  | 'it'
  | 'banking'
  | 'defence'
  | 'pharma'
  | 'health'
  | 'manufacturing'
  | 'aviation'
  | 'judiciary'
  | 'exam'
  | 'logistics'
  | 'railway'
  | 'kisan'
  | 'solar'
  | 'housing'
  | 'women'
  | 'education'
  | 'artisan'
  | 'business'
  | 'welfare';

const IMAGE_MAP: Record<VisualKey, string> = {
  it: itTechImg,
  banking: bankingImg,
  defence: defenceImg,
  pharma: pharmaImg,
  health: healthImg,
  manufacturing: manufacturingImg,
  aviation: aviationImg,
  judiciary: judiciaryImg,
  exam: examImg,
  logistics: logisticsImg,
  railway: railwayImg,
  kisan: kisanImg,
  solar: solarImg,
  housing: housingImg,
  women: womenImg,
  education: educationImg,
  artisan: artisanImg,
  business: businessImg,
  welfare: welfareImg
};

function mapSectorTheme(theme: PortalItem['sectorTheme']): VisualKey {
  switch (theme) {
    case 'women': return 'women';
    case 'kisan': return 'kisan';
    case 'education': return 'education';
    case 'solar': return 'solar';
    case 'housing': return 'housing';
    case 'artisan': return 'artisan';
    case 'enterprise': return 'business';
    case 'health': return 'health';
    case 'railway': return 'railway';
    case 'welfare':
    default:
      return 'welfare';
  }
}

function detectVisualKey(item: PortalItem): VisualKey {
  const titleEn = item.title.en.toLowerCase();
  const haystack = `${item.sector} ${item.organization.en} ${item.title.en}`.toLowerCase();

  // 1. YOJANA: Strictly honor the scheme's authentic theme so words like "Labh", "Labour",
  // "Training", "Empowerment", or "Annadata" NEVER show a factory/lab/IT/railway photo!
  if (item.category === 'yojna') {
    if (/\b(lado|ladli|lakhpati|mahila|lakshmi|kanya|subhadra|beti|matru|nari|widow|sukanya|ujjwala|aama|bahini|pyari behna|silai|kamal yojana)\b/.test(titleEn)) {
      return 'women';
    }
    if (/\b(kisan|fasal|crop|agri|krishi|annadata|fisheries|dairy|pashu|tractor|mandi|pmfby)\b/.test(titleEn)) {
      return 'kisan';
    }
    if (/\b(awas|pmay|housing|home|house|flat|plot|gruha jyothi)\b/.test(titleEn) && !/\b(lakshmi|mahila)\b/.test(titleEn)) {
      return 'housing';
    }
    if (/\b(surya ghar|solar|rooftop|bijli|muft bijli)\b/.test(titleEn)) {
      return 'solar';
    }
    if (/\b(ayushman|arogya|health|chirayu|medical|hospital|jan aushadhi|jeevan)\b/.test(titleEn)) {
      return 'health';
    }
    if (/\b(vishwakarma|skill india|pmkvy|kaushal|artisan|craft|handloom|khadi|karigar|weaver|apprenticeship)\b/.test(titleEn)) {
      return 'artisan';
    }
    if (/\b(mudra|svanidhi|udyam|msme|startup|stand.?up|loan|business)\b/.test(titleEn)) {
      return 'business';
    }
    if (/\b(pension|atal pension|apy|nps|e-?shram|ration|food|deepam|lpg|myscheme)\b/.test(titleEn)) {
      return 'welfare';
    }
    if (/\b(scholarship|student|credit card|laptop|tablet|digilocker|vidya|saraswati|kanyashree)\b/.test(titleEn)) {
      return 'education';
    }
    return mapSectorTheme(item.sectorTheme);
  }

  // 2. ADMISSION & SCHOLARSHIP: Clean education/medical/law matching
  if (item.category === 'admission' || item.category === 'scholarship') {
    if (/\b(neet|aiims|mbbs|medical|nursing|mcc|inicet|pharmacy|ayush)\b/.test(haystack)) {
      return 'health';
    }
    if (/\b(clat|law|nlu|judiciar)\b/.test(haystack)) {
      return 'judiciary';
    }
    if (/\b(nda|afcat|sainik|defence)\b/.test(haystack)) {
      return 'defence';
    }
    return 'education';
  }

  // 3. EXAM LIFECYCLE PAGES: Clear exam/sector matching with strict word boundaries
  if (
    item.category === 'admit-card' ||
    item.category === 'result' ||
    item.category === 'answer-key' ||
    item.category === 'syllabus'
  ) {
    if (/\b(police|army|navy|air force|defence|defense|bsf|crpf|cisf|ssb|nda|cds|afcat|agniveer|coast guard|itbp|capf)\b/.test(haystack)) {
      return 'defence';
    }
    if (/\b(railway|rrb|rrc|irctc|metro|dmrc|nmrc)\b/.test(haystack)) return 'railway';
    if (/\b(bank|banking|ibps|sbi|rbi|nabard|sebi|sidbi|lic|niacl|nicl|insurance)\b/.test(haystack)) return 'banking';
    if (/\b(aiims|neet|norcet|nhm|nursing|medical|esic|pgimer|jipmer|mcc)\b/.test(haystack)) return 'health';
    if (/\b(high court|supreme court|judiciar|district court|pcs-j|civil judge)\b/.test(haystack)) {
      return item.category === 'admit-card' ? 'exam' : 'judiciary';
    }
    return 'exam';
  }

  if (item.category === 'samvida-admit-card') {
    if (/\b(nhm|hospital|nurse|nursing|cho|anm|gnm|medical|aiims|health|kgmu|dmho|dhs|medanta|tmc|jipmer|echs)\b/.test(haystack)) {
      return 'health';
    }
    return 'exam';
  }

  // 4. JOBS (Permanent, Samvida, Private): Strict word-boundary sector matching
  if (/\b(pharma|pharmaceutical|diagnostic|diagnostics|pathology|diagnostics lab|clinical lab|dr\.?\s*lal|metropolis|thyrocare|cipla|sun pharma|dr\.?\s*reddy|lupin|biocon|aurobindo|zydus|glenmark|torrent pharma|serum institute|apollo pharmacy|mankind|alkem|intas)\b/.test(haystack)) {
    return 'pharma';
  }
  if (/\b(hospital|hospitals|medical|health|healthcare|aiims|nhm|ayush|clinic|nursing|nurse|mbbs|doctor|esic|pgimer|jipmer|medanta|fortis|max health|max healthcare|manipal|narayana|aster|kims|care hospital|yashoda|shalby|amrita|cmc vellore|tata memorial|sgpgi|kgmu|rml|safdarjung|apollo hospital)\b/.test(haystack)) {
    return 'health';
  }
  if (/\b(indian army|indian navy|air force|defence|defense|drdo|hal|bel|bdl|bsf|crpf|cisf|itbp|ssb|nsg|coast guard|police|constable|sub.?inspector|agniveer|nda|cds|afcat|capf|ordnance|mazagon|cochin shipyard|garden reach|fire service|home guard)\b/.test(haystack)) {
    return 'defence';
  }
  if (/\b(railway|railways|rrb|rrc|irctc|dfccil|rvnl|irfc|metro|dmrc|nmrc|mmrda|bmrcl|cmrl|kmrl|lmrc|upmrc|loco pilot|indian rail)\b/.test(haystack)) {
    return 'railway';
  }
  if (/\b(airport|aviation|airline|airlines|indigo|air india|spicejet|akasa|vistara|gmr|aai|hospitality|hotel|hotels|taj hotels|oberoi|itc hotels|marriott|hyatt|lemon tree|cabin crew|ground staff)\b/.test(haystack)) {
    return 'aviation';
  }
  if (/\b(logistics|warehouse|supply chain|e-?commerce|amazon|flipkart|meesho|nykaa|myntra|delhivery|blue dart|dhl|fedex|dtdc|shiprocket|blinkit|zepto|swiggy|zomato|bigbasket|reliance retail|dmart|trent|titan|shoppers stop|aditya birla fashion|retail|fulfillment|courier)\b/.test(haystack)) {
    return 'logistics';
  }
  if (/\b(software|it services|it &|information technology|cloud|cybersecurity|cyber|data science|developer|tcs|tata consultancy|infosys|wipro|hcl|hcltech|tech mahindra|ltimindtree|cognizant|accenture|capgemini|ibm|oracle|microsoft|google|adobe|salesforce|cisco|sap|zoho|freshworks|razorpay|paytm|phonepe|cred|intel|qualcomm|nvidia|amd|dell|hp inc|siemens healthineers|telecom|jio|airtel|vodafone|bsnl|cdot|nic|cdac|stpi|nielit|persistent|coforge|mphasis|hexaware|birlasoft|zensar|kpit|tata elxsi|cyient|sonata)\b/.test(haystack)) {
    return 'it';
  }
  if (/\b(bank|banking|finance|financial|fintech|insurance|sbi|rbi|ibps|nabard|sebi|sidbi|exim|hdfc|icici|axis bank|kotak|indusind|yes bank|idfc|federal bank|bandhan|bajaj finserv|mahindra finance|cholamandalam|shriram|lic|gic|niacl|nicl|uiic|oicl|epfo|audit|cag|pfrda|irdai|chartered|deloitte|pwc|ey|kpmg|genpact|wns|exl)\b/.test(haystack)) {
    return 'banking';
  }
  if (/\b(manufacturing|automobile|automotive|electric vehicle|steel|oil india|indian oil|petrol|natural gas|thermal power|hydro power|nuclear power|coal india|mining|cement|chemical|l&t|larsen|tata motors|tata steel|tata power|mahindra & mahindra|maruti|hyundai|hero moto|bajaj auto|tvs motor|ashok leyland|eicher|bosch|siemens|abb|schneider|honeywell|cummins|thermax|havells|polycab|bhel|ntpc|ongc|iocl|bpcl|hpcl|gail|sail|powergrid|pgcil|nhpc|npcil|nlc|nmdc|nalco|vedanta|jsw|ultratech|ambuja|asian paints|pidilite|hindustan unilever|hul|nestle|britannia|dabur|marico|godrej|hindalco|jindal|adani|bharat forge|tube investments|voltas|bluestar|crompton|suzuki|kia|toyota|honda|ford|skoda|renault|tvs)\b/.test(haystack)) {
    return 'manufacturing';
  }
  if (/\b(supreme court|high court|district court|judiciary|judicial|advocate|civil judge|secretariat|vidhan sabha|lok sabha|rajya sabha|parliament|psc|upsc|ssc|election commission|collectorate|revenue|patwari|lekhpal|ias|ips|irs|ifs|civil services|municipality|nagar nigam)\b/.test(haystack)) {
    return 'judiciary';
  }
  if (/\b(solar rooftop|pm surya ghar|surya ghar)\b/.test(haystack)) {
    return 'solar';
  }
  if (/\b(electricity|discom|power board|atomic energy|nuclear|wind power|hydro power|thermal power)\b/.test(haystack)) {
    return 'manufacturing';
  }
  if (/\b(kisan|agriculture|agri|farming|crop|fisheries|dairy|horticulture|animal husbandry)\b/.test(haystack)) {
    return 'kisan';
  }
  if (/\b(teacher|teaching|faculty|professor|school|university|college|education|tgt|pgt|prt|ctet|tet|kvs|nvs|emrs|byju|unacademy|physicswallah)\b/.test(haystack)) {
    return 'education';
  }

  return mapSectorTheme(item.sectorTheme);
}

export function getSmartCardImage(item: PortalItem): string {
  const key = detectVisualKey(item);
  return IMAGE_MAP[key];
}

const KNOWN_MONOGRAMS: Array<{ match: RegExp; code: string; bg: string }> = [
  { match: /\btcs\b|tata consultancy/i, code: 'TCS', bg: 'bg-sky-700' },
  { match: /\binfosys\b/i, code: 'INFY', bg: 'bg-blue-700' },
  { match: /\bwipro\b/i, code: 'WIPRO', bg: 'bg-indigo-700' },
  { match: /\bhcl\b/i, code: 'HCL', bg: 'bg-blue-600' },
  { match: /tech mahindra/i, code: 'TECHM', bg: 'bg-rose-700' },
  { match: /\bltimindtree\b/i, code: 'LTIM', bg: 'bg-indigo-600' },
  { match: /\baccenture\b/i, code: 'ACCN', bg: 'bg-purple-700' },
  { match: /\bcognizant\b/i, code: 'CTS', bg: 'bg-blue-800' },
  { match: /\bcapgemini\b/i, code: 'CAPG', bg: 'bg-sky-600' },
  { match: /\bintel\b/i, code: 'INTL', bg: 'bg-sky-600' },
  { match: /\bhdfc\b/i, code: 'HDFC', bg: 'bg-red-700' },
  { match: /\bicici\b/i, code: 'ICICI', bg: 'bg-orange-600' },
  { match: /\baxis bank\b/i, code: 'AXIS', bg: 'bg-rose-800' },
  { match: /\bkotak\b/i, code: 'KOTAK', bg: 'bg-red-600' },
  { match: /\bindusind\b/i, code: 'INDB', bg: 'bg-red-800' },
  { match: /\bsbi\b|state bank of india/i, code: 'SBI', bg: 'bg-blue-700' },
  { match: /\brbi\b|reserve bank/i, code: 'RBI', bg: 'bg-amber-700' },
  { match: /\bibps\b/i, code: 'IBPS', bg: 'bg-sky-800' },
  { match: /\bnabard\b/i, code: 'NABRD', bg: 'bg-emerald-700' },
  { match: /\bsebi\b/i, code: 'SEBI', bg: 'bg-blue-900' },
  { match: /\blic\b/i, code: 'LIC', bg: 'bg-amber-600' },
  { match: /\bnicl\b|national insurance/i, code: 'NICL', bg: 'bg-sky-700' },
  { match: /\bssc\b|staff selection/i, code: 'SSC', bg: 'bg-slate-800' },
  { match: /\bupsc\b|union public service/i, code: 'UPSC', bg: 'bg-indigo-800' },
  { match: /\brrb\b|\brrc\b|railway recruitment/i, code: 'RRB', bg: 'bg-orange-700' },
  { match: /\baiims\b/i, code: 'AIIMS', bg: 'bg-teal-700' },
  { match: /\bnhm\b|national health mission/i, code: 'NHM', bg: 'bg-emerald-700' },
  { match: /\besic\b/i, code: 'ESIC', bg: 'bg-cyan-700' },
  { match: /\bdrdo\b/i, code: 'DRDO', bg: 'bg-slate-700' },
  { match: /\bisro\b/i, code: 'ISRO', bg: 'bg-sky-700' },
  { match: /\bbarc\b/i, code: 'BARC', bg: 'bg-blue-800' },
  { match: /\bntpc\b/i, code: 'NTPC', bg: 'bg-blue-700' },
  { match: /\bongc\b/i, code: 'ONGC', bg: 'bg-red-700' },
  { match: /\biocl\b|indian oil/i, code: 'IOCL', bg: 'bg-orange-600' },
  { match: /\bbhel\b/i, code: 'BHEL', bg: 'bg-sky-800' },
  { match: /\bsail\b/i, code: 'SAIL', bg: 'bg-blue-800' },
  { match: /\bgail\b/i, code: 'GAIL', bg: 'bg-amber-600' },
  { match: /\bbpcl\b/i, code: 'BPCL', bg: 'bg-yellow-600' },
  { match: /\bhpcl\b/i, code: 'HPCL', bg: 'bg-blue-700' },
  { match: /\bpowergrid\b|\bpgcil\b/i, code: 'PGCIL', bg: 'bg-indigo-700' },
  { match: /indian army|agniveer army/i, code: 'ARMY', bg: 'bg-green-800' },
  { match: /indian navy/i, code: 'NAVY', bg: 'bg-blue-900' },
  { match: /air force|\biaf\b|\bafcat\b/i, code: 'IAF', bg: 'bg-sky-800' },
  { match: /\bbsf\b/i, code: 'BSF', bg: 'bg-green-800' },
  { match: /\bcrpf\b/i, code: 'CRPF', bg: 'bg-emerald-900' },
  { match: /\bcisf\b/i, code: 'CISF', bg: 'bg-slate-800' },
  { match: /\bnta\b|national testing/i, code: 'NTA', bg: 'bg-indigo-700' },
  { match: /\bl&t\b|larsen/i, code: 'L&T', bg: 'bg-blue-800' },
  { match: /tata motors/i, code: 'TATA', bg: 'bg-blue-700' },
  { match: /tata steel/i, code: 'TATA', bg: 'bg-slate-800' },
  { match: /reliance|jio\b/i, code: 'JIO', bg: 'bg-blue-700' },
  { match: /airtel/i, code: 'ARTL', bg: 'bg-red-600' },
  { match: /maruti/i, code: 'MSIL', bg: 'bg-blue-800' },
  { match: /mahindra/i, code: 'M&M', bg: 'bg-red-700' },
  { match: /apollo/i, code: 'APLO', bg: 'bg-teal-700' },
  { match: /fortis/i, code: 'FRTS', bg: 'bg-emerald-700' },
  { match: /medanta/i, code: 'MDNT', bg: 'bg-rose-700' },
  { match: /max health/i, code: 'MAX', bg: 'bg-sky-700' },
  { match: /cipla/i, code: 'CIPLA', bg: 'bg-teal-800' },
  { match: /sun pharma/i, code: 'SUNP', bg: 'bg-orange-600' },
  { match: /amazon/i, code: 'AMZN', bg: 'bg-slate-800' },
  { match: /flipkart/i, code: 'FLKP', bg: 'bg-blue-600' },
  { match: /zomato/i, code: 'ZMTO', bg: 'bg-rose-600' },
  { match: /swiggy/i, code: 'SWGY', bg: 'bg-orange-500' },
  { match: /indigo/i, code: '6E', bg: 'bg-indigo-700' },
  { match: /air india/i, code: 'AI', bg: 'bg-red-700' },
  { match: /\buppsc\b/i, code: 'UPPSC', bg: 'bg-amber-800' },
  { match: /\bupsssc\b/i, code: 'UPSSC', bg: 'bg-amber-700' },
  { match: /\bbpsc\b/i, code: 'BPSC', bg: 'bg-orange-800' },
  { match: /\bbssc\b/i, code: 'BSSC', bg: 'bg-orange-700' },
  { match: /\bmpsc\b/i, code: 'MPSC', bg: 'bg-indigo-800' },
  { match: /\brpsc\b/i, code: 'RPSC', bg: 'bg-rose-800' },
  { match: /\bdsssb\b/i, code: 'DSSSB', bg: 'bg-slate-700' },
  { match: /\bctet\b/i, code: 'CTET', bg: 'bg-indigo-700' },
  { match: /\bkvs\b/i, code: 'KVS', bg: 'bg-blue-700' },
  { match: /\bnvs\b/i, code: 'NVS', bg: 'bg-sky-700' },
  { match: /\bcbse\b/i, code: 'CBSE', bg: 'bg-indigo-700' },
  { match: /\bkgmu\b/i, code: 'KGMU', bg: 'bg-teal-700' },
  { match: /india post|\bgds\b/i, code: 'POST', bg: 'bg-red-700' },
  { match: /\bdmrc\b/i, code: 'DMRC', bg: 'bg-rose-700' },
  { match: /\bhkrn\b/i, code: 'HKRN', bg: 'bg-emerald-700' },
  { match: /\bbecil\b/i, code: 'BECIL', bg: 'bg-sky-700' },
  { match: /\bshsb\b|bihar swasthya/i, code: 'SHSB', bg: 'bg-teal-700' }
];

const FALLBACK_COLORS = [
  'bg-sky-700',
  'bg-emerald-700',
  'bg-indigo-700',
  'bg-teal-700',
  'bg-amber-700',
  'bg-blue-700',
  'bg-rose-700',
  'bg-slate-700'
];

const STOP_WORDS = new Set([
  'ministry',
  'of',
  'department',
  'government',
  'govt',
  'india',
  'indian',
  'state',
  'board',
  'commission',
  'authority',
  'council',
  'directorate',
  'office',
  'the',
  'and',
  'for',
  'limited',
  'ltd',
  'pvt',
  'private',
  'public',
  'corporation',
  'corp',
  'national'
]);

export function getOrgMonogram(item: PortalItem): { code: string; bgClass: string } {
  const source = `${item.organization.en} ${item.title.en}`;
  for (const entry of KNOWN_MONOGRAMS) {
    if (entry.match.test(source)) {
      return { code: entry.code, bgClass: entry.bg };
    }
  }

  const paren = item.organization.en.match(/\(([A-Z]{2,5})\)/);
  let code = paren ? paren[1] : '';

  if (!code) {
    const words = item.organization.en
      .replace(/[^a-zA-Z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length > 0 && !STOP_WORDS.has(w.toLowerCase()));
    if (words.length >= 2) {
      code = words
        .slice(0, 4)
        .map((w) => w[0].toUpperCase())
        .join('');
    } else if (words.length === 1) {
      code = words[0].slice(0, 4).toUpperCase();
    } else {
      code = item.sector.slice(0, 3).toUpperCase();
    }
  }

  let hash = 0;
  for (let i = 0; i < item.id.length; i++) {
    hash = (hash * 31 + item.id.charCodeAt(i)) >>> 0;
  }
  const bgClass = FALLBACK_COLORS[hash % FALLBACK_COLORS.length];

  return { code: code.slice(0, 5), bgClass };
}

export function getSectorChipLabel(item: PortalItem, lang: LanguageType): string {
  const key = detectVisualKey(item);
  const labels: Record<VisualKey, { en: string; hi: string }> = {
    it: { en: 'IT & Tech', hi: 'आईटी व टेक' },
    banking: { en: 'Banking', hi: 'बैंकिंग' },
    defence: { en: 'Defence & Police', hi: 'रक्षा व पुलिस' },
    pharma: { en: 'Pharma & Labs', hi: 'फार्मा व लैब' },
    health: { en: 'Hospital & Health', hi: 'अस्पताल व स्वास्थ्य' },
    manufacturing: { en: 'Auto & Industry', hi: 'उद्योग व ऑटो' },
    aviation: { en: 'Aviation & Hotels', hi: 'विमानन व होटल' },
    judiciary: { en: 'Court & Govt', hi: 'न्यायालय व शासन' },
    exam: { en: 'Exam Portal', hi: 'परीक्षा पोर्टल' },
    logistics: { en: 'Logistics & Retail', hi: 'लॉजिस्टिक्स व रिटेल' },
    railway: { en: 'Railways & Metro', hi: 'रेलवे व मेट्रो' },
    kisan: { en: 'Agriculture', hi: 'कृषि व किसान' },
    solar: { en: 'Solar & Energy', hi: 'सौर ऊर्जा' },
    housing: { en: 'Housing', hi: 'आवास' },
    women: { en: 'Women Welfare', hi: 'महिला कल्याण' },
    education: { en: 'Education', hi: 'शिक्षा' },
    artisan: { en: 'Skill & Artisan', hi: 'कौशल व कारीगर' },
    business: { en: 'Business & Loan', hi: 'व्यापार व ऋण' },
    welfare: { en: 'Citizen Welfare', hi: 'जन कल्याण' }
  };
  return lang === 'en' ? labels[key].en : labels[key].hi;
}
