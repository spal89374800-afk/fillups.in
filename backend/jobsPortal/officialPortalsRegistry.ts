import { CategoryType } from '../../frontend/jobsPortal/src/types';

export interface WatchlistPortalEntry {
  id: string;
  name: string;
  nameHi: string;
  keywords: string[];
  state: string;
  stateSlug: string;
  kind: 'samvida' | 'permanent' | 'admit_result' | 'scholarship' | 'admission';
  defaultCategory: CategoryType;
  domain: string;
  officialUrl: string;
  directApplyUrl: string;
  otrUrl: string;
}

/**
 * Comprehensive Pre-Registered Watchlist of Official Central & All-State / UT Portals:
 * - Central Commissions & Recruitment Boards (UPSC, SSC, RRB, IBPS, SBI, RBI, Defence, India Post, NTA, ESIC, EPFO)
 * - Central PSUs, Metros, Research & Apprenticeships (NAPS, NATS, NCS, BECIL, IOCL, GAIL, ONGC, NTPC, BHEL, SAIL, CIL, NHPC, RITES, IRCON, DMRC, C-DAC, ICMR, CSIR, ICAR, AIIMS, IIT, NIT)
 * - All 28 States + 8 Union Territories:
 *   1) State Samvida / Outsourcing / NHM / Health / Rojgar Nigam / Sewayojan Portals
 *   2) State Public Service Commissions (PSCs) & Subordinate Selection Boards (SSSC / Police / Teacher / PEB)
 *   3) Supreme Court & State High Courts
 */
export const OFFICIAL_PORTAL_WATCHLIST: WatchlistPortalEntry[] = [
  // =========================================================================
  // 1. ALL-INDIA CENTRAL GOVT BOARDS, RAILWAYS, BANKING, DEFENCE & PSUs
  // =========================================================================
  {
    id: 'central-upsc',
    name: 'Union Public Service Commission (UPSC)',
    nameHi: 'संघ लोक सेवा आयोग (UPSC)',
    keywords: ['upsc', 'ias', 'ips', 'ifs', 'nda', 'cds', 'capf', 'ese', 'cms', 'otr upsc'],
    state: 'All India (Central)',
    stateSlug: 'all-india',
    kind: 'permanent',
    defaultCategory: 'permanent',
    domain: 'upsconline.nic.in',
    officialUrl: 'https://upsc.gov.in',
    directApplyUrl: 'https://upsconline.nic.in',
    otrUrl: 'https://upsconline.gov.in/'
  },
  {
    id: 'central-ssc',
    name: 'Staff Selection Commission (SSC)',
    nameHi: 'कर्मचारी चयन आयोग (SSC)',
    keywords: ['ssc', 'cgl', 'chsl', 'mts', 'ssc gd', 'cpo', 'stenographer', 'selection post'],
    state: 'All India (Central)',
    stateSlug: 'all-india',
    kind: 'permanent',
    defaultCategory: 'permanent',
    domain: 'ssc.gov.in',
    officialUrl: 'https://ssc.gov.in',
    directApplyUrl: 'https://ssc.gov.in/candidate-portal/',
    otrUrl: 'https://ssc.gov.in/candidate-portal/one-time-registration/home-page'
  },
  {
    id: 'central-rrb',
    name: 'Railway Recruitment Board (RRB)',
    nameHi: 'रेलवे भर्ती बोर्ड (RRB)',
    keywords: ['rrb', 'rrc', 'railway', 'ntpc rrb', 'alp', 'technician', 'group d', 'rpf'],
    state: 'All India (Central)',
    stateSlug: 'all-india',
    kind: 'permanent',
    defaultCategory: 'permanent',
    domain: 'rrbcdg.gov.in',
    officialUrl: 'https://indianrailways.gov.in',
    directApplyUrl: 'https://www.rrbcdg.gov.in/',
    otrUrl: 'https://indianrailways.gov.in/'
  },
  {
    id: 'central-ibps',
    name: 'Institute of Banking Personnel Selection (IBPS)',
    nameHi: 'बैंकिंग कार्मिक चयन संस्थान (IBPS)',
    keywords: ['ibps', 'ibps po', 'ibps clerk', 'ibps rrb', 'ibps so'],
    state: 'All India (Central)',
    stateSlug: 'all-india',
    kind: 'permanent',
    defaultCategory: 'permanent',
    domain: 'ibps.in',
    officialUrl: 'https://www.ibps.in',
    directApplyUrl: 'https://www.ibps.in',
    otrUrl: 'https://www.ibps.in'
  },
  {
    id: 'central-sbi',
    name: 'State Bank of India (SBI Careers)',
    nameHi: 'भारतीय स्टेट बैंक (SBI)',
    keywords: ['sbi', 'sbi po', 'sbi clerk', 'sbi cbo', 'sbi so', 'sbi apprentice'],
    state: 'All India (Central)',
    stateSlug: 'all-india',
    kind: 'permanent',
    defaultCategory: 'permanent',
    domain: 'sbi.bank.in',
    officialUrl: 'https://sbi.bank.in',
    directApplyUrl: 'https://sbi.bank.in/web/careers/current-openings',
    otrUrl: 'https://sbi.bank.in/web/careers/current-openings'
  },
  {
    id: 'central-rbi',
    name: 'Reserve Bank of India (RBI Opportunities)',
    nameHi: 'भारतीय रिज़र्व बैंक (RBI)',
    keywords: ['rbi', 'rbi grade b', 'rbi assistant', 'reserve bank'],
    state: 'All India (Central)',
    stateSlug: 'all-india',
    kind: 'permanent',
    defaultCategory: 'permanent',
    domain: 'rbi.org.in',
    officialUrl: 'https://opportunities.rbi.org.in',
    directApplyUrl: 'https://opportunities.rbi.org.in/Scripts/vacancies.aspx',
    otrUrl: 'https://opportunities.rbi.org.in/Scripts/vacancies.aspx'
  },
  {
    id: 'central-nabard',
    name: 'NABARD Career Portal',
    nameHi: 'नाबार्ड (NABARD)',
    keywords: ['nabard'],
    state: 'All India (Central)',
    stateSlug: 'all-india',
    kind: 'permanent',
    defaultCategory: 'permanent',
    domain: 'nabard.org',
    officialUrl: 'https://www.nabard.org',
    directApplyUrl: 'https://www.nabard.org/careers.aspx',
    otrUrl: 'https://www.nabard.org/careers.aspx'
  },
  {
    id: 'central-sebi',
    name: 'SEBI Careers Portal',
    nameHi: 'सेबी (SEBI)',
    keywords: ['sebi', 'sebi grade a'],
    state: 'All India (Central)',
    stateSlug: 'all-india',
    kind: 'permanent',
    defaultCategory: 'permanent',
    domain: 'sebi.gov.in',
    officialUrl: 'https://www.sebi.gov.in',
    directApplyUrl: 'https://www.sebi.gov.in/sebiweb/about/AboutAction.do?doVacancies=yes',
    otrUrl: 'https://www.sebi.gov.in/sebiweb/about/AboutAction.do?doVacancies=yes'
  },
  {
    id: 'central-lic',
    name: 'Life Insurance Corporation (LIC Careers)',
    nameHi: 'भारतीय जीवन बीमा निगम (LIC)',
    keywords: ['lic', 'lic aao', 'lic ado', 'lic hfl'],
    state: 'All India (Central)',
    stateSlug: 'all-india',
    kind: 'permanent',
    defaultCategory: 'permanent',
    domain: 'licindia.in',
    officialUrl: 'https://licindia.in',
    directApplyUrl: 'https://licindia.in/en/web/guest/careers',
    otrUrl: 'https://licindia.in/en/web/guest/careers'
  },
  {
    id: 'central-indiapost',
    name: 'India Post GDS Online Portal',
    nameHi: 'भारतीय डाक (GDS) भर्ती पोर्टल',
    keywords: ['india post', 'gds', 'gramin dak sevak', 'post office'],
    state: 'All India (Central)',
    stateSlug: 'all-india',
    kind: 'permanent',
    defaultCategory: 'permanent',
    domain: 'indiapostgdsonline.gov.in',
    officialUrl: 'https://indiapostgdsonline.gov.in',
    directApplyUrl: 'https://indiapostgdsonline.gov.in',
    otrUrl: 'https://indiapostgdsonline.gov.in'
  },
  {
    id: 'central-army',
    name: 'Join Indian Army (Agniveer & Officer)',
    nameHi: 'भारतीय थल सेना भर्ती पोर्टल',
    keywords: ['indian army', 'agniveer army', 'joinindianarmy', 'tgc', 'tes'],
    state: 'All India (Central)',
    stateSlug: 'all-india',
    kind: 'permanent',
    defaultCategory: 'permanent',
    domain: 'joinindianarmy.nic.in',
    officialUrl: 'https://joinindianarmy.nic.in',
    directApplyUrl: 'https://joinindianarmy.nic.in/Authentication.aspx',
    otrUrl: 'https://joinindianarmy.nic.in/Authentication.aspx'
  },
  {
    id: 'central-navy',
    name: 'Join Indian Navy',
    nameHi: 'भारतीय नौसेना भर्ती पोर्टल',
    keywords: ['indian navy', 'agniveer navy', 'joinindiannavy', 'incet'],
    state: 'All India (Central)',
    stateSlug: 'all-india',
    kind: 'permanent',
    defaultCategory: 'permanent',
    domain: 'joinindiannavy.gov.in',
    officialUrl: 'https://www.joinindiannavy.gov.in',
    directApplyUrl: 'https://www.joinindiannavy.gov.in/en/account/account/state',
    otrUrl: 'https://www.joinindiannavy.gov.in/en/account/account/register'
  },
  {
    id: 'central-iaf',
    name: 'Indian Air Force (Agnipath Vayu / AFCAT)',
    nameHi: 'भारतीय वायु सेना (Agnipath / AFCAT)',
    keywords: ['air force', 'agniveer vayu', 'afcat', 'iaf'],
    state: 'All India (Central)',
    stateSlug: 'all-india',
    kind: 'permanent',
    defaultCategory: 'permanent',
    domain: 'agnipathvayu.cdac.in',
    officialUrl: 'https://agnipathvayu.cdac.in',
    directApplyUrl: 'https://agnipathvayu.cdac.in/avreg/candidate/login',
    otrUrl: 'https://agnipathvayu.cdac.in/avreg/candidate/register'
  },
  {
    id: 'central-coastguard',
    name: 'Indian Coast Guard Recruitment',
    nameHi: 'भारतीय तटरक्षक बल भर्ती',
    keywords: ['coast guard', 'navik', 'yantrik', 'icg'],
    state: 'All India (Central)',
    stateSlug: 'all-india',
    kind: 'permanent',
    defaultCategory: 'permanent',
    domain: 'joinindiancoastguard.cdac.in',
    officialUrl: 'https://joinindiancoastguard.cdac.in',
    directApplyUrl: 'https://cgept.cdac.in',
    otrUrl: 'https://cgept.cdac.in'
  },
  {
    id: 'central-capf-forces',
    name: 'BSF & SSB Direct Recruitment Portals',
    nameHi: 'BSF व SSB सीधी भर्ती पोर्टल',
    keywords: ['bsf', 'bsf tradesman', 'bsf constable', 'ssb tradesman', 'head constable bsf'],
    state: 'All India (Central)',
    stateSlug: 'all-india',
    kind: 'permanent',
    defaultCategory: 'permanent',
    domain: 'rectt.bsf.gov.in',
    officialUrl: 'https://rectt.bsf.gov.in',
    directApplyUrl: 'https://rectt.bsf.gov.in/auth/login',
    otrUrl: 'https://rectt.bsf.gov.in/registration/basic-details'
  },
  {
    id: 'central-nta',
    name: 'National Testing Agency (NTA / JEE / NEET / CUET / UGC NET)',
    nameHi: 'राष्ट्रीय परीक्षा एजेंसी (NTA)',
    keywords: ['nta', 'cuet', 'jee main', 'neet ug', 'ugc net', 'csir net'],
    state: 'All India (Central)',
    stateSlug: 'all-india',
    kind: 'admit_result',
    defaultCategory: 'admission',
    domain: 'nta.ac.in',
    officialUrl: 'https://nta.ac.in',
    directApplyUrl: 'https://nta.ac.in',
    otrUrl: 'https://nta.ac.in'
  },
  {
    id: 'central-kvs-nvs-emrs',
    name: 'KVS / NVS / EMRS Central Teaching Portals',
    nameHi: 'KVS / NVS / EMRS केंद्रीय शिक्षक भर्ती',
    keywords: ['kvs', 'kendriya vidyalaya', 'nvs', 'navodaya', 'emrs', 'nest'],
    state: 'All India (Central)',
    stateSlug: 'all-india',
    kind: 'permanent',
    defaultCategory: 'permanent',
    domain: 'kvsangathan.nic.in',
    officialUrl: 'https://kvsangathan.nic.in',
    directApplyUrl: 'https://kvsangathan.nic.in/announcement/',
    otrUrl: 'https://kvsangathan.nic.in/announcement/'
  },
  {
    id: 'central-esic-epfo',
    name: 'ESIC & EPFO Recruitment Portals',
    nameHi: 'ESIC व EPFO भर्ती पोर्टल',
    keywords: ['esic', 'epfo', 'imo', 'udc esic', 'sso epfo'],
    state: 'All India (Central)',
    stateSlug: 'all-india',
    kind: 'permanent',
    defaultCategory: 'permanent',
    domain: 'esic.gov.in',
    officialUrl: 'https://www.esic.gov.in',
    directApplyUrl: 'https://www.esic.gov.in/recruitments',
    otrUrl: 'https://www.esic.gov.in/recruitments'
  },
  {
    id: 'central-drdo-isro-barc',
    name: 'DRDO (CEPTAM/RAC), ISRO & BARC Scientific Recruitment',
    nameHi: 'DRDO, ISRO व BARC भर्ती पोर्टल',
    keywords: ['drdo', 'ceptam', 'isro', 'barc', 'dae'],
    state: 'All India (Central)',
    stateSlug: 'all-india',
    kind: 'permanent',
    defaultCategory: 'permanent',
    domain: 'drdo.gov.in',
    officialUrl: 'https://www.drdo.gov.in',
    directApplyUrl: 'https://www.drdo.gov.in/drdo/careers',
    otrUrl: 'https://rac.gov.in'
  },
  {
    id: 'central-aiims',
    name: 'AIIMS Central Exams & NORCET / Contractual Portal',
    nameHi: 'AIIMS दिल्ली एवं समस्त एम्स भर्ती पोर्टल',
    keywords: ['aiims', 'norcet', 'cre aiims', 'ini cet'],
    state: 'All India (Central)',
    stateSlug: 'all-india',
    kind: 'samvida',
    defaultCategory: 'samvida',
    domain: 'aiimsexams.ac.in',
    officialUrl: 'https://www.aiimsexams.ac.in',
    directApplyUrl: 'https://www.aiimsexams.ac.in/info/Recruitments_new.html',
    otrUrl: 'https://www.aiimsexams.ac.in/info/Recruitments_new.html'
  },
  {
    id: 'central-becil',
    name: 'BECIL Government Outsourcing & Samvida Portal',
    nameHi: 'बेसिल (BECIL) केंद्र सरकार संविदा पोर्टल',
    keywords: ['becil', 'broadcast engineering'],
    state: 'All India (Central)',
    stateSlug: 'all-india',
    kind: 'samvida',
    defaultCategory: 'samvida',
    domain: 'becil.com',
    officialUrl: 'https://www.becil.com',
    directApplyUrl: 'https://becilregistration.in/',
    otrUrl: 'https://becilregistration.in/'
  },
  {
    id: 'central-echs',
    name: 'ECHS Defence Polyclinic Contractual Portal',
    nameHi: 'ECHS रक्षा पॉलीक्लिनिक संविदा पोर्टल',
    keywords: ['echs', 'polyclinic'],
    state: 'All India (Central)',
    stateSlug: 'all-india',
    kind: 'samvida',
    defaultCategory: 'samvida',
    domain: 'echs.gov.in',
    officialUrl: 'https://www.echs.gov.in',
    directApplyUrl: 'https://www.echs.gov.in',
    otrUrl: 'https://www.echs.gov.in'
  },
  {
    id: 'central-naps-nats-ncs',
    name: 'NAPS, NATS & National Career Service (NCS) Govt Portals',
    nameHi: 'NAPS, NATS व नेशनल करियर सर्विस (NCS)',
    keywords: ['naps', 'nats', 'apprenticeship', 'ncs', 'apprentice'],
    state: 'All India (Central)',
    stateSlug: 'all-india',
    kind: 'samvida',
    defaultCategory: 'samvida',
    domain: 'apprenticeshipindia.gov.in',
    officialUrl: 'https://www.apprenticeshipindia.gov.in',
    directApplyUrl: 'https://www.apprenticeshipindia.gov.in/candidate-registration',
    otrUrl: 'https://www.apprenticeshipindia.gov.in/candidate-registration'
  },
  {
    id: 'central-psu-maharatna',
    name: 'Central PSU Portals (NTPC, ONGC, IOCL, GAIL, BHEL, SAIL, CIL, PowerGrid, HAL)',
    nameHi: 'केंद्रीय महारत्न PSU भर्ती पोर्टल',
    keywords: ['ntpc', 'ongc', 'iocl', 'gail', 'bhel', 'sail', 'coal india', 'powergrid', 'hal', 'mazagon', 'cochin shipyard', 'bel', 'grse', 'nhpc', 'rites', 'ircon', 'dmrc'],
    state: 'All India (Central)',
    stateSlug: 'all-india',
    kind: 'samvida',
    defaultCategory: 'samvida',
    domain: 'careers.ntpc.co.in',
    officialUrl: 'https://careers.ntpc.co.in',
    directApplyUrl: 'https://careers.ntpc.co.in',
    otrUrl: 'https://careers.ntpc.co.in'
  },
  {
    id: 'central-research-cdac-icmr-csir-icar',
    name: 'C-DAC, ICMR, CSIR & ICAR-IARI/ASRB Contractual & Project Portals',
    nameHi: 'C-DAC, ICMR, CSIR व ICAR परियोजना/संविदा पोर्टल',
    keywords: ['cdac', 'c-dac', 'icmr', 'csir', 'icar', 'iari', 'asrb', 'kvk', 'niper'],
    state: 'All India (Central)',
    stateSlug: 'all-india',
    kind: 'samvida',
    defaultCategory: 'samvida',
    domain: 'cdac.in',
    officialUrl: 'https://www.cdac.in',
    directApplyUrl: 'https://www.cdac.in/',
    otrUrl: 'https://www.cdac.in/'
  },
  // Dedicated CAPF, Teaching, Science, Central Regulatory, PSU & Metro Direct Apply Portals
  {
    id: 'central-crpf',
    name: 'Central Reserve Police Force (CRPF Recruitment)',
    nameHi: 'केंद्रीय रिजर्व पुलिस बल (CRPF भर्ती पोर्टल)',
    keywords: ['crpf', 'crpf tradesman', 'crpf hcm', 'crpf constable', 'crpf asi', 'crpf si'],
    state: 'All India (Central)',
    stateSlug: 'all-india',
    kind: 'permanent',
    defaultCategory: 'permanent',
    domain: 'rect.crpf.gov.in',
    officialUrl: 'https://crpf.gov.in',
    directApplyUrl: 'https://rect.crpf.gov.in',
    otrUrl: 'https://rect.crpf.gov.in'
  },
  {
    id: 'central-cisf',
    name: 'Central Industrial Security Force (CISF Recruitment)',
    nameHi: 'केंद्रीय औद्योगिक सुरक्षा बल (CISF भर्ती पोर्टल)',
    keywords: ['cisf', 'cisf fire', 'cisf fireman', 'cisf tradesman', 'cisf constable', 'cisf hcm', 'cisf asi'],
    state: 'All India (Central)',
    stateSlug: 'all-india',
    kind: 'permanent',
    defaultCategory: 'permanent',
    domain: 'cisfrectt.cisf.gov.in',
    officialUrl: 'https://cisf.gov.in',
    directApplyUrl: 'https://cisfrectt.cisf.gov.in',
    otrUrl: 'https://cisfrectt.cisf.gov.in'
  },
  {
    id: 'central-itbp',
    name: 'Indo-Tibetan Border Police (ITBP Recruitment)',
    nameHi: 'भारत-तिब्बत सीमा पुलिस (ITBP भर्ती पोर्टल)',
    keywords: ['itbp', 'itbpolice', 'itbp constable', 'itbp tradesman', 'itbp si'],
    state: 'All India (Central)',
    stateSlug: 'all-india',
    kind: 'permanent',
    defaultCategory: 'permanent',
    domain: 'recruitment.itbpolice.nic.in',
    officialUrl: 'https://itbpolice.nic.in',
    directApplyUrl: 'https://recruitment.itbpolice.nic.in',
    otrUrl: 'https://recruitment.itbpolice.nic.in'
  },
  {
    id: 'central-assam-rifles',
    name: 'Assam Rifles Direct Recruitment Portal',
    nameHi: 'असम राइफल्स सीधी भर्ती पोर्टल',
    keywords: ['assam rifles', 'assam rifle', 'rifles rally'],
    state: 'All India (Central)',
    stateSlug: 'all-india',
    kind: 'permanent',
    defaultCategory: 'permanent',
    domain: 'assamrifles.gov.in',
    officialUrl: 'https://www.assamrifles.gov.in',
    directApplyUrl: 'https://www.assamrifles.gov.in/onlineapp/Default.aspx',
    otrUrl: 'https://www.assamrifles.gov.in/onlineapp/Default.aspx'
  },
  {
    id: 'central-ctet',
    name: 'Central Teacher Eligibility Test (CTET — CBSE)',
    nameHi: 'केंद्रीय शिक्षक पात्रता परीक्षा (CTET)',
    keywords: ['ctet', 'cbse ctet', 'central teacher eligibility'],
    state: 'All India (Central)',
    stateSlug: 'all-india',
    kind: 'admit_result',
    defaultCategory: 'admission',
    domain: 'ctet.nic.in',
    officialUrl: 'https://ctet.nic.in',
    directApplyUrl: 'https://ctet.nic.in',
    otrUrl: 'https://ctet.nic.in'
  },
  {
    id: 'central-ugc-net',
    name: 'UGC NET Official Portal (NTA)',
    nameHi: 'UGC NET आधिकारिक परीक्षा पोर्टल (NTA)',
    keywords: ['ugc net', 'ugcnet', 'nta ugc net'],
    state: 'All India (Central)',
    stateSlug: 'all-india',
    kind: 'admit_result',
    defaultCategory: 'admission',
    domain: 'ugcnet.nta.ac.in',
    officialUrl: 'https://ugcnet.nta.ac.in',
    directApplyUrl: 'https://ugcnet.nta.ac.in',
    otrUrl: 'https://ugcnet.nta.ac.in'
  },
  {
    id: 'central-csir-net',
    name: 'Joint CSIR-UGC NET Official Portal (NTA)',
    nameHi: 'CSIR-UGC NET आधिकारिक परीक्षा पोर्टल (NTA)',
    keywords: ['csir net', 'csirnet', 'csir ugc net'],
    state: 'All India (Central)',
    stateSlug: 'all-india',
    kind: 'admit_result',
    defaultCategory: 'admission',
    domain: 'csirnet.nta.ac.in',
    officialUrl: 'https://csirnet.nta.ac.in',
    directApplyUrl: 'https://csirnet.nta.ac.in',
    otrUrl: 'https://csirnet.nta.ac.in'
  },
  {
    id: 'central-isro',
    name: 'ISRO Careers & Scientific Recruitment Portal',
    nameHi: 'इसरो (ISRO) भर्ती व करियर पोर्टल',
    keywords: ['isro', 'vssc', 'sdsc', 'sac isro', 'lpsc', 'ursc', 'nrsc', 'isro scientist'],
    state: 'All India (Central)',
    stateSlug: 'all-india',
    kind: 'permanent',
    defaultCategory: 'permanent',
    domain: 'isro.gov.in',
    officialUrl: 'https://www.isro.gov.in/Careers.html',
    directApplyUrl: 'https://www.isro.gov.in/Careers.html',
    otrUrl: 'https://www.isro.gov.in/Careers.html'
  },
  {
    id: 'central-csir-careers',
    name: 'CSIR Official Recruitment & Career Opportunities',
    nameHi: 'CSIR आधिकारिक भर्ती एवं करियर पोर्टल',
    keywords: ['csir recruitment', 'csir scientist', 'csir jsa', 'csir so', 'csir aso'],
    state: 'All India (Central)',
    stateSlug: 'all-india',
    kind: 'permanent',
    defaultCategory: 'permanent',
    domain: 'csir.res.in',
    officialUrl: 'https://www.csir.res.in/career-opportunities/recruitment',
    directApplyUrl: 'https://www.csir.res.in/career-opportunities/recruitment',
    otrUrl: 'https://www.csir.res.in/career-opportunities/recruitment'
  },
  {
    id: 'central-nvs',
    name: 'Navodaya Vidyalaya Samiti (NVS Recruitment & Admissions)',
    nameHi: 'नवोदय विद्यालय समिति (NVS भर्ती पोर्टल)',
    keywords: ['nvs', 'navodaya vidyalaya', 'nvs tgt', 'nvs pgt', 'nvs jsa', 'nvs recruitment'],
    state: 'All India (Central)',
    stateSlug: 'all-india',
    kind: 'permanent',
    defaultCategory: 'permanent',
    domain: 'navodaya.gov.in',
    officialUrl: 'https://navodaya.gov.in',
    directApplyUrl: 'https://navodaya.gov.in',
    otrUrl: 'https://navodaya.gov.in'
  },
  {
    id: 'central-emrs',
    name: 'EMRS / NESTS Eklavya Model Residential Schools Portal',
    nameHi: 'एकलव्य मॉडल स्कूल (EMRS / NESTS) भर्ती पोर्टल',
    keywords: ['emrs', 'nests', 'eklavya model', 'emrs tgt', 'emrs pgt', 'emrs hostel warden'],
    state: 'All India (Central)',
    stateSlug: 'all-india',
    kind: 'permanent',
    defaultCategory: 'permanent',
    domain: 'nests.tribal.gov.in',
    officialUrl: 'https://nests.tribal.gov.in',
    directApplyUrl: 'https://nests.tribal.gov.in',
    otrUrl: 'https://nests.tribal.gov.in'
  },
  {
    id: 'central-epfo',
    name: 'EPFO Recruitment Portal (Employees Provident Fund)',
    nameHi: 'कर्मचारी भविष्य निधि संगठन (EPFO भर्ती पोर्टल)',
    keywords: ['epfo', 'epfo ssa', 'epfo eo', 'epfo ao', 'apfc', 'sso epfo'],
    state: 'All India (Central)',
    stateSlug: 'all-india',
    kind: 'permanent',
    defaultCategory: 'permanent',
    domain: 'epfindia.gov.in',
    officialUrl: 'https://www.epfindia.gov.in/site_en/Recruitment.php',
    directApplyUrl: 'https://www.epfindia.gov.in/site_en/Recruitment.php',
    otrUrl: 'https://upsconline.nic.in'
  },
  {
    id: 'central-fci',
    name: 'Food Corporation of India (FCI Recruitment)',
    nameHi: 'भारतीय खाद्य निगम (FCI भर्ती पोर्टल)',
    keywords: ['fci', 'food corporation of india', 'fci watchman', 'fci ag', 'fci manager'],
    state: 'All India (Central)',
    stateSlug: 'all-india',
    kind: 'permanent',
    defaultCategory: 'permanent',
    domain: 'fci.gov.in',
    officialUrl: 'https://fci.gov.in/personnel-division.php',
    directApplyUrl: 'https://fci.gov.in/personnel-division.php',
    otrUrl: 'https://fci.gov.in/personnel-division.php'
  },
  {
    id: 'central-sidbi',
    name: 'SIDBI Official Careers Portal',
    nameHi: 'सिडबी (SIDBI) आधिकारिक करियर पोर्टल',
    keywords: ['sidbi', 'sidbi grade a', 'sidbi officer'],
    state: 'All India (Central)',
    stateSlug: 'all-india',
    kind: 'permanent',
    defaultCategory: 'permanent',
    domain: 'sidbi.in',
    officialUrl: 'https://www.sidbi.in/en/careers',
    directApplyUrl: 'https://www.sidbi.in/en/careers',
    otrUrl: 'https://www.sidbi.in/en/careers'
  },
  {
    id: 'central-aai',
    name: 'Airports Authority of India (AAI Recruitment)',
    nameHi: 'भारतीय विमानपत्तन प्राधिकरण (AAI भर्ती पोर्टल)',
    keywords: ['aai', 'airports authority', 'aai atc', 'aai je', 'aai junior executive'],
    state: 'All India (Central)',
    stateSlug: 'all-india',
    kind: 'permanent',
    defaultCategory: 'permanent',
    domain: 'aai.aero.in',
    officialUrl: 'https://aai.aero.in/en/careers/recruitment',
    directApplyUrl: 'https://aai.aero.in/en/careers/recruitment',
    otrUrl: 'https://aai.aero.in/en/careers/recruitment'
  },
  {
    id: 'central-nielit',
    name: 'NIELIT Recruitment & Contractual Manpower Portal',
    nameHi: 'नाइलिट (NIELIT) भर्ती व संविदा पोर्टल',
    keywords: ['nielit', 'nic scientist', 'nielit recruitment', 'nielit ccc'],
    state: 'All India (Central)',
    stateSlug: 'all-india',
    kind: 'permanent',
    defaultCategory: 'permanent',
    domain: 'recruit-delhi.nielit.gov.in',
    officialUrl: 'https://recruit-delhi.nielit.gov.in',
    directApplyUrl: 'https://recruit-delhi.nielit.gov.in',
    otrUrl: 'https://recruit-delhi.nielit.gov.in'
  },
  {
    id: 'central-ongc',
    name: 'ONGC Recruitment & Careers Notice Board',
    nameHi: 'ओएनजीसी (ONGC) भर्ती व करियर पोर्टल',
    keywords: ['ongc', 'ongc apprentice', 'ongc graduate trainee', 'ongc gt'],
    state: 'All India (Central)',
    stateSlug: 'all-india',
    kind: 'permanent',
    defaultCategory: 'permanent',
    domain: 'ongcindia.com',
    officialUrl: 'https://ongcindia.com/web/eng/career/recruitment-notice',
    directApplyUrl: 'https://ongcindia.com/web/eng/career/recruitment-notice',
    otrUrl: 'https://ongcindia.com/web/eng/career/recruitment-notice'
  },
  {
    id: 'central-iocl',
    name: 'Indian Oil Corporation (IOCL Latest Job Openings)',
    nameHi: 'इंडियन ऑयल (IOCL) भर्ती पोर्टल',
    keywords: ['iocl', 'indian oil', 'iocl apprentice', 'iocl engineer', 'iocl je'],
    state: 'All India (Central)',
    stateSlug: 'all-india',
    kind: 'permanent',
    defaultCategory: 'permanent',
    domain: 'iocl.com',
    officialUrl: 'https://iocl.com/latest-job-opening',
    directApplyUrl: 'https://iocl.com/latest-job-opening',
    otrUrl: 'https://iocl.com/latest-job-opening'
  },
  {
    id: 'central-bhel',
    name: 'BHEL Official Careers & Recruitment Portal',
    nameHi: 'भेल (BHEL) आधिकारिक भर्ती पोर्टल',
    keywords: ['bhel', 'bhel artisan', 'bhel engineer trainee', 'bhel apprentice'],
    state: 'All India (Central)',
    stateSlug: 'all-india',
    kind: 'permanent',
    defaultCategory: 'permanent',
    domain: 'careers.bhel.in',
    officialUrl: 'https://careers.bhel.in',
    directApplyUrl: 'https://careers.bhel.in',
    otrUrl: 'https://careers.bhel.in'
  },
  {
    id: 'central-sail',
    name: 'SAIL Careers Portal (Steel Authority of India)',
    nameHi: 'सेल (SAIL) आधिकारिक भर्ती पोर्टल',
    keywords: ['sail', 'sail actt', 'sail octt', 'sail mt', 'bokaro steel', 'bhilai steel'],
    state: 'All India (Central)',
    stateSlug: 'all-india',
    kind: 'permanent',
    defaultCategory: 'permanent',
    domain: 'sailcareers.com',
    officialUrl: 'https://sailcareers.com',
    directApplyUrl: 'https://sailcareers.com',
    otrUrl: 'https://sailcareers.com'
  },
  {
    id: 'central-coal-india',
    name: 'Coal India Limited (CIL) Recruitment Portal',
    nameHi: 'कोल इंडिया (CIL) आधिकारिक भर्ती पोर्टल',
    keywords: ['coal india', 'cil mt', 'ecl', 'bccl', 'ccl', 'ncl', 'wcl', 'secl', 'mcl'],
    state: 'All India (Central)',
    stateSlug: 'all-india',
    kind: 'permanent',
    defaultCategory: 'permanent',
    domain: 'coalindia.in',
    officialUrl: 'https://www.coalindia.in/career-cil/jobs-coal-india/',
    directApplyUrl: 'https://www.coalindia.in/career-cil/jobs-coal-india/',
    otrUrl: 'https://www.coalindia.in/career-cil/jobs-coal-india/'
  },
  {
    id: 'central-gail',
    name: 'GAIL (India) Limited Official Careers Portal',
    nameHi: 'गेल (GAIL) आधिकारिक करियर पोर्टल',
    keywords: ['gail', 'gail india', 'gail executive', 'gail non executive'],
    state: 'All India (Central)',
    stateSlug: 'all-india',
    kind: 'permanent',
    defaultCategory: 'permanent',
    domain: 'gailonline.com',
    officialUrl: 'https://gailonline.com',
    directApplyUrl: 'https://gailonline.com',
    otrUrl: 'https://gailonline.com'
  },
  {
    id: 'central-bel',
    name: 'Bharat Electronics Limited (BEL Careers)',
    nameHi: 'भारत इलेक्ट्रॉनिक्स (BEL) भर्ती पोर्टल',
    keywords: ['bel', 'bharat electronics', 'bel trainee engineer', 'bel project engineer'],
    state: 'All India (Central)',
    stateSlug: 'all-india',
    kind: 'permanent',
    defaultCategory: 'permanent',
    domain: 'bel-india.in',
    officialUrl: 'https://bel-india.in',
    directApplyUrl: 'https://bel-india.in',
    otrUrl: 'https://bel-india.in'
  },
  {
    id: 'central-dmrc',
    name: 'Delhi Metro Rail Corporation (DMRC Careers)',
    nameHi: 'दिल्ली मेट्रो (DMRC) आधिकारिक भर्ती पोर्टल',
    keywords: ['dmrc', 'delhi metro', 'dmrc recruitment', 'dmrc cra', 'dmrc maintainer'],
    state: 'Delhi',
    stateSlug: 'delhi',
    kind: 'permanent',
    defaultCategory: 'permanent',
    domain: 'delhimetrorail.com',
    officialUrl: 'https://delhimetrorail.com/pages/en/career',
    directApplyUrl: 'https://delhimetrorail.com/pages/en/career',
    otrUrl: 'https://delhimetrorail.com/pages/en/career'
  },

  // =========================================================================
  // 2. ALL 28 STATES + 8 UNION TERRITORIES: SAMVIDA / NHM & STATE PSC / SSSC
  // =========================================================================

  // --- Uttar Pradesh ---
  {
    id: 'up-sewayojan-samvida',
    name: 'UP Sewayojan (Rojgar Sangam) Outsourcing & Samvida Portal',
    nameHi: 'यूपी सेवायोजन (रोजगार संगम) संविदा व आउटसोर्सिंग पोर्टल',
    keywords: ['sewayojan', 'rozgar sangam', 'up samvida', 'up outsourcing', 'up anganwadi', 'upnhm', 'up nhm', 'sgpgi', 'kgmu', 'rml lucknow'],
    state: 'Uttar Pradesh',
    stateSlug: 'uttar-pradesh',
    kind: 'samvida',
    defaultCategory: 'samvida',
    domain: 'sewayojan.up.nic.in',
    officialUrl: 'https://sewayojan.up.nic.in',
    directApplyUrl: 'https://sewayojan.up.nic.in/JobSeeker/JobSeekerRegistor.aspx',
    otrUrl: 'https://sewayojan.up.nic.in/JobSeeker/JobSeekerRegistor.aspx'
  },
  {
    id: 'up-psc-sss-police',
    name: 'UPPSC, UPSSSC & UPPRPB (UP Police) Portals',
    nameHi: 'UPPSC, UPSSSC व यूपी पुलिस (UPPRPB) पोर्टल',
    keywords: ['uppsc', 'upsssc', 'up pet', 'upprpb', 'uppbpb', 'up police', 'allahabad high court', 'up teacher', 'upessc'],
    state: 'Uttar Pradesh',
    stateSlug: 'uttar-pradesh',
    kind: 'permanent',
    defaultCategory: 'permanent',
    domain: 'uppsc.up.nic.in',
    officialUrl: 'https://uppsc.up.nic.in',
    directApplyUrl: 'https://uppsc.up.nic.in/CandidatePages/Notifications.aspx',
    otrUrl: 'https://otr.pariksha.nic.in/'
  },

  // --- Bihar ---
  {
    id: 'bihar-shs-samvida',
    name: 'State Health Society Bihar (SHSB) & District Samvida Portals',
    nameHi: 'राज्य स्वास्थ्य समिति बिहार (SHSB) संविदा पोर्टल',
    keywords: ['shs bihar', 'shsb', 'bihar cho', 'bihar nhm', 'bihar samvida', 'bihar anm', 'bihar beltron', 'beltron'],
    state: 'Bihar',
    stateSlug: 'bihar',
    kind: 'samvida',
    defaultCategory: 'samvida',
    domain: 'shs.bihar.gov.in',
    officialUrl: 'https://shs.bihar.gov.in',
    directApplyUrl: 'https://shs.bihar.gov.in',
    otrUrl: 'https://shs.bihar.gov.in'
  },
  {
    id: 'bihar-bpsc-bssc-police',
    name: 'BPSC, BSSC, BPSSC & CSBC Bihar Recruitment Portals',
    nameHi: 'BPSC, BSSC, बिहार दरोगा (BPSSC) व सिपाही भर्ती (CSBC)',
    keywords: ['bpsc', 'bssc', 'bpssc', 'csbc', 'bihar police', 'bihar tre', 'btsc', 'patna high court'],
    state: 'Bihar',
    stateSlug: 'bihar',
    kind: 'permanent',
    defaultCategory: 'permanent',
    domain: 'bpsc.bihar.gov.in',
    officialUrl: 'https://bpsc.bihar.gov.in',
    directApplyUrl: 'https://bpsconline.bihar.gov.in',
    otrUrl: 'https://bpsconline.bihar.gov.in'
  },

  // --- Madhya Pradesh ---
  {
    id: 'mp-nhm-mponline-samvida',
    name: 'NHM MP & MPOnline iForms / Guest Faculty Samvida Portal',
    nameHi: 'NHM मध्य प्रदेश व MPOnline संविदा / अतिथि शिक्षक पोर्टल',
    keywords: ['nhm mp', 'nhmmp', 'mponline', 'mp samvida', 'mp atithi', 'mp guest faculty', 'mp rojgar'],
    state: 'Madhya Pradesh',
    stateSlug: 'madhya-pradesh',
    kind: 'samvida',
    defaultCategory: 'samvida',
    domain: 'nhmmp.gov.in',
    officialUrl: 'https://www.nhmmp.gov.in',
    directApplyUrl: 'https://iforms.mponline.gov.in',
    otrUrl: 'https://iforms.mponline.gov.in'
  },
  {
    id: 'mp-mppsc-esb',
    name: 'MPPSC, MPESB (Vyapam) & MP High Court Portals',
    nameHi: 'MPPSC, MPESB (व्यापम) व म.प्र. हाईकोर्ट पोर्टल',
    keywords: ['mppsc', 'mpesb', 'esb mp', 'vyapam', 'mp police', 'mp patwari', 'mp tet', 'mphc'],
    state: 'Madhya Pradesh',
    stateSlug: 'madhya-pradesh',
    kind: 'permanent',
    defaultCategory: 'permanent',
    domain: 'esb.mp.gov.in',
    officialUrl: 'https://esb.mp.gov.in',
    directApplyUrl: 'https://esb.mponline.gov.in',
    otrUrl: 'https://esb.mponline.gov.in'
  },

  // --- Rajasthan ---
  {
    id: 'rj-sso-rajswasthya-samvida',
    name: 'Rajasthan SSO, RajSwasthya NHM & Contractual / Vidya Sambal Portals',
    nameHi: 'राजस्थान SSO, राजस्वास्थ्य व विद्या संबल संविदा पोर्टल',
    keywords: ['rajswasthya', 'sso rajasthan', 'rajasthan samvida', 'vidya sambal', 'rajasthan cho', 'shifw'],
    state: 'Rajasthan',
    stateSlug: 'rajasthan',
    kind: 'samvida',
    defaultCategory: 'samvida',
    domain: 'sso.rajasthan.gov.in',
    officialUrl: 'https://sso.rajasthan.gov.in',
    directApplyUrl: 'https://sso.rajasthan.gov.in/register',
    otrUrl: 'https://sso.rajasthan.gov.in/signin'
  },
  {
    id: 'rj-rpsc-rssb-hc',
    name: 'RPSC, RSSB (RSMSSB) & Rajasthan High Court Portals',
    nameHi: 'RPSC, RSSB (RSMSSB) व राजस्थान हाईकोर्ट पोर्टल',
    keywords: ['rpsc', 'rssb', 'rsmssb', 'ras', 'reet', 'rajasthan police', 'hcraj'],
    state: 'Rajasthan',
    stateSlug: 'rajasthan',
    kind: 'permanent',
    defaultCategory: 'permanent',
    domain: 'rpsc.rajasthan.gov.in',
    officialUrl: 'https://rpsc.rajasthan.gov.in',
    directApplyUrl: 'https://sso.rajasthan.gov.in/signin',
    otrUrl: 'https://sso.rajasthan.gov.in/register'
  },

  // --- Haryana ---
  {
    id: 'hr-hkrn-nhm-samvida',
    name: 'Haryana Kaushal Rozgar Nigam (HKRN) & NHM Haryana Samvida Portal',
    nameHi: 'हरियाणा कौशल रोजगार निगम (HKRN) व NHM हरियाणा संविदा पोर्टल',
    keywords: ['hkrn', 'hkrnl', 'kaushal rozgar', 'nhm haryana', 'chirayu haryana'],
    state: 'Haryana',
    stateSlug: 'haryana',
    kind: 'samvida',
    defaultCategory: 'samvida',
    domain: 'hkrnl.itiharyana.gov.in',
    officialUrl: 'https://hkrnl.itiharyana.gov.in',
    directApplyUrl: 'https://hkrnl.itiharyana.gov.in/VacantJobs',
    otrUrl: 'https://hkrnl.itiharyana.gov.in/'
  },
  {
    id: 'hr-hpsc-hssc',
    name: 'HPSC & HSSC (CET Haryana) Recruitment Portals',
    nameHi: 'HPSC व HSSC (हरियाणा CET) भर्ती पोर्टल',
    keywords: ['hpsc', 'hssc', 'haryana cet', 'haryana police', 'htet'],
    state: 'Haryana',
    stateSlug: 'haryana',
    kind: 'permanent',
    defaultCategory: 'permanent',
    domain: 'hssc.gov.in',
    officialUrl: 'https://www.hssc.gov.in',
    directApplyUrl: 'https://www.hssc.gov.in',
    otrUrl: 'https://hssc.gov.in/'
  },

  // --- Delhi (NCT) ---
  {
    id: 'dl-dhs-hospital-samvida',
    name: 'Delhi DHS, Mohalla Clinic, RML & Delhi State Samvida Portals',
    nameHi: 'दिल्ली DHS, मोहल्ला क्लिनिक, RML व सरकारी अस्पताल संविदा',
    keywords: ['delhi nhm', 'mohalla clinic', 'dhs delhi', 'rmlh', 'dslsa', 'delhi contractual', 'dmrc'],
    state: 'Delhi (NCT)',
    stateSlug: 'delhi',
    kind: 'samvida',
    defaultCategory: 'samvida',
    domain: 'dhs.delhi.gov.in',
    officialUrl: 'https://health.delhi.gov.in',
    directApplyUrl: 'https://health.delhi.gov.in',
    otrUrl: 'https://dsssbonline.nic.in'
  },
  {
    id: 'dl-dsssb-hc',
    name: 'DSSSB & Delhi High Court Recruitment Portals',
    nameHi: 'DSSSB व दिल्ली हाईकोर्ट भर्ती पोर्टल',
    keywords: ['dsssb', 'delhi police', 'delhi high court', 'delhihighcourt'],
    state: 'Delhi (NCT)',
    stateSlug: 'delhi',
    kind: 'permanent',
    defaultCategory: 'permanent',
    domain: 'dsssbonline.nic.in',
    officialUrl: 'https://dsssb.delhi.gov.in',
    directApplyUrl: 'https://dsssbonline.nic.in',
    otrUrl: 'https://dsssbonline.nic.in/Registration_NewForm.aspx'
  },

  // --- Uttarakhand ---
  {
    id: 'uk-upnl-nhm-samvida',
    name: 'Uttarakhand UPNL, PRD & NHM UK Samvida Portals',
    nameHi: 'उत्तराखंड UPNL, PRD व NHM संविदा पोर्टल',
    keywords: ['upnl', 'prd uttarakhand', 'nhm uttarakhand', 'uk samvida'],
    state: 'Uttarakhand',
    stateSlug: 'uttarakhand',
    kind: 'samvida',
    defaultCategory: 'samvida',
    domain: 'nhm.uk.gov.in',
    officialUrl: 'https://nhm.uk.gov.in',
    directApplyUrl: 'https://nhm.uk.gov.in',
    otrUrl: 'https://nhm.uk.gov.in'
  },
  {
    id: 'uk-ukpsc-uksssc',
    name: 'UKPSC & UKSSSC Uttarakhand Recruitment Portals',
    nameHi: 'UKPSC व UKSSSC उत्तराखंड भर्ती पोर्टल',
    keywords: ['ukpsc', 'uksssc', 'uttarakhand police', 'ukpcs'],
    state: 'Uttarakhand',
    stateSlug: 'uttarakhand',
    kind: 'permanent',
    defaultCategory: 'permanent',
    domain: 'sssc.uk.gov.in',
    officialUrl: 'https://psc.uk.gov.in',
    directApplyUrl: 'https://ukpsc.net.in',
    otrUrl: 'https://ukpsc.net.in'
  },

  // --- Maharashtra ---
  {
    id: 'mh-arogya-mahadiscom-samvida',
    name: 'Arogya Maharashtra (NHM), MahaIT & Mahadiscom Contractual Portals',
    nameHi: 'आरोग्य महाराष्ट्र (NHM), महाआयटी व महावितरण संविदा पोर्टल',
    keywords: ['arogya maharashtra', 'nhm maharashtra', 'mahadiscom', 'msedcl', 'mahait', 'bmc recruitment', 'zp maharashtra'],
    state: 'Maharashtra',
    stateSlug: 'maharashtra',
    kind: 'samvida',
    defaultCategory: 'samvida',
    domain: 'arogya.maharashtra.gov.in',
    officialUrl: 'https://arogya.maharashtra.gov.in',
    directApplyUrl: 'https://arogya.maharashtra.gov.in',
    otrUrl: 'https://arogya.maharashtra.gov.in'
  },
  {
    id: 'mh-mpsc-police',
    name: 'MPSC Maharashtra & Police / Talathi Recruitment Portals',
    nameHi: 'MPSC महाराष्ट्र व पुलिस / तलाठी भर्ती पोर्टल',
    keywords: ['mpsc', 'maharashtra police', 'talathi', 'bombay high court'],
    state: 'Maharashtra',
    stateSlug: 'maharashtra',
    kind: 'permanent',
    defaultCategory: 'permanent',
    domain: 'mpsconline.gov.in',
    officialUrl: 'https://mpsc.gov.in',
    directApplyUrl: 'https://mpsconline.gov.in/candidate/login',
    otrUrl: 'https://mpsconline.gov.in/candidate/registration'
  },

  // --- Gujarat ---
  {
    id: 'gj-nhm-ojas-samvida',
    name: 'NHM Gujarat, District Health & OJAS Samvida Portal',
    nameHi: 'NHM गुजरात व OJAS संविदा / सरकारी भर्ती पोर्टल',
    keywords: ['nhm gujarat', 'gujarat samvida', 'ojas', 'gpsc', 'gsssb', 'gujarat police', 'gpmsb'],
    state: 'Gujarat',
    stateSlug: 'gujarat',
    kind: 'permanent',
    defaultCategory: 'permanent',
    domain: 'ojas.gujarat.gov.in',
    officialUrl: 'https://ojas.gujarat.gov.in',
    directApplyUrl: 'https://ojas.gujarat.gov.in/AdvtList.aspx',
    otrUrl: 'https://ojas.gujarat.gov.in/OTRRegistration.aspx'
  },

  // --- West Bengal ---
  {
    id: 'wb-health-shfws-psc',
    name: 'WB Health (SHFWS), WBPSC, WBPRB & SSC West Bengal Portals',
    nameHi: 'पश्चिम बंगाल स्वास्थ्य (SHFWS), WBPSC व पुलिस पोर्टल',
    keywords: ['wbhealth', 'shfws', 'dhfws', 'wbpsc', 'wbprb', 'wbcs', 'wbssc', 'west bengal', 'calcutta high court'],
    state: 'West Bengal',
    stateSlug: 'west-bengal',
    kind: 'samvida',
    defaultCategory: 'samvida',
    domain: 'hr.wbhealth.gov.in',
    officialUrl: 'https://www.wbhealth.gov.in',
    directApplyUrl: 'https://hr.wbhealth.gov.in',
    otrUrl: 'https://hr.wbhealth.gov.in'
  },

  // --- Odisha ---
  {
    id: 'od-nhm-opsc-ossc',
    name: 'NHM Odisha, OPSC, OSSC & OSSSC Recruitment Portals',
    nameHi: 'NHM ओडिशा, OPSC, OSSC व OSSSC भर्ती पोर्टल',
    keywords: ['nhm odisha', 'opsc', 'ossc', 'osssc', 'odisha police', 'odisha samvida'],
    state: 'Odisha',
    stateSlug: 'odisha',
    kind: 'permanent',
    defaultCategory: 'permanent',
    domain: 'osssc.gov.in',
    officialUrl: 'https://www.osssc.gov.in',
    directApplyUrl: 'https://www.osssc.gov.in',
    otrUrl: 'https://www.osssc.gov.in'
  },

  // --- Jharkhand ---
  {
    id: 'jh-nhm-jssc-jpsc',
    name: 'NHM Jharkhand, JPSC & JSSC Recruitment Portals',
    nameHi: 'NHM झारखंड, JPSC व JSSC भर्ती पोर्टल',
    keywords: ['nhm jharkhand', 'jssc', 'jpsc', 'jharkhand police', 'jharbhoomi', 'jharkhand samvida'],
    state: 'Jharkhand',
    stateSlug: 'jharkhand',
    kind: 'permanent',
    defaultCategory: 'permanent',
    domain: 'jssc.nic.in',
    officialUrl: 'https://www.jssc.nic.in',
    directApplyUrl: 'https://www.jssc.nic.in',
    otrUrl: 'https://www.jssc.nic.in'
  },

  // --- Chhattisgarh ---
  {
    id: 'cg-health-vyapam-cgpsc',
    name: 'CG Health (NHM), CGPSC & CG Vyapam Portals',
    nameHi: 'छत्तीसगढ़ स्वास्थ्य (NHM), CGPSC व CG व्यापम पोर्टल',
    keywords: ['cghealth', 'cgpsc', 'cg vyapam', 'chhattisgarh samvida', 'nhm chhattisgarh'],
    state: 'Chhattisgarh',
    stateSlug: 'chhattisgarh',
    kind: 'samvida',
    defaultCategory: 'samvida',
    domain: 'cghealth.nic.in',
    officialUrl: 'https://cghealth.nic.in',
    directApplyUrl: 'https://vyapam.cgstate.gov.in',
    otrUrl: 'https://vyapam.cgstate.gov.in'
  },

  // --- Punjab ---
  {
    id: 'pb-nhm-ppsc-sssb',
    name: 'NHM Punjab, Ghar Ghar Rozgar, PPSC & PSSSB Portals',
    nameHi: 'NHM पंजाब, PPSC व PSSSB भर्ती पोर्टल',
    keywords: ['nhm punjab', 'psssb', 'ppsc', 'punjab police', 'pgrkam', 'punjab samvida'],
    state: 'Punjab',
    stateSlug: 'punjab',
    kind: 'permanent',
    defaultCategory: 'permanent',
    domain: 'sssb.punjab.gov.in',
    officialUrl: 'https://sssb.punjab.gov.in',
    directApplyUrl: 'https://sssb.punjab.gov.in/OnlineApps.html',
    otrUrl: 'https://sssb.punjab.gov.in/OnlineApps.html'
  },

  // --- Himachal Pradesh ---
  {
    id: 'hp-nrhm-hppsc-hprca',
    name: 'NHM Himachal, HPSEBL, HPPSC & HPRCA Portals',
    nameHi: 'NHM हिमाचल, HPSEBL, HPPSC व HPRCA पोर्टल',
    keywords: ['nrhmhp', 'hppsc', 'hprca', 'hpseb', 'himachal samvida', 'himachal police'],
    state: 'Himachal Pradesh',
    stateSlug: 'himachal-pradesh',
    kind: 'samvida',
    defaultCategory: 'samvida',
    domain: 'nrhmhp.gov.in',
    officialUrl: 'https://nrhmhp.gov.in',
    directApplyUrl: 'https://hppsc.hp.gov.in/hppscoafs/Default.aspx',
    otrUrl: 'https://hppsc.hp.gov.in/hppscoafs/Default.aspx'
  },

  // --- Jammu & Kashmir ---
  {
    id: 'jk-nhm-jkssb-jkpsc',
    name: 'JK NHM, JKSSB & JKPSC Recruitment Portals',
    nameHi: 'जम्मू-कश्मीर NHM, JKSSB व JKPSC भर्ती पोर्टल',
    keywords: ['jknhm', 'jkssb', 'jkpsc', 'jammu kashmir', 'j&k'],
    state: 'Jammu & Kashmir',
    stateSlug: 'jammu-kashmir',
    kind: 'permanent',
    defaultCategory: 'permanent',
    domain: 'jkssb.nic.in',
    officialUrl: 'https://jkssb.nic.in',
    directApplyUrl: 'https://ssbjk.org.in',
    otrUrl: 'https://ssbjk.org.in'
  },

  // --- Assam ---
  {
    id: 'as-nhm-apsc-slprb',
    name: 'NHM Assam, APSC & SLPRB Assam Police Portals',
    nameHi: 'NHM असम, APSC व SLPRB असम पुलिस पोर्टल',
    keywords: ['nhm assam', 'apsc', 'slprb', 'assam police', 'assam samvida', 'adre'],
    state: 'Assam',
    stateSlug: 'assam',
    kind: 'samvida',
    defaultCategory: 'samvida',
    domain: 'nhm.assam.gov.in',
    officialUrl: 'https://nhm.assam.gov.in',
    directApplyUrl: 'https://apscrecruitment.in',
    otrUrl: 'https://apscrecruitment.in'
  },

  // --- Tamil Nadu ---
  {
    id: 'tn-mrb-nhm-tnpsc-trb',
    name: 'TN NHM / MRB, TNPSC, TRB & TNUSRB Portals',
    nameHi: 'तमिलनाडु NHM / MRB, TNPSC, TRB व पुलिस पोर्टल',
    keywords: ['tnpsc', 'mrb tn', 'trb tn', 'tnusrb', 'tamil nadu samvida', 'nhm tamil nadu'],
    state: 'Tamil Nadu',
    stateSlug: 'tamil-nadu',
    kind: 'permanent',
    defaultCategory: 'permanent',
    domain: 'tnpsc.gov.in',
    officialUrl: 'https://www.tnpsc.gov.in',
    directApplyUrl: 'https://apply.tnpscexams.in',
    otrUrl: 'https://apply.tnpscexams.in/otr'
  },

  // --- Telangana ---
  {
    id: 'ts-chfw-tgpsc',
    name: 'Telangana NHM (CHFW DMHO) & TGPSC Portals',
    nameHi: 'तेलंगाना NHM (CHFW DMHO) व TGPSC पोर्टल',
    keywords: ['chfw telangana', 'tspsc', 'tgpsc', 'telangana samvida', 'telangana nhm', 'tslprb'],
    state: 'Telangana',
    stateSlug: 'telangana',
    kind: 'samvida',
    defaultCategory: 'samvida',
    domain: 'chfw.telangana.gov.in',
    officialUrl: 'https://chfw.telangana.gov.in',
    directApplyUrl: 'https://chfw.telangana.gov.in',
    otrUrl: 'https://www.tgpsc.gov.in'
  },

  // --- Andhra Pradesh ---
  {
    id: 'ap-hmfw-appsc',
    name: 'AP NHM (HMFW), APPSC & Grama/Ward Sachivalayam Portals',
    nameHi: 'आंध्र प्रदेश NHM (HMFW) व APPSC भर्ती पोर्टल',
    keywords: ['hmfw', 'appsc', 'ap psc', 'andhra pradesh samvida', 'ap dsc'],
    state: 'Andhra Pradesh',
    stateSlug: 'andhra-pradesh',
    kind: 'samvida',
    defaultCategory: 'samvida',
    domain: 'hmfw.ap.gov.in',
    officialUrl: 'https://hmfw.ap.gov.in',
    directApplyUrl: 'https://psc.ap.gov.in',
    otrUrl: 'https://psc.ap.gov.in'
  },

  // --- Karnataka ---
  {
    id: 'ka-nhm-kpsc-kea',
    name: 'NHM Karnataka, KPSC & KEA Recruitment Portals',
    nameHi: 'NHM कर्नाटक, KPSC व KEA भर्ती पोर्टल',
    keywords: ['kpsc', 'kea kar', 'karnataka nhm', 'karnataka samvida', 'karnataka police'],
    state: 'Karnataka',
    stateSlug: 'karnataka',
    kind: 'permanent',
    defaultCategory: 'permanent',
    domain: 'kpsc.kar.nic.in',
    officialUrl: 'https://kpsc.kar.nic.in',
    directApplyUrl: 'https://kpsconline.karnataka.gov.in',
    otrUrl: 'https://kpsconline.karnataka.gov.in'
  },

  // --- Kerala ---
  {
    id: 'kl-arogyakeralam-keralapsc',
    name: 'Arogyakeralam (NHM) & Kerala PSC Thulasi Portals',
    nameHi: 'आरोग्यकेरलम (NHM) व केरल PSC तुलसी पोर्टल',
    keywords: ['arogyakeralam', 'kerala psc', 'thulasi', 'keralapsc', 'kerala nhm', 'kerala samvida'],
    state: 'Kerala',
    stateSlug: 'kerala',
    kind: 'samvida',
    defaultCategory: 'samvida',
    domain: 'arogyakeralam.gov.in',
    officialUrl: 'https://arogyakeralam.gov.in',
    directApplyUrl: 'https://thulasi.psc.kerala.gov.in/thulasi/',
    otrUrl: 'https://thulasi.psc.kerala.gov.in/thulasi/'
  },

  // --- Goa ---
  {
    id: 'ga-dhs-gpsc',
    name: 'Goa Directorate of Health Services (DHS) & Goa PSC',
    nameHi: 'गोवा स्वास्थ्य निदेशालय (DHS) व GPSC पोर्टल',
    keywords: ['goa dhs', 'goa psc', 'gpsc goa', 'goa samvida', 'goa nhm'],
    state: 'Goa',
    stateSlug: 'goa',
    kind: 'samvida',
    defaultCategory: 'samvida',
    domain: 'goa.gov.in',
    officialUrl: 'https://www.goa.gov.in',
    directApplyUrl: 'https://gpsc.goa.gov.in',
    otrUrl: 'https://gpsc.goa.gov.in'
  },

  // --- North-East States (Tripura, Meghalaya, Manipur, Mizoram, Nagaland, Arunachal, Sikkim) ---
  {
    id: 'ne-states-nhm-psc',
    name: 'North-East States NHM & State PSCs (Tripura, Meghalaya, Manipur, Mizoram, Nagaland, Arunachal, Sikkim)',
    nameHi: 'पूर्वोत्तर राज्य NHM एवं PSC पोर्टल (त्रिपुरा, मेघालय, मणिपुर, मिजोरम, नागालैंड, अरुणाचल, सिक्किम)',
    keywords: ['tripura', 'tpsc', 'meghalaya', 'megpsc', 'manipur', 'mizoram', 'nagaland', 'npsc', 'arunachal', 'sikkim', 'spsc'],
    state: 'Tripura',
    stateSlug: 'tripura',
    kind: 'samvida',
    defaultCategory: 'samvida',
    domain: 'nhm.tripura.gov.in',
    officialUrl: 'https://nhm.tripura.gov.in',
    directApplyUrl: 'https://nhm.tripura.gov.in',
    otrUrl: 'https://tpsc.tripura.gov.in'
  },

  // --- Remaining Union Territories (Chandigarh, Puducherry, Ladakh, A&N, DNH-DD, Lakshadweep) ---
  {
    id: 'ut-all-portals',
    name: 'Union Territory Health, SSA & Govt Recruitment Portals (Chandigarh, Puducherry, Ladakh, A&N, DNH-DD, Lakshadweep)',
    nameHi: 'केंद्र शासित प्रदेश भर्ती व संविदा पोर्टल (चंडीगढ़, पुडुचेरी, लद्दाख, अंडमान, DNH-DD, लक्षद्वीप)',
    keywords: ['chandigarh', 'puducherry', 'ladakh', 'andaman', 'lakshadweep', 'daman', 'dadra', 'jipmer', 'pgimer'],
    state: 'Chandigarh',
    stateSlug: 'chandigarh',
    kind: 'samvida',
    defaultCategory: 'samvida',
    domain: 'chandigarh.gov.in',
    officialUrl: 'https://chandigarh.gov.in',
    directApplyUrl: 'https://chdeducation.gov.in',
    otrUrl: 'https://chdeducation.gov.in'
  },

  // --- Supreme Court & High Courts ---
  {
    id: 'judiciary-courts',
    name: 'Supreme Court & State High Courts Recruitment Portals',
    nameHi: 'सुप्रीम कोर्ट व सभी राज्यों के हाईकोर्ट भर्ती पोर्टल',
    keywords: ['high court', 'supreme court', 'sci', 'district court', 'e-court', 'law clerk', 'ladc', 'plv', 'legal aid'],
    state: 'All India (Central)',
    stateSlug: 'all-india',
    kind: 'permanent',
    defaultCategory: 'permanent',
    domain: 'sci.gov.in',
    officialUrl: 'https://www.sci.gov.in',
    directApplyUrl: 'https://www.sci.gov.in/recruitments/',
    otrUrl: 'https://www.sci.gov.in/recruitments/'
  },

  // --- Central & All-State Government Scholarship Portals ---
  {
    id: 'sch-central-nsp-aicte-ugc',
    name: 'National Scholarship Portal (NSP), AICTE Pragati/Saksham & UGC Ishan Uday',
    nameHi: 'राष्ट्रीय छात्रवृत्ति पोर्टल (NSP), AICTE प्रगति/सक्षम व UGC ईशान उदय',
    keywords: ['nsp', 'national scholarship', 'pragati', 'saksham', 'swanath', 'ishan uday', 'pm-usp', 'nmms'],
    state: 'All India (Central)',
    stateSlug: 'all-india',
    kind: 'scholarship',
    defaultCategory: 'scholarship',
    domain: 'scholarships.gov.in',
    officialUrl: 'https://scholarships.gov.in',
    directApplyUrl: 'https://scholarships.gov.in/otrapplication/#/login-page',
    otrUrl: 'https://scholarships.gov.in/otrapplication/#/login-page'
  },
  {
    id: 'sch-up-scholarship-portal',
    name: 'UP Scholarship & Fee Reimbursement Portal (Samaj Kalyan)',
    nameHi: 'यूपी छात्रवृत्ति एवं शुल्क प्रतिपूर्ति पोर्टल',
    keywords: ['up scholarship', 'dashmottar', 'samaj kalyan', 'saksham up'],
    state: 'Uttar Pradesh',
    stateSlug: 'uttar-pradesh',
    kind: 'scholarship',
    defaultCategory: 'scholarship',
    domain: 'scholarship.up.gov.in',
    officialUrl: 'https://scholarship.up.gov.in',
    directApplyUrl: 'https://scholarship.up.gov.in',
    otrUrl: 'https://scholarship.up.gov.in'
  },
  {
    id: 'sch-bihar-pms-medhasoft',
    name: 'Bihar Post-Matric Scholarship (PMS Online) & Medhasoft Kanya Utthan',
    nameHi: 'बिहार PMS ऑनलाइन व मेधासॉफ्ट कन्या उत्थान छात्रवृत्ति पोर्टल',
    keywords: ['pmsonline', 'medhasoft', 'kanya utthan', 'bihar scholarship'],
    state: 'Bihar',
    stateSlug: 'bihar',
    kind: 'scholarship',
    defaultCategory: 'scholarship',
    domain: 'pmsonline.bihar.gov.in',
    officialUrl: 'https://pmsonline.bihar.gov.in',
    directApplyUrl: 'https://medhasoft.bihar.gov.in',
    otrUrl: 'https://pmsonline.bihar.gov.in'
  },
  {
    id: 'sch-mh-mahadbt-portal',
    name: 'MahaDBT (Aaple Sarkar DBT) Maharashtra Scholarship Portal',
    nameHi: 'महाडीबीटी (MahaDBT) महाराष्ट्र छात्रवृत्ति पोर्टल',
    keywords: ['mahadbt', 'aaple sarkar', 'maharashtra scholarship', 'rajarshi shahu'],
    state: 'Maharashtra',
    stateSlug: 'maharashtra',
    kind: 'scholarship',
    defaultCategory: 'scholarship',
    domain: 'mahadbt.maharashtra.gov.in',
    officialUrl: 'https://mahadbt.maharashtra.gov.in',
    directApplyUrl: 'https://mahadbt.maharashtra.gov.in',
    otrUrl: 'https://mahadbt.maharashtra.gov.in'
  },
  {
    id: 'sch-mp-mptaas-portal',
    name: 'MP MPTAAS & MP State Scholarship Portal 2.0',
    nameHi: 'मध्य प्रदेश MPTAAS एवं राज्य छात्रवृत्ति पोर्टल',
    keywords: ['mptaas', 'mp scholarship', 'medhavi vidyarthi', 'samagra scholarship'],
    state: 'Madhya Pradesh',
    stateSlug: 'madhya-pradesh',
    kind: 'scholarship',
    defaultCategory: 'scholarship',
    domain: 'tribal.mp.gov.in',
    officialUrl: 'https://www.tribal.mp.gov.in/MPTAAS',
    directApplyUrl: 'https://www.tribal.mp.gov.in/MPTAAS',
    otrUrl: 'https://scholarshipportal.mp.nic.in'
  },
  {
    id: 'sch-rj-sje-scholarship',
    name: 'Rajasthan SJE Post-Matric & CM Higher Education Scholarship',
    nameHi: 'राजस्थान सामाजिक न्याय (SJE) छात्रवृत्ति पोर्टल',
    keywords: ['sje rajasthan', 'rajasthan scholarship', 'cm higher education'],
    state: 'Rajasthan',
    stateSlug: 'rajasthan',
    kind: 'scholarship',
    defaultCategory: 'scholarship',
    domain: 'sje.rajasthan.gov.in',
    officialUrl: 'https://sje.rajasthan.gov.in',
    directApplyUrl: 'https://sso.rajasthan.gov.in',
    otrUrl: 'https://sso.rajasthan.gov.in/register'
  },
  {
    id: 'sch-odisha-state-scholarship',
    name: 'Odisha State Scholarship Portal (e-Medhabruti, Kalia, Post-Matric)',
    nameHi: 'ओडिशा राज्य छात्रवृत्ति पोर्टल (ई-मेधाब्रुति एवं पोस्ट मैट्रिक)',
    keywords: ['odisha scholarship', 'medhabruti', 'gopabandhu', 'vyasakabi'],
    state: 'Odisha',
    stateSlug: 'odisha',
    kind: 'scholarship',
    defaultCategory: 'scholarship',
    domain: 'scholarship.odisha.gov.in',
    officialUrl: 'https://scholarship.odisha.gov.in',
    directApplyUrl: 'https://scholarship.odisha.gov.in',
    otrUrl: 'https://scholarship.odisha.gov.in'
  },
  {
    id: 'sch-jharkhand-ekalyan',
    name: 'e-Kalyan Jharkhand Post-Matric Scholarship Portal',
    nameHi: 'ई-कल्याण झारखंड पोस्ट मैट्रिक छात्रवृत्ति पोर्टल',
    keywords: ['ekalyan', 'e-kalyan', 'jharkhand scholarship'],
    state: 'Jharkhand',
    stateSlug: 'jharkhand',
    kind: 'scholarship',
    defaultCategory: 'scholarship',
    domain: 'ekalyan.cgg.gov.in',
    officialUrl: 'https://ekalyan.cgg.gov.in',
    directApplyUrl: 'https://ekalyan.cgg.gov.in',
    otrUrl: 'https://ekalyan.cgg.gov.in'
  },
  {
    id: 'sch-wb-oasis-svmcm',
    name: 'West Bengal Oasis (SC/ST/OBC) & SVMCM Merit Scholarship Portals',
    nameHi: 'पश्चिम बंगाल ओएसिस (Oasis) एवं स्वामी विवेकानंद (SVMCM) छात्रवृत्ति पोर्टल',
    keywords: ['oasis', 'svmcm', 'aikyashree', 'bikash bhavan', 'west bengal scholarship'],
    state: 'West Bengal',
    stateSlug: 'west-bengal',
    kind: 'scholarship',
    defaultCategory: 'scholarship',
    domain: 'oasis.gov.in',
    officialUrl: 'https://oasis.gov.in',
    directApplyUrl: 'https://oasis.gov.in',
    otrUrl: 'https://svmcm.wbhed.gov.in'
  },
  {
    id: 'sch-gujarat-digital-mysy',
    name: 'Digital Gujarat & MYSY State Scholarship Portals',
    nameHi: 'डिजिटल गुजरात एवं MYSY छात्रवृत्ति पोर्टल',
    keywords: ['digital gujarat', 'mysy', 'gujarat scholarship', 'sebc scholarship'],
    state: 'Gujarat',
    stateSlug: 'gujarat',
    kind: 'scholarship',
    defaultCategory: 'scholarship',
    domain: 'digitalgujarat.gov.in',
    officialUrl: 'https://www.digitalgujarat.gov.in',
    directApplyUrl: 'https://www.digitalgujarat.gov.in',
    otrUrl: 'https://www.digitalgujarat.gov.in'
  },
  {
    id: 'sch-karnataka-ssp-vidyasiri',
    name: 'Karnataka SSP (State Scholarship Portal) & Vidyasiri',
    nameHi: 'कर्नाटक SSP राज्य छात्रवृत्ति एवं विद्यासिरी पोर्टल',
    keywords: ['ssp karnataka', 'vidyasiri', 'karnataka scholarship'],
    state: 'Karnataka',
    stateSlug: 'karnataka',
    kind: 'scholarship',
    defaultCategory: 'scholarship',
    domain: 'ssp.postmatric.karnataka.gov.in',
    officialUrl: 'https://ssp.postmatric.karnataka.gov.in',
    directApplyUrl: 'https://ssp.postmatric.karnataka.gov.in',
    otrUrl: 'https://ssp.postmatric.karnataka.gov.in'
  },
  {
    id: 'sch-haryana-delhi-punjab-cg',
    name: 'Haryana Har-Chhatravritti, Delhi e-District, Punjab & CG Scholarship Portals',
    nameHi: 'हरियाणा हर-छात्रवृत्ति, दिल्ली e-District, पंजाब व छत्तीसगढ़ छात्रवृत्ति पोर्टल',
    keywords: ['harchhatravritti', 'har-chhatravritti', 'edistrict delhi', 'ashirwad', 'cg post matric'],
    state: 'Haryana',
    stateSlug: 'haryana',
    kind: 'scholarship',
    defaultCategory: 'scholarship',
    domain: 'harchhatravritti.highereduhry.ac.in',
    officialUrl: 'https://harchhatravritti.highereduhry.ac.in',
    directApplyUrl: 'https://harchhatravritti.highereduhry.ac.in',
    otrUrl: 'https://edistrict.delhigovt.nic.in'
  },
  {
    id: 'sch-south-india-ap-tg-kl-tn',
    name: 'AP Jnanabhumi, Telangana ePASS, Kerala eGrantz & TN UMIS Scholarships',
    nameHi: 'AP ज्ञानभूमि, तेलंगाना ePASS, केरल eGrantz व तमिलनाडु UMIS छात्रवृत्ति',
    keywords: ['jnanabhumi', 'epass', 'egrantz', 'umis', 'pudhumai penn', 'vidya deevena'],
    state: 'Andhra Pradesh',
    stateSlug: 'andhra-pradesh',
    kind: 'scholarship',
    defaultCategory: 'scholarship',
    domain: 'jnanabhumi.ap.gov.in',
    officialUrl: 'https://jnanabhumi.ap.gov.in',
    directApplyUrl: 'https://telanganaepass.cgg.gov.in',
    otrUrl: 'https://egrantz.kerala.gov.in'
  },

  // --- Central & All-State Government Admission & Entrance Portals ---
  {
    id: 'adm-central-ignou-nios',
    name: 'IGNOU Jan 2027 Samarth & NIOS Open Schooling Admission Portals',
    nameHi: 'इग्नू (IGNOU) जनवरी 2027 एवं NIOS ओपन स्कूल प्रवेश पोर्टल',
    keywords: ['ignou', 'ignou admission', 're-registration ignou', 'nios', 'sdmis', 'open schooling'],
    state: 'All India (Central)',
    stateSlug: 'all-india',
    kind: 'admission',
    defaultCategory: 'admission',
    domain: 'ignouadmission.samarth.edu.in',
    officialUrl: 'https://ignouadmission.samarth.edu.in',
    directApplyUrl: 'https://ignouadmission.samarth.edu.in',
    otrUrl: 'https://sdmis.nios.ac.in'
  },
  {
    id: 'adm-central-nic-josaa-mcc',
    name: 'NIC Central e-Counselling (JoSAA, CSAB, MCC Medical & AYUSH)',
    nameHi: 'राष्ट्रीय ई-काउंसलिंग पोर्टल (JoSAA, CSAB, MCC मेडिकल व आयुष)',
    keywords: ['admissions.nic.in', 'josaa', 'csab', 'mcc', 'aaccc', 'ayush counselling'],
    state: 'All India (Central)',
    stateSlug: 'all-india',
    kind: 'admission',
    defaultCategory: 'admission',
    domain: 'admissions.nic.in',
    officialUrl: 'https://admissions.nic.in',
    directApplyUrl: 'https://admissions.nic.in',
    otrUrl: 'https://admissions.nic.in'
  },
  {
    id: 'adm-central-gate-aiims-sainik',
    name: 'GATE 2027 (IIT Madras), AIIMS INI-CET/Nursing & NTA AISSEE Sainik School',
    nameHi: 'GATE 2027, AIIMS प्रवेश व सैनिक स्कूल (AISSEE) पोर्टल',
    keywords: ['gate 2027', 'iit jam', 'aissee', 'sainik school', 'navodaya', 'jnvst', 'ini cet'],
    state: 'All India (Central)',
    stateSlug: 'all-india',
    kind: 'admission',
    defaultCategory: 'admission',
    domain: 'gate2027.iitm.ac.in',
    officialUrl: 'https://gate2027.iitm.ac.in',
    directApplyUrl: 'https://gate2027.iitm.ac.in',
    otrUrl: 'https://exams.nta.nic.in/sainik-school-society/'
  },
  {
    id: 'adm-up-jeecup-iti-deled',
    name: 'UP JEECUP Polytechnic 2027, UP D.El.Ed & ITI Admission Portals',
    nameHi: 'यूपी पॉलिटेक्निक (JEECUP 2027), D.El.Ed व ITI प्रवेश पोर्टल',
    keywords: ['jeecup', 'up polytechnic', 'up deled', 'up iti', 'up bed'],
    state: 'Uttar Pradesh',
    stateSlug: 'uttar-pradesh',
    kind: 'admission',
    defaultCategory: 'admission',
    domain: 'jeecup.admissions.nic.in',
    officialUrl: 'https://jeecup.admissions.nic.in',
    directApplyUrl: 'https://jeecup.admissions.nic.in',
    otrUrl: 'https://admissions.nic.in'
  },
  {
    id: 'adm-delhi-doe-ipu',
    name: 'Delhi DoE Nursery/RTE EWS-DG & GGSIPU University Admissions',
    nameHi: 'दिल्ली शिक्षा निदेशालय (EWS/DG/नर्सरी) व IP यूनिवर्सिटी प्रवेश',
    keywords: ['edudel', 'delhi nursery', 'ews dg', 'ggsipu', 'ipu admission', 'delhi admission'],
    state: 'Delhi (NCT)',
    stateSlug: 'delhi',
    kind: 'admission',
    defaultCategory: 'admission',
    domain: 'edudel.nic.in',
    officialUrl: 'https://www.edudel.nic.in',
    directApplyUrl: 'https://www.edudel.nic.in',
    otrUrl: 'https://ipu.admissions.nic.in'
  },
  {
    id: 'adm-bihar-bceceb-deled',
    name: 'Bihar BCECEB (Polytechnic, ITI, Engg) & BSEB D.El.Ed Admission',
    nameHi: 'बिहार BCECEB पॉलिटेक्निक / ITI व बिहार D.El.Ed प्रवेश पोर्टल',
    keywords: ['bceceb', 'bihar polytechnic', 'bihar iti', 'bihar deled', 'dcece'],
    state: 'Bihar',
    stateSlug: 'bihar',
    kind: 'admission',
    defaultCategory: 'admission',
    domain: 'bceceboard.bihar.gov.in',
    officialUrl: 'https://bceceboard.bihar.gov.in',
    directApplyUrl: 'https://bceceboard.bihar.gov.in',
    otrUrl: 'https://bceceboard.bihar.gov.in'
  },
  {
    id: 'adm-mh-dte-cap',
    name: 'Maharashtra DTE CAP (Diploma, Engineering, Pharmacy, B.Ed) Portals',
    nameHi: 'महाराष्ट्र DTE CAP (डिप्लोमा, इंजीनियरिंग, फार्मेसी, CET) प्रवेश',
    keywords: ['dte maharashtra', 'mht cet', 'maharashtra cap', 'maharashtra polytechnic'],
    state: 'Maharashtra',
    stateSlug: 'maharashtra',
    kind: 'admission',
    defaultCategory: 'admission',
    domain: 'dte.maharashtra.gov.in',
    officialUrl: 'https://dte.maharashtra.gov.in',
    directApplyUrl: 'https://dte.maharashtra.gov.in',
    otrUrl: 'https://dte.maharashtra.gov.in'
  },
  {
    id: 'adm-gj-gcas-acpc',
    name: 'Gujarat Common Admission Services (GCAS) & ACPC Technical Counselling',
    nameHi: 'गुजरात कॉमन एडमिशन (GCAS) व ACPC तकनीकी प्रवेश पोर्टल',
    keywords: ['gcas', 'acpc gujarat', 'gujarat admission', 'gujcet'],
    state: 'Gujarat',
    stateSlug: 'gujarat',
    kind: 'admission',
    defaultCategory: 'admission',
    domain: 'gcas.gujgov.edu.in',
    officialUrl: 'https://gcas.gujgov.edu.in',
    directApplyUrl: 'https://gcas.gujgov.edu.in',
    otrUrl: 'https://acpc.gujarat.gov.in'
  },
  {
    id: 'adm-wb-odisha-mp-rj',
    name: 'WBJEEB, SAMS Odisha, MP DTE / e-Pravesh & Rajasthan HTE Admissions',
    nameHi: 'WBJEEB, SAMS ओडिशा, MP e-Pravesh/DTE व राजस्थान HTE प्रवेश',
    keywords: ['wbjee', 'wbjeeb', 'sams odisha', 'dte mp', 'epravesh', 'hte rajasthan', 'reap', 'ptet'],
    state: 'West Bengal',
    stateSlug: 'west-bengal',
    kind: 'admission',
    defaultCategory: 'admission',
    domain: 'wbjeeb.nic.in',
    officialUrl: 'https://wbjeeb.nic.in',
    directApplyUrl: 'https://www.samsodisha.gov.in',
    otrUrl: 'https://dte.mponline.gov.in'
  },
  {
    id: 'adm-south-ka-ap-tg-kl-tn',
    name: 'KEA Karnataka, AP APSCHE, TG DOST/EAPCET, Kerala KEAM & TN Medical/DTE',
    nameHi: 'कर्नाटक KEA, AP APSCHE, तेलंगाना DOST, केरल KEAM व तमिलनाडु प्रवेश',
    keywords: ['kcet', 'kea', 'apsche', 'eapcet', 'dost telangana', 'keam', 'cee kerala', 'tnhealth'],
    state: 'Kerala',
    stateSlug: 'kerala',
    kind: 'admission',
    defaultCategory: 'admission',
    domain: 'cee.kerala.gov.in',
    officialUrl: 'https://cee.kerala.gov.in',
    directApplyUrl: 'https://cets.apsche.ap.gov.in',
    otrUrl: 'https://dost.cgg.gov.in'
  },
  {
    id: 'adm-north-east-hr-pb-jh-cg-uk-as',
    name: 'Haryana HSTES, Punjab DHE, Jharkhand JCECEB, CG Vyapam, UK Samarth & Assam DTE',
    nameHi: 'हरियाणा HSTES, पंजाब DHE, झारखंड JCECEB, छत्तीसगढ़ व्यापम, UK समर्थ व असम DTE',
    keywords: ['hstesharyana', 'techadmissionshry', 'admission punjab', 'jceceb', 'cg vyapam', 'ukadmission', 'dte assam'],
    state: 'Haryana',
    stateSlug: 'haryana',
    kind: 'admission',
    defaultCategory: 'admission',
    domain: 'techadmissionshry.gov.in',
    officialUrl: 'https://techadmissionshry.gov.in',
    directApplyUrl: 'https://jceceb.jharkhand.gov.in',
    otrUrl: 'https://ukadmission.samarth.ac.in'
  },
  {
    id: 'sch-dst-inspire-ksb-pmss',
    name: 'DST INSPIRE SHE, Kendriya Sainik Board (PMSS) & UGC Single Girl Child Portals',
    nameHi: 'DST INSPIRE छात्रवृत्ति, केंद्रीय सैनिक बोर्ड (PMSS) व UGC पोर्टल',
    keywords: ['inspire scholarship', 'online-inspire', 'ksb', 'pmss', 'single girl child', 'savithribai'],
    state: 'All India (Central)',
    stateSlug: 'all-india',
    kind: 'scholarship',
    defaultCategory: 'scholarship',
    domain: 'online-inspire.gov.in',
    officialUrl: 'https://online-inspire.gov.in',
    directApplyUrl: 'https://ksb.gov.in',
    otrUrl: 'https://ugc.ac.in'
  },
  {
    id: 'sch-hp-uk-jk-ladakh',
    name: 'Himachal HP ePASS, Uttarakhand eScholarship & J&K Social Welfare Portals',
    nameHi: 'हिमाचल HP ePASS, उत्तराखंड eScholarship व J&K छात्रवृत्ति पोर्टल',
    keywords: ['hpepass', 'hp epass', 'escholarship uk', 'uttarakhand scholarship', 'pmsss', 'jksocialwelfare'],
    state: 'Uttarakhand',
    stateSlug: 'uttarakhand',
    kind: 'scholarship',
    defaultCategory: 'scholarship',
    domain: 'escholarship.uk.gov.in',
    officialUrl: 'https://escholarship.uk.gov.in',
    directApplyUrl: 'https://hpepass.cgg.gov.in',
    otrUrl: 'https://jksocialwelfare.nic.in'
  },
  {
    id: 'sch-assam-ne-goa',
    name: 'Assam DHE Merit/Banikanta Kakati, Goa DHE Bursary & North-East Scholarship Portals',
    nameHi: 'असम DHE छात्रवृत्ति, गोवा DHE बर्सरी व पूर्वोत्तर राज्य छात्रवृत्ति पोर्टल',
    keywords: ['dhe assam', 'banikanta kakati', 'goa bursary', 'dhe goa', 'tripura scholarship'],
    state: 'Assam',
    stateSlug: 'assam',
    kind: 'scholarship',
    defaultCategory: 'scholarship',
    domain: 'directorateofhighereducation.assam.gov.in',
    officialUrl: 'https://directorateofhighereducation.assam.gov.in',
    directApplyUrl: 'https://dhe.goa.gov.in',
    otrUrl: 'https://scholarships.gov.in/otrapplication/#/login-page'
  },
  {
    id: 'sch-socialjustice-tribal-minority',
    name: 'PM-YASASVI, SHRESHTHA, SC/ST Top Class & National Fellowship Portals',
    nameHi: 'PM-YASASVI, श्रेष्ठ व SC/ST टॉप क्लास एवं नेशनल फेलोशिप पोर्टल',
    keywords: ['pm-yasasvi', 'yasasvi', 'shreshtha', 'nfst', 'top class sc', 'socialjustice'],
    state: 'All India (Central)',
    stateSlug: 'all-india',
    kind: 'scholarship',
    defaultCategory: 'scholarship',
    domain: 'socialjustice.gov.in',
    officialUrl: 'https://socialjustice.gov.in',
    directApplyUrl: 'https://tribal.gov.in',
    otrUrl: 'https://scholarships.gov.in/otrapplication/#/login-page'
  },
  {
    id: 'adm-kvs-nvs-rte',
    name: 'Kendriya Vidyalaya (KVS), Navodaya Vidyalaya & UP RTE 25% School Admission Portals',
    nameHi: 'केंद्रीय विद्यालय (KVS), नवोदय व यूपी RTE 25% निःशुल्क स्कूल प्रवेश पोर्टल',
    keywords: ['kvs admission', 'kvsonlineadmission', 'rte25', 'up rte', 'navodaya'],
    state: 'All India (Central)',
    stateSlug: 'all-india',
    kind: 'admission',
    defaultCategory: 'admission',
    domain: 'kvsonlineadmission.kvs.gov.in',
    officialUrl: 'https://kvsangathan.nic.in',
    directApplyUrl: 'https://kvsonlineadmission.kvs.gov.in',
    otrUrl: 'https://rte25.upsdc.gov.in'
  },
  {
    id: 'adm-iitjam-du-csas',
    name: 'IIT JAM 2027 (IIT Kharagpur), Delhi University CSAS & BHU Admission Portals',
    nameHi: 'IIT JAM 2027, दिल्ली विश्वविद्यालय (DU CSAS) व BHU प्रवेश पोर्टल',
    keywords: ['iit jam', 'joaps', 'du csas', 'uod admission', 'bhu admission'],
    state: 'Delhi (NCT)',
    stateSlug: 'delhi',
    kind: 'admission',
    defaultCategory: 'admission',
    domain: 'admission.uod.ac.in',
    officialUrl: 'https://admission.uod.ac.in',
    directApplyUrl: 'https://jam.iitkgp.ac.in',
    otrUrl: 'https://www.bhu.ac.in'
  },
  {
    id: 'adm-jk-hp-goa-chd-ne',
    name: 'JKBOPEE (J&K/Ladakh), HPU/HPTU Himachal, Goa DTE, Chandigarh DHE & NE Universities',
    nameHi: 'JKBOPEE (J&K), हिमाचल HPU/HPTU, गोवा DTE, चंडीगढ़ DHE व पूर्वोत्तर विश्वविद्यालय',
    keywords: ['jkbopee', 'hpuniv', 'himtu', 'dte goa', 'dhe chandigarh', 'tripurauniv'],
    state: 'Jammu & Kashmir',
    stateSlug: 'jammu-kashmir',
    kind: 'admission',
    defaultCategory: 'admission',
    domain: 'jkbopee.gov.in',
    officialUrl: 'https://www.jkbopee.gov.in',
    directApplyUrl: 'https://dte.goa.gov.in',
    otrUrl: 'https://dhe.chd.gov.in'
  },
  {
    id: 'adm-tn-tg-cg-pb-as',
    name: 'TN DTE/Medical, Telangana DOST, CG DTE, Punjab Higher Edu & Assam DTE Admissions',
    nameHi: 'तमिलनाडु DTE, तेलंगाना DOST, छत्तीसगढ़ DTE, पंजाब व असम DTE प्रवेश पोर्टल',
    keywords: ['dte tn', 'tnhealth', 'tgche', 'cgdteraipur', 'admission punjab', 'dte assam'],
    state: 'Tamil Nadu',
    stateSlug: 'tamil-nadu',
    kind: 'admission',
    defaultCategory: 'admission',
    domain: 'dte.tn.gov.in',
    officialUrl: 'https://dte.tn.gov.in/',
    directApplyUrl: 'https://dost.cgg.gov.in',
    otrUrl: 'https://cgdteraipur.cgstate.gov.in'
  },
  {
    id: 'central-clat-nlu',
    name: 'CLAT Consortium (NLUs Law Entrance)',
    nameHi: 'CLAT कंसोर्टियम (नेशनल लॉ यूनिवर्सिटी)',
    keywords: ['clat', 'nlu', 'consortiumofnlus'],
    state: 'All India (Central)',
    stateSlug: 'all-india',
    kind: 'admit_result',
    defaultCategory: 'admission',
    domain: 'consortiumofnlus.ac.in',
    officialUrl: 'https://consortiumofnlus.ac.in',
    directApplyUrl: 'https://consortiumofnlus.ac.in',
    otrUrl: 'https://consortiumofnlus.ac.in'
  },
  {
    id: 'central-cat-iim',
    name: 'IIM CAT Official Portal',
    nameHi: 'IIM CAT आधिकारिक पोर्टल',
    keywords: ['iim cat', 'cat exam', 'cat admit card', 'cat result'],
    state: 'All India (Central)',
    stateSlug: 'all-india',
    kind: 'admit_result',
    defaultCategory: 'admission',
    domain: 'iimcat.ac.in',
    officialUrl: 'https://iimcat.ac.in',
    directApplyUrl: 'https://iimcat.ac.in',
    otrUrl: 'https://iimcat.ac.in'
  },
  {
    id: 'central-jee-adv',
    name: 'JEE Advanced (IITs)',
    nameHi: 'JEE Advanced (IIT प्रवेश)',
    keywords: ['jee advanced', 'jee adv', 'jeeadv'],
    state: 'All India (Central)',
    stateSlug: 'all-india',
    kind: 'admit_result',
    defaultCategory: 'admission',
    domain: 'jeeadv.ac.in',
    officialUrl: 'https://jeeadv.ac.in',
    directApplyUrl: 'https://jeeadv.ac.in',
    otrUrl: 'https://jeeadv.ac.in'
  },
  {
    id: 'up-allahabad-high-court',
    name: 'High Court of Judicature at Allahabad',
    nameHi: 'इलाहाबाद उच्च न्यायालय भर्ती व एडमिट कार्ड',
    keywords: ['allahabad high court', 'ahc ro', 'ahc aro', 'ahc stenographer', 'high court'],
    state: 'Uttar Pradesh',
    stateSlug: 'uttar-pradesh',
    kind: 'permanent',
    defaultCategory: 'permanent',
    domain: 'allahabadhighcourt.in',
    officialUrl: 'https://allahabadhighcourt.in',
    directApplyUrl: 'https://allahabadhighcourt.in',
    otrUrl: 'https://allahabadhighcourt.in'
  },
  {
    id: 'central-employment-news',
    name: 'Employment News (Rozgar Samachar)',
    nameHi: 'रोज़गार समाचार (Employment News)',
    keywords: ['employment news', 'rozgar samachar'],
    state: 'All India (Central)',
    stateSlug: 'all-india',
    kind: 'permanent',
    defaultCategory: 'permanent',
    domain: 'employmentnews.gov.in',
    officialUrl: 'https://employmentnews.gov.in',
    directApplyUrl: 'https://employmentnews.gov.in',
    otrUrl: 'https://employmentnews.gov.in'
  },
  {
    id: 'central-ncs-portal',
    name: 'National Career Service (NCS)',
    nameHi: 'नेशनल करियर सर्विस (NCS)',
    keywords: ['national career service', 'ncs portal'],
    state: 'All India (Central)',
    stateSlug: 'all-india',
    kind: 'permanent',
    defaultCategory: 'permanent',
    domain: 'ncs.gov.in',
    officialUrl: 'https://www.ncs.gov.in',
    directApplyUrl: 'https://www.ncs.gov.in',
    otrUrl: 'https://www.ncs.gov.in'
  },
  {
    id: 'central-indian-air-force',
    name: 'Indian Air Force (Agniveervayu & AFCAT)',
    nameHi: 'भारतीय वायु सेना (अग्निवीरवायु व AFCAT)',
    keywords: ['indian air force', 'afcat', 'agniveervayu'],
    state: 'All India (Central)',
    stateSlug: 'all-india',
    kind: 'permanent',
    defaultCategory: 'permanent',
    domain: 'indianairforce.nic.in',
    officialUrl: 'https://indianairforce.nic.in',
    directApplyUrl: 'https://indianairforce.nic.in',
    otrUrl: 'https://indianairforce.nic.in'
  },
  {
    id: 'central-powergrid',
    name: 'POWERGRID (PGCIL Maharatna PSU)',
    nameHi: 'पावरग्रिड (PGCIL महारत्न PSU)',
    keywords: ['powergrid', 'pgcil'],
    state: 'All India (Central)',
    stateSlug: 'all-india',
    kind: 'permanent',
    defaultCategory: 'permanent',
    domain: 'powergrid.in',
    officialUrl: 'https://www.powergrid.in',
    directApplyUrl: 'https://www.powergrid.in',
    otrUrl: 'https://www.powergrid.in'
  },
  // --- Dedicated Verified LIVE 200 OK Metro, Research, Defence PSU, High Courts & NE PSCs ---
  {
    id: 'up-upmrc-metro',
    name: 'UPMRC — Uttar Pradesh Metro Rail Corporation',
    nameHi: 'UPMRC — उत्तर प्रदेश मेट्रो रेल कॉर्पोरेशन',
    keywords: ['upmrc', 'up metro', 'upmetrorail', 'lucknow metro'],
    state: 'Uttar Pradesh',
    stateSlug: 'uttar-pradesh',
    kind: 'permanent',
    defaultCategory: 'permanent',
    domain: 'upmetrorail.com',
    officialUrl: 'https://upmetrorail.com',
    directApplyUrl: 'https://upmetrorail.com',
    otrUrl: 'https://upmetrorail.com'
  },
  {
    id: 'central-csir-hrdg',
    name: 'CSIR HRDG — Human Resource Development Group',
    nameHi: 'CSIR HRDG — वैज्ञानिक तथा औद्योगिक अनुसंधान परिषद',
    keywords: ['csir hrdg', 'csirhrdg', 'csir net', 'csir fellowship'],
    state: 'All India (Central)',
    stateSlug: 'all-india',
    kind: 'permanent',
    defaultCategory: 'permanent',
    domain: 'csirhrdg.res.in',
    officialUrl: 'https://csirhrdg.res.in',
    directApplyUrl: 'https://csirhrdg.res.in',
    otrUrl: 'https://csirhrdg.res.in'
  },
  {
    id: 'central-barc',
    name: 'BARC — Bhabha Atomic Research Centre',
    nameHi: 'BARC — भाभा परमाणु अनुसंधान केंद्र',
    keywords: ['barc', 'bhabha atomic', 'barc recruitment'],
    state: 'All India (Central)',
    stateSlug: 'all-india',
    kind: 'permanent',
    defaultCategory: 'permanent',
    domain: 'barc.gov.in',
    officialUrl: 'https://www.barc.gov.in',
    directApplyUrl: 'https://www.barc.gov.in',
    otrUrl: 'https://www.barc.gov.in'
  },
  {
    id: 'central-hal-india',
    name: 'HAL — Hindustan Aeronautics Limited',
    nameHi: 'HAL — हिंदुस्तान एयरोनॉटिक्स लिमिटेड',
    keywords: ['hal', 'hindustan aeronautics', 'hal india'],
    state: 'All India (Central)',
    stateSlug: 'all-india',
    kind: 'permanent',
    defaultCategory: 'permanent',
    domain: 'hal-india.co.in',
    officialUrl: 'https://hal-india.co.in',
    directApplyUrl: 'https://hal-india.co.in',
    otrUrl: 'https://hal-india.co.in'
  },
  {
    id: 'court-delhi-high-court',
    name: 'Delhi High Court Recruitment',
    nameHi: 'दिल्ली उच्च न्यायालय भर्ती पोर्टल',
    keywords: ['delhi high court', 'delhihighcourt', 'dhc recruitment'],
    state: 'Delhi',
    stateSlug: 'delhi',
    kind: 'permanent',
    defaultCategory: 'permanent',
    domain: 'delhihighcourt.nic.in',
    officialUrl: 'https://delhihighcourt.nic.in',
    directApplyUrl: 'https://delhihighcourt.nic.in',
    otrUrl: 'https://delhihighcourt.nic.in'
  },
  {
    id: 'court-rajasthan-high-court',
    name: 'Rajasthan High Court (HCRAJ)',
    nameHi: 'राजस्थान उच्च न्यायालय (HCRAJ)',
    keywords: ['rajasthan high court', 'hcraj', 'jodhpur high court'],
    state: 'Rajasthan',
    stateSlug: 'rajasthan',
    kind: 'permanent',
    defaultCategory: 'permanent',
    domain: 'hcraj.nic.in',
    officialUrl: 'https://hcraj.nic.in',
    directApplyUrl: 'https://hcraj.nic.in',
    otrUrl: 'https://hcraj.nic.in'
  },
  {
    id: 'arunachal-apssb',
    name: 'APSSB — Arunachal Pradesh Staff Selection Board',
    nameHi: 'APSSB — अरुणाचल प्रदेश कर्मचारी चयन बोर्ड',
    keywords: ['apssb', 'apssb arunachal', 'arunachal apssb', 'arunachal staff selection'],
    state: 'Arunachal Pradesh',
    stateSlug: 'arunachal-pradesh',
    kind: 'permanent',
    defaultCategory: 'permanent',
    domain: 'apssb.nic.in',
    officialUrl: 'https://apssb.nic.in',
    directApplyUrl: 'https://apssb.nic.in',
    otrUrl: 'https://apssb.nic.in'
  },
  {
    id: 'nagaland-npsc',
    name: 'NPSC — Nagaland Public Service Commission',
    nameHi: 'NPSC — नागालैंड लोक सेवा आयोग',
    keywords: ['npsc', 'npsc nagaland', 'nagaland npsc', 'nagaland psc', 'nagaland public service'],
    state: 'Nagaland',
    stateSlug: 'nagaland',
    kind: 'permanent',
    defaultCategory: 'permanent',
    domain: 'npsc.nagaland.gov.in',
    officialUrl: 'https://npsc.nagaland.gov.in',
    directApplyUrl: 'https://npsc.nagaland.gov.in',
    otrUrl: 'https://npsc.nagaland.gov.in'
  },

  // =========================================================================
  // 10. COMPLETE 28 STATES & 8 UTs — DEDICATED PSC, RECRUITMENT & NHM/SAMVIDA
  // =========================================================================
  {
    id: 'central-nhm-hub',
    name: 'National Health Mission (NHM) Central Portal',
    nameHi: 'राष्ट्रीय स्वास्थ्य मिशन (NHM) केंद्रीय पोर्टल',
    keywords: ['nhm india', 'national health mission', 'nrhm', 'nhm hub'],
    state: 'All India (Central)',
    stateSlug: 'all-india',
    kind: 'samvida',
    defaultCategory: 'samvida',
    domain: 'nhm.gov.in',
    officialUrl: 'https://nhm.gov.in',
    directApplyUrl: 'https://nhm.gov.in',
    otrUrl: 'https://nhm.gov.in'
  },
  // Manipur
  {
    id: 'mn-mpsc-permanent',
    name: 'Manipur Public Service Commission (MPSC Manipur)',
    nameHi: 'मणिपुर लोक सेवा आयोग (MPSC Manipur)',
    keywords: ['mpsc manipur', 'manipur psc', 'mpscmanipur'],
    state: 'Manipur',
    stateSlug: 'manipur',
    kind: 'permanent',
    defaultCategory: 'permanent',
    domain: 'mpscmanipur.gov.in',
    officialUrl: 'https://mpscmanipur.gov.in',
    directApplyUrl: 'https://mpscmanipur.gov.in',
    otrUrl: 'https://mpscmanipur.gov.in'
  },
  {
    id: 'mn-nhm-samvida',
    name: 'National Health Mission (NHM) Manipur',
    nameHi: 'राष्ट्रीय स्वास्थ्य मिशन (NHM) मणिपुर',
    keywords: ['nhm manipur', 'nrhm manipur', 'manipur health samvida'],
    state: 'Manipur',
    stateSlug: 'manipur',
    kind: 'samvida',
    defaultCategory: 'samvida',
    domain: 'nrhmmanipur.org',
    officialUrl: 'https://nrhmmanipur.org',
    directApplyUrl: 'https://nrhmmanipur.org',
    otrUrl: 'https://nrhmmanipur.org'
  },
  // Meghalaya
  {
    id: 'ml-mpsc-permanent',
    name: 'Meghalaya Public Service Commission (MPSC Meghalaya)',
    nameHi: 'मेघालय लोक सेवा आयोग (MPSC Meghalaya)',
    keywords: ['mpsc meghalaya', 'meghalaya psc', 'meghalaya recruitment'],
    state: 'Meghalaya',
    stateSlug: 'meghalaya',
    kind: 'permanent',
    defaultCategory: 'permanent',
    domain: 'mpsc.nic.in',
    officialUrl: 'https://mpsc.nic.in',
    directApplyUrl: 'https://mpsc.nic.in',
    otrUrl: 'https://mpsc.nic.in'
  },
  {
    id: 'ml-hrmis-nhm-samvida',
    name: 'NHM Meghalaya e-HRMIS Recruitment Portal',
    nameHi: 'NHM मेघालय e-HRMIS संविदा भर्ती पोर्टल',
    keywords: ['nhm meghalaya', 'hrmis meghalaya', 'meghalaya health samvida'],
    state: 'Meghalaya',
    stateSlug: 'meghalaya',
    kind: 'samvida',
    defaultCategory: 'samvida',
    domain: 'hrmismeghalaya.in',
    officialUrl: 'https://hrmismeghalaya.in',
    directApplyUrl: 'https://hrmismeghalaya.in',
    otrUrl: 'https://hrmismeghalaya.in'
  },
  // Mizoram
  {
    id: 'mz-mpsc-permanent',
    name: 'Mizoram Public Service Commission (MPSC Mizoram)',
    nameHi: 'मिजोरम लोक सेवा आयोग (MPSC Mizoram)',
    keywords: ['mpsc mizoram', 'mizoram psc', 'mizoram recruitment'],
    state: 'Mizoram',
    stateSlug: 'mizoram',
    kind: 'permanent',
    defaultCategory: 'permanent',
    domain: 'mpsc.mizoram.gov.in',
    officialUrl: 'https://mpsc.mizoram.gov.in',
    directApplyUrl: 'https://mpsc.mizoram.gov.in',
    otrUrl: 'https://mpsc.mizoram.gov.in'
  },
  {
    id: 'mz-nhm-samvida',
    name: 'National Health Mission (NHM) Mizoram',
    nameHi: 'राष्ट्रीय स्वास्थ्य मिशन (NHM) मिजोरम',
    keywords: ['nhm mizoram', 'mizoram health samvida'],
    state: 'Mizoram',
    stateSlug: 'mizoram',
    kind: 'samvida',
    defaultCategory: 'samvida',
    domain: 'nhm.mizoram.gov.in',
    officialUrl: 'https://nhm.mizoram.gov.in',
    directApplyUrl: 'https://nhm.mizoram.gov.in',
    otrUrl: 'https://nhm.mizoram.gov.in'
  },
  // Sikkim
  {
    id: 'sk-gov-permanent',
    name: 'Government of Sikkim Official Portal (SPSC & Dept Vacancies)',
    nameHi: 'सिक्किम सरकार आधिकारिक पोर्टल (SPSC व विभागीय भर्तियां)',
    keywords: ['sikkim govt', 'sikkim psc', 'spsc sikkim', 'sikkim recruitment'],
    state: 'Sikkim',
    stateSlug: 'sikkim',
    kind: 'permanent',
    defaultCategory: 'permanent',
    domain: 'sikkim.gov.in',
    officialUrl: 'https://www.sikkim.gov.in',
    directApplyUrl: 'https://www.sikkim.gov.in',
    otrUrl: 'https://www.sikkim.gov.in'
  },
  {
    id: 'sk-health-samvida',
    name: 'Sikkim Health & Family Welfare Department (NHM)',
    nameHi: 'सिक्किम स्वास्थ्य एवं परिवार कल्याण विभाग (NHM)',
    keywords: ['sikkim health', 'sikkim nhm', 'sikkim samvida'],
    state: 'Sikkim',
    stateSlug: 'sikkim',
    kind: 'samvida',
    defaultCategory: 'samvida',
    domain: 'sikkim.gov.in',
    officialUrl: 'https://www.sikkim.gov.in/departments/health-family-welfare-department',
    directApplyUrl: 'https://www.sikkim.gov.in/departments/health-family-welfare-department',
    otrUrl: 'https://www.sikkim.gov.in/departments/health-family-welfare-department'
  },
  // Andaman & Nicobar
  {
    id: 'an-erecruitment-permanent',
    name: 'Andaman & Nicobar Administration eRecruitment Portal',
    nameHi: 'अंडमान एवं निकोबार प्रशासन ई-भर्ती पोर्टल',
    keywords: ['andaman recruitment', 'andaman nicobar', 'erecruitment andaman'],
    state: 'Andaman & Nicobar',
    stateSlug: 'andaman-nicobar',
    kind: 'permanent',
    defaultCategory: 'permanent',
    domain: 'erecruitment.andamannicobar.gov.in',
    officialUrl: 'https://erecruitment.andamannicobar.gov.in',
    directApplyUrl: 'https://erecruitment.andamannicobar.gov.in',
    otrUrl: 'https://erecruitment.andamannicobar.gov.in'
  },
  {
    id: 'an-admin-samvida',
    name: 'Andaman & Nicobar UT Official Portal (Contractual & Health)',
    nameHi: 'अंडमान एवं निकोबार आधिकारिक पोर्टल (संविदा व स्वास्थ्य)',
    keywords: ['andaman nhm', 'andaman samvida', 'andaman administration'],
    state: 'Andaman & Nicobar',
    stateSlug: 'andaman-nicobar',
    kind: 'samvida',
    defaultCategory: 'samvida',
    domain: 'andamannicobar.gov.in',
    officialUrl: 'https://andamannicobar.gov.in',
    directApplyUrl: 'https://andamannicobar.gov.in',
    otrUrl: 'https://andamannicobar.gov.in'
  },
  // Dadra & Nagar Haveli and Daman & Diu
  {
    id: 'dnhdd-dnh-permanent',
    name: 'Dadra & Nagar Haveli Official UT Recruitment Portal',
    nameHi: 'दादरा एवं नगर हवेली आधिकारिक भर्ती पोर्टल',
    keywords: ['dnh', 'dadra nagar haveli', 'silvassa recruitment'],
    state: 'Dadra & Nagar Haveli and Daman & Diu',
    stateSlug: 'dnh-dd',
    kind: 'permanent',
    defaultCategory: 'permanent',
    domain: 'dnh.gov.in',
    officialUrl: 'https://dnh.gov.in',
    directApplyUrl: 'https://dnh.gov.in',
    otrUrl: 'https://dnh.gov.in'
  },
  {
    id: 'dnhdd-ddd-samvida',
    name: 'Daman & Diu Official UT Portal (Health & Contractual)',
    nameHi: 'दमन एवं दीव आधिकारिक पोर्टल (स्वास्थ्य व संविदा)',
    keywords: ['daman diu', 'ddd gov', 'dnh dd nhm', 'daman samvida'],
    state: 'Dadra & Nagar Haveli and Daman & Diu',
    stateSlug: 'dnh-dd',
    kind: 'samvida',
    defaultCategory: 'samvida',
    domain: 'ddd.gov.in',
    officialUrl: 'https://ddd.gov.in',
    directApplyUrl: 'https://ddd.gov.in',
    otrUrl: 'https://ddd.gov.in'
  },
  // Ladakh
  {
    id: 'la-lahdssrb-permanent',
    name: 'LAHD-SSRB Leh Recruitment Board (Ladakh)',
    nameHi: 'लद्दाख अधीनस्थ सेवा भर्ती बोर्ड (LAHD-SSRB लेह)',
    keywords: ['lahdssrb', 'ladakh ssrb', 'leh recruitment', 'ladakh govt job'],
    state: 'Ladakh',
    stateSlug: 'ladakh',
    kind: 'permanent',
    defaultCategory: 'permanent',
    domain: 'lahdssrb.in',
    officialUrl: 'https://www.lahdssrb.in',
    directApplyUrl: 'https://www.lahdssrb.in',
    otrUrl: 'https://www.lahdssrb.in'
  },
  {
    id: 'la-nhm-samvida',
    name: 'National Health Mission (NHM) Ladakh',
    nameHi: 'राष्ट्रीय स्वास्थ्य मिशन (NHM) लद्दाख',
    keywords: ['nhm ladakh', 'ladakh health samvida', 'ladakh contractual'],
    state: 'Ladakh',
    stateSlug: 'ladakh',
    kind: 'samvida',
    defaultCategory: 'samvida',
    domain: 'nhmladakh.in',
    officialUrl: 'https://nhmladakh.in',
    directApplyUrl: 'https://nhmladakh.in',
    otrUrl: 'https://nhmladakh.in'
  },
  // Lakshadweep
  {
    id: 'ld-ut-permanent',
    name: 'UT Administration of Lakshadweep Official Portal',
    nameHi: 'लक्षद्वीप केंद्र शासित प्रदेश आधिकारिक भर्ती पोर्टल',
    keywords: ['lakshadweep', 'lakshadweep recruitment', 'lakshadweep job'],
    state: 'Lakshadweep',
    stateSlug: 'lakshadweep',
    kind: 'permanent',
    defaultCategory: 'permanent',
    domain: 'lakshadweep.gov.in',
    officialUrl: 'https://lakshadweep.gov.in',
    directApplyUrl: 'https://lakshadweep.gov.in',
    otrUrl: 'https://lakshadweep.gov.in'
  },
  // Puducherry
  {
    id: 'py-gov-permanent',
    name: 'Government of Puducherry Official Recruitment Portal',
    nameHi: 'पुडुचेरी सरकार आधिकारिक भर्ती पोर्टल',
    keywords: ['puducherry', 'pondicherry', 'py gov', 'puducherry recruitment'],
    state: 'Puducherry',
    stateSlug: 'puducherry',
    kind: 'permanent',
    defaultCategory: 'permanent',
    domain: 'py.gov.in',
    officialUrl: 'https://www.py.gov.in',
    directApplyUrl: 'https://www.py.gov.in',
    otrUrl: 'https://www.py.gov.in'
  },
  {
    id: 'py-health-samvida',
    name: 'Puducherry Health & Family Welfare Services (NHM)',
    nameHi: 'पुडुचेरी स्वास्थ्य एवं परिवार कल्याण विभाग (NHM)',
    keywords: ['puducherry health', 'puducherry nhm', 'puducherry samvida'],
    state: 'Puducherry',
    stateSlug: 'puducherry',
    kind: 'samvida',
    defaultCategory: 'samvida',
    domain: 'health.py.gov.in',
    officialUrl: 'https://health.py.gov.in',
    directApplyUrl: 'https://health.py.gov.in',
    otrUrl: 'https://health.py.gov.in'
  },
  // Dedicated Permanent (PSC & Medical Boards) for States previously clubbed under Samvida
  {
    id: 'ap-psc-permanent',
    name: 'Andhra Pradesh Public Service Commission (APPSC)',
    nameHi: 'आंध्र प्रदेश लोक सेवा आयोग (APPSC)',
    keywords: ['appsc', 'ap psc', 'andhra pradesh psc'],
    state: 'Andhra Pradesh',
    stateSlug: 'andhra-pradesh',
    kind: 'permanent',
    defaultCategory: 'permanent',
    domain: 'psc.ap.gov.in',
    officialUrl: 'https://psc.ap.gov.in',
    directApplyUrl: 'https://psc.ap.gov.in',
    otrUrl: 'https://psc.ap.gov.in'
  },
  {
    id: 'as-apsc-permanent',
    name: 'Assam Public Service Commission (APSC)',
    nameHi: 'असम लोक सेवा आयोग (APSC)',
    keywords: ['apsc', 'assam psc', 'apsc cce'],
    state: 'Assam',
    stateSlug: 'assam',
    kind: 'permanent',
    defaultCategory: 'permanent',
    domain: 'apsc.nic.in',
    officialUrl: 'https://apsc.nic.in',
    directApplyUrl: 'https://apsc.nic.in',
    otrUrl: 'https://apsc.nic.in'
  },
  {
    id: 'cg-psc-permanent',
    name: 'Chhattisgarh Public Service Commission (CGPSC)',
    nameHi: 'छत्तीसगढ़ लोक सेवा आयोग (CGPSC)',
    keywords: ['cgpsc', 'chhattisgarh psc', 'cg psc'],
    state: 'Chhattisgarh',
    stateSlug: 'chhattisgarh',
    kind: 'permanent',
    defaultCategory: 'permanent',
    domain: 'psc.cg.gov.in',
    officialUrl: 'https://psc.cg.gov.in',
    directApplyUrl: 'https://psc.cg.gov.in',
    otrUrl: 'https://psc.cg.gov.in'
  },
  {
    id: 'ga-gpsc-permanent',
    name: 'Goa Public Service Commission (GPSC)',
    nameHi: 'गोवा लोक सेवा आयोग (GPSC)',
    keywords: ['gpsc goa', 'goa psc', 'goa public service'],
    state: 'Goa',
    stateSlug: 'goa',
    kind: 'permanent',
    defaultCategory: 'permanent',
    domain: 'gpsc.goa.gov.in',
    officialUrl: 'https://gpsc.goa.gov.in',
    directApplyUrl: 'https://gpsc.goa.gov.in',
    otrUrl: 'https://gpsc.goa.gov.in'
  },
  {
    id: 'hp-psc-permanent',
    name: 'Himachal Pradesh Public Service Commission (HPPSC)',
    nameHi: 'हिमाचल प्रदेश लोक सेवा आयोग (HPPSC)',
    keywords: ['hppsc', 'himachal psc', 'hp psc'],
    state: 'Himachal Pradesh',
    stateSlug: 'himachal-pradesh',
    kind: 'permanent',
    defaultCategory: 'permanent',
    domain: 'hppsc.hp.gov.in',
    officialUrl: 'https://hppsc.hp.gov.in',
    directApplyUrl: 'https://hppsc.hp.gov.in',
    otrUrl: 'https://hppsc.hp.gov.in'
  },
  {
    id: 'kl-psc-permanent',
    name: 'Kerala Public Service Commission (Kerala PSC Thulasi)',
    nameHi: 'केरल लोक सेवा आयोग (Kerala PSC)',
    keywords: ['kerala psc', 'keralapsc', 'thulasi psc'],
    state: 'Kerala',
    stateSlug: 'kerala',
    kind: 'permanent',
    defaultCategory: 'permanent',
    domain: 'keralapsc.gov.in',
    officialUrl: 'https://www.keralapsc.gov.in',
    directApplyUrl: 'https://www.keralapsc.gov.in',
    otrUrl: 'https://www.keralapsc.gov.in'
  },
  {
    id: 'tg-psc-permanent',
    name: 'Telangana Public Service Commission (TGPSC)',
    nameHi: 'तेलंगाना लोक सेवा आयोग (TGPSC)',
    keywords: ['tgpsc', 'tspsc', 'telangana psc'],
    state: 'Telangana',
    stateSlug: 'telangana',
    kind: 'permanent',
    defaultCategory: 'permanent',
    domain: 'tgpsc.gov.in',
    officialUrl: 'https://www.tgpsc.gov.in',
    directApplyUrl: 'https://www.tgpsc.gov.in',
    otrUrl: 'https://www.tgpsc.gov.in'
  },
  {
    id: 'tg-mhsrb-samvida',
    name: 'Telangana Medical & Health Services Recruitment Board (MHSRB)',
    nameHi: 'तेलंगाना चिकित्सा एवं स्वास्थ्य सेवा भर्ती बोर्ड (MHSRB)',
    keywords: ['mhsrb', 'telangana staff nurse', 'telangana medical recruitment'],
    state: 'Telangana',
    stateSlug: 'telangana',
    kind: 'samvida',
    defaultCategory: 'samvida',
    domain: 'mhsrb.telangana.gov.in',
    officialUrl: 'https://mhsrb.telangana.gov.in',
    directApplyUrl: 'https://mhsrb.telangana.gov.in',
    otrUrl: 'https://mhsrb.telangana.gov.in'
  },
  {
    id: 'tr-tpsc-permanent',
    name: 'Tripura Public Service Commission (TPSC)',
    nameHi: 'त्रिपुरा लोक सेवा आयोग (TPSC)',
    keywords: ['tpsc', 'tripura psc', 'tripura public service'],
    state: 'Tripura',
    stateSlug: 'tripura',
    kind: 'permanent',
    defaultCategory: 'permanent',
    domain: 'tpsc.tripura.gov.in',
    officialUrl: 'https://tpsc.tripura.gov.in',
    directApplyUrl: 'https://tpsc.tripura.gov.in',
    otrUrl: 'https://tpsc.tripura.gov.in'
  },
  {
    id: 'wb-psc-permanent',
    name: 'West Bengal Public Service Commission (WBPSC)',
    nameHi: 'पश्चिम बंगाल लोक सेवा आयोग (WBPSC)',
    keywords: ['wbpsc', 'wbcs', 'west bengal psc'],
    state: 'West Bengal',
    stateSlug: 'west-bengal',
    kind: 'permanent',
    defaultCategory: 'permanent',
    domain: 'psc.wb.gov.in',
    officialUrl: 'https://psc.wb.gov.in',
    directApplyUrl: 'https://psc.wb.gov.in',
    otrUrl: 'https://psc.wb.gov.in'
  },
  {
    id: 'ch-gmch-permanent',
    name: 'Govt Medical College & Hospital (GMCH) Chandigarh',
    nameHi: 'शासकीय मेडिकल कॉलेज एवं अस्पताल (GMCH) चंडीगढ़',
    keywords: ['gmch chandigarh', 'gmch', 'chandigarh hospital recruitment'],
    state: 'Chandigarh',
    stateSlug: 'chandigarh',
    kind: 'permanent',
    defaultCategory: 'permanent',
    domain: 'gmch.gov.in',
    officialUrl: 'https://gmch.gov.in',
    directApplyUrl: 'https://gmch.gov.in',
    otrUrl: 'https://gmch.gov.in'
  },
  // Dedicated Samvida / NHM / Subordinate Portals for States previously having only Permanent
  {
    id: 'od-ossc-permanent',
    name: 'Odisha Staff Selection Commission (OSSC)',
    nameHi: 'ओडिशा कर्मचारी चयन आयोग (OSSC)',
    keywords: ['ossc', 'odisha ssc', 'ossc cgl'],
    state: 'Odisha',
    stateSlug: 'odisha',
    kind: 'permanent',
    defaultCategory: 'permanent',
    domain: 'ossc.gov.in',
    officialUrl: 'https://www.ossc.gov.in',
    directApplyUrl: 'https://www.ossc.gov.in',
    otrUrl: 'https://www.ossc.gov.in'
  },
  {
    id: 'od-osssc-samvida',
    name: 'Odisha Subordinate Staff Selection Commission (OSSSC)',
    nameHi: 'ओडिशा अधीनस्थ कर्मचारी चयन आयोग (OSSSC)',
    keywords: ['osssc', 'odisha nursing', 'odisha ri', 'odisha forest guard'],
    state: 'Odisha',
    stateSlug: 'odisha',
    kind: 'samvida',
    defaultCategory: 'samvida',
    domain: 'osssc.gov.in',
    officialUrl: 'https://www.osssc.gov.in',
    directApplyUrl: 'https://www.osssc.gov.in',
    otrUrl: 'https://www.osssc.gov.in'
  },
  {
    id: 'pb-bfuhs-samvida',
    name: 'BFUHS Punjab Health & Staff Nurse Recruitment',
    nameHi: 'बाबा फरीद स्वास्थ्य विज्ञान विश्वविद्यालय (BFUHS) पंजाब भर्ती',
    keywords: ['bfuhs', 'punjab staff nurse', 'punjab health recruitment'],
    state: 'Punjab',
    stateSlug: 'punjab',
    kind: 'samvida',
    defaultCategory: 'samvida',
    domain: 'bfuhs.ac.in',
    officialUrl: 'https://bfuhs.ac.in',
    directApplyUrl: 'https://bfuhs.ac.in',
    otrUrl: 'https://bfuhs.ac.in'
  },
  {
    id: 'nl-nhm-samvida',
    name: 'National Health Mission (NHM) Nagaland',
    nameHi: 'राष्ट्रीय स्वास्थ्य मिशन (NHM) नागालैंड',
    keywords: ['nhm nagaland', 'nagaland health samvida'],
    state: 'Nagaland',
    stateSlug: 'nagaland',
    kind: 'samvida',
    defaultCategory: 'samvida',
    domain: 'nhmnagaland.in',
    officialUrl: 'https://nhmnagaland.in',
    directApplyUrl: 'https://nhmnagaland.in',
    otrUrl: 'https://nhmnagaland.in'
  },
  {
    id: 'tn-nhm-samvida',
    name: 'National Health Mission (NHM) Tamil Nadu',
    nameHi: 'राष्ट्रीय स्वास्थ्य मिशन (NHM) तमिलनाडु',
    keywords: ['nhm tn', 'nhm tamil nadu', 'tamil nadu health samvida'],
    state: 'Tamil Nadu',
    stateSlug: 'tamil-nadu',
    kind: 'samvida',
    defaultCategory: 'samvida',
    domain: 'nhm.tn.gov.in',
    officialUrl: 'https://nhm.tn.gov.in',
    directApplyUrl: 'https://nhm.tn.gov.in',
    otrUrl: 'https://nhm.tn.gov.in'
  },
  {
    id: 'jk-nhm-samvida',
    name: 'National Health Mission (NHM) Jammu & Kashmir',
    nameHi: 'राष्ट्रीय स्वास्थ्य मिशन (NHM) जम्मू एवं कश्मीर',
    keywords: ['jk nhm', 'jknhm', 'jammu kashmir health samvida'],
    state: 'Jammu & Kashmir',
    stateSlug: 'jammu-kashmir',
    kind: 'samvida',
    defaultCategory: 'samvida',
    domain: 'jknhm.com',
    officialUrl: 'https://jknhm.com',
    directApplyUrl: 'https://jknhm.com',
    otrUrl: 'https://jknhm.com'
  },
  {
    id: 'jh-gov-samvida',
    name: 'Government of Jharkhand Official Portal (JRHMS / Contractual)',
    nameHi: 'झारखंड सरकार आधिकारिक पोर्टल (JRHMS / संविदा)',
    keywords: ['jharkhand govt', 'jrhms', 'jharkhand nhm', 'jharkhand samvida'],
    state: 'Jharkhand',
    stateSlug: 'jharkhand',
    kind: 'samvida',
    defaultCategory: 'samvida',
    domain: 'jharkhand.gov.in',
    officialUrl: 'https://www.jharkhand.gov.in',
    directApplyUrl: 'https://www.jharkhand.gov.in',
    otrUrl: 'https://www.jharkhand.gov.in'
  },
  {
    id: 'gj-gujhealth-samvida',
    name: 'Gujarat Health & Family Welfare Dept (NHM / Arogyam)',
    nameHi: 'गुजरात स्वास्थ्य एवं परिवार कल्याण विभाग (NHM)',
    keywords: ['gujhealth', 'gujarat nhm', 'gujarat health samvida', 'nhm gujarat'],
    state: 'Gujarat',
    stateSlug: 'gujarat',
    kind: 'samvida',
    defaultCategory: 'samvida',
    domain: 'gujhealth.gujarat.gov.in',
    officialUrl: 'https://gujhealth.gujarat.gov.in',
    directApplyUrl: 'https://gujhealth.gujarat.gov.in',
    otrUrl: 'https://gujhealth.gujarat.gov.in'
  },
  {
    id: 'ar-nhm-samvida',
    name: 'National Health Mission (NHM) Arunachal Pradesh',
    nameHi: 'राष्ट्रीय स्वास्थ्य मिशन (NHM) अरुणाचल प्रदेश',
    keywords: ['nhm arunachal', 'nrhm arunachal', 'arunachal health samvida'],
    state: 'Arunachal Pradesh',
    stateSlug: 'arunachal-pradesh',
    kind: 'samvida',
    defaultCategory: 'samvida',
    domain: 'nrhmarunachal.gov.in',
    officialUrl: 'https://nrhmarunachal.gov.in',
    directApplyUrl: 'https://nrhmarunachal.gov.in',
    otrUrl: 'https://nrhmarunachal.gov.in'
  },
  {
    id: 'ka-hfw-samvida',
    name: 'Government of Karnataka Official Portal (Health & Contractual)',
    nameHi: 'कर्नाटक सरकार आधिकारिक पोर्टल (स्वास्थ्य एवं संविदा)',
    keywords: ['karnataka govt', 'karnataka nhm', 'karnataka health samvida', 'hfw karnataka'],
    state: 'Karnataka',
    stateSlug: 'karnataka',
    kind: 'samvida',
    defaultCategory: 'samvida',
    domain: 'karnataka.gov.in',
    officialUrl: 'https://www.karnataka.gov.in',
    directApplyUrl: 'https://www.karnataka.gov.in',
    otrUrl: 'https://www.karnataka.gov.in'
  }
];

export interface InstitutionalPortalEntry {
  id: string;
  name: string;
  nameHi: string;
  institutionType: 'govt_hospital' | 'trust_private_hospital' | 'autonomous_university';
  keywords: string[];
  state: string;
  stateSlug: string;
  domain: string;
  officialUrl: string;
  directCareerUrl: string;
}

/**
 * Separate Institutional & Hospital Career Watchlist (Verified Track B):
 * Strictly isolated from Track A (.gov.in Govt Portals) and verified under
 * a dedicated 4-Level Institutional Security Gate (Direct Career Domain + Zero-Middleman-Fee Check).
 */
export const INSTITUTIONAL_HOSPITAL_WATCHLIST: InstitutionalPortalEntry[] = [
  // UP / Lucknow Govt & Autonomous Medical Institutes & District Hospitals
  {
    id: 'inst-kgmu-queen-mary',
    name: "King George's Medical University (KGMU) & Queen Mary's Hospital, Lucknow",
    nameHi: 'किंग जॉर्ज मेडिकल यूनिवर्सिटी (KGMU) व क्वीन मैरी अस्पताल, लखनऊ',
    institutionType: 'govt_hospital',
    keywords: ['kgmu', 'king george', 'queen mary'],
    state: 'Uttar Pradesh',
    stateSlug: 'uttar-pradesh',
    domain: 'kgmu.org',
    officialUrl: 'https://www.kgmu.org',
    directCareerUrl: 'https://www.kgmu.org/job.php'
  },
  {
    id: 'inst-rmlims-lucknow',
    name: 'Dr. Ram Manohar Lohia Institute of Medical Sciences (RMLIMS), Lucknow',
    nameHi: 'डॉ. राम मनोहर लोहिया आयुर्विज्ञान संस्थान (RMLIMS), लखनऊ',
    institutionType: 'govt_hospital',
    keywords: ['rmlims', 'ram manohar lohia institute'],
    state: 'Uttar Pradesh',
    stateSlug: 'uttar-pradesh',
    domain: 'drrmlims.ac.in',
    officialUrl: 'https://www.drrmlims.ac.in',
    directCareerUrl: 'https://www.drrmlims.ac.in'
  },
  {
    id: 'inst-sgpgims-lucknow',
    name: 'Sanjay Gandhi Postgraduate Institute of Medical Sciences (SGPGIMS), Lucknow',
    nameHi: 'संजय गांधी स्नातकोत्तर आयुर्विज्ञान संस्थान (SGPGIMS), लखनऊ',
    institutionType: 'govt_hospital',
    keywords: ['sgpgims', 'sgpgi'],
    state: 'Uttar Pradesh',
    stateSlug: 'uttar-pradesh',
    domain: 'sgpgims.org.in',
    officialUrl: 'https://www.sgpgims.org.in',
    directCareerUrl: 'https://www.sgpgims.org.in'
  },
  {
    id: 'inst-balrampur-hospital',
    name: 'Balrampur Hospital, Lucknow (UP Medical Health)',
    nameHi: 'बलरामपुर चिकित्सालय, लखनऊ (उ.प्र. चिकित्सा स्वास्थ्य)',
    institutionType: 'govt_hospital',
    keywords: ['balrampur hospital'],
    state: 'Uttar Pradesh',
    stateSlug: 'uttar-pradesh',
    domain: 'nhm.up.gov.in',
    officialUrl: 'https://nhm.up.gov.in/',
    directCareerUrl: 'https://nhm.up.gov.in/'
  },
  {
    id: 'inst-spm-civil-hospital',
    name: 'Dr. Shyama Prasad Mukherjee (Civil) Hospital, Lucknow',
    nameHi: 'डॉ. श्यामा प्रसाद मुखर्जी (सिविल) अस्पताल, लखनऊ',
    institutionType: 'govt_hospital',
    keywords: ['shyama prasad mukherjee', 'civil hospital lucknow', 'drspmcivilhospital'],
    state: 'Uttar Pradesh',
    stateSlug: 'uttar-pradesh',
    domain: 'nhm.up.gov.in',
    officialUrl: 'https://nhm.up.gov.in/',
    directCareerUrl: 'https://nhm.up.gov.in/'
  },
  {
    id: 'inst-lok-bandhu-hospital',
    name: 'Lok Bandhu Shri Raj Narayan Combined Hospital, Lucknow',
    nameHi: 'लोकबंधु श्री राज नारायण संयुक्त चिकित्सालय, लखनऊ',
    institutionType: 'govt_hospital',
    keywords: ['lok bandhu', 'lokbandhu', 'lbrnhospital'],
    state: 'Uttar Pradesh',
    stateSlug: 'uttar-pradesh',
    domain: 'nhm.up.gov.in',
    officialUrl: 'https://nhm.up.gov.in/',
    directCareerUrl: 'https://nhm.up.gov.in/'
  },
  {
    id: 'inst-dgmhup-women-district-hospitals',
    name: "DGMHUP District Hospitals (Rani Laxmi Bai, Aliganj Mahila & Veerangana Jhalkari Bai Women's Hospital)",
    nameHi: 'उ.प्र. सरकारी व महिला चिकित्सालय (रानी लक्ष्मीबाई, अलीगंज महिला व झलकारी बाई अस्पताल)',
    institutionType: 'govt_hospital',
    keywords: ['rani laxmi bai hospital', 'jhalkari bai', 'aliganj mahila', 'dgmhup'],
    state: 'Uttar Pradesh',
    stateSlug: 'uttar-pradesh',
    domain: 'dgmhup.gov.in',
    officialUrl: 'https://www.dgmhup.gov.in',
    directCareerUrl: 'https://www.dgmhup.gov.in'
  },
  {
    id: 'inst-upums-saifai',
    name: 'UP University of Medical Sciences (UPUMS), Saifai',
    nameHi: 'उत्तर प्रदेश आयुर्विज्ञान विश्वविद्यालय (UPUMS), सैफई',
    institutionType: 'autonomous_university',
    keywords: ['upums', 'saifai medical'],
    state: 'Uttar Pradesh',
    stateSlug: 'uttar-pradesh',
    domain: 'upums.ac.in',
    officialUrl: 'https://www.upums.ac.in',
    directCareerUrl: 'https://www.upums.ac.in'
  },
  // Private, Charitable Trust Hospitals & Medical Colleges (Lucknow & All India)
  {
    id: 'inst-medanta-hospitals',
    name: 'Medanta Super Speciality Hospital (Lucknow, Gurugram, Noida, Patna, Indore)',
    nameHi: 'मेदांता सुपर स्पेशलिटी हॉस्पिटल (लखनऊ, गुरुग्राम, नोएडा, पटना, इंदौर)',
    institutionType: 'trust_private_hospital',
    keywords: ['medanta'],
    state: 'Uttar Pradesh',
    stateSlug: 'uttar-pradesh',
    domain: 'medanta.org',
    officialUrl: 'https://www.medanta.org',
    directCareerUrl: 'https://www.medanta.org/careers'
  },
  {
    id: 'inst-max-sahara-hospital',
    name: 'Max Super Speciality Hospital (Sahara Hospital Lucknow & NCR Network)',
    nameHi: 'मैक्स सुपर स्पेशलिटी हॉस्पिटल (सहारा हॉस्पिटल लखनऊ एवं एनसीआर)',
    institutionType: 'trust_private_hospital',
    keywords: ['max healthcare', 'max super speciality', 'sahara hospital'],
    state: 'Uttar Pradesh',
    stateSlug: 'uttar-pradesh',
    domain: 'maxhealthcare.in',
    officialUrl: 'https://www.maxhealthcare.in',
    directCareerUrl: 'https://www.maxhealthcare.in/careers'
  },
  {
    id: 'inst-apollomedics-apollo',
    name: 'ApolloMedics Super Speciality Hospital (Lucknow) & Apollo Hospitals Group',
    nameHi: 'अपोलोमेडिक्स सुपर स्पेशलिटी हॉस्पिटल (लखनऊ) व अपोलो हॉस्पिटल्स',
    institutionType: 'trust_private_hospital',
    keywords: ['apollomedics', 'apollo hospital'],
    state: 'Uttar Pradesh',
    stateSlug: 'uttar-pradesh',
    domain: 'apollohospitals.com',
    officialUrl: 'https://www.apollohospitals.com',
    directCareerUrl: 'https://www.apollohospitals.com/corporate/careers/'
  },
  {
    id: 'inst-chandan-hospital',
    name: 'Chandan Hospital & Chandan Healthcare Ltd., Lucknow',
    nameHi: 'चंदन हॉस्पिटल व चंदन हेल्थकेयर लिमिटेड, लखनऊ',
    institutionType: 'trust_private_hospital',
    keywords: ['chandan hospital', 'chandan healthcare'],
    state: 'Uttar Pradesh',
    stateSlug: 'uttar-pradesh',
    domain: 'chandanhospital.in',
    officialUrl: 'https://chandanhospital.in/careers.php',
    directCareerUrl: 'https://chandanhospital.in/careers.php'
  },
  {
    id: 'inst-vivekananda-polyclinic',
    name: 'Vivekananda Polyclinic & Institute of Medical Sciences (Ramakrishna Math Trust)',
    nameHi: 'विवेकानंद पॉलीक्लिनिक एवं आयुर्विज्ञान संस्थान (रामकृष्ण मठ ट्रस्ट, लखनऊ)',
    institutionType: 'trust_private_hospital',
    keywords: ['vivekananda polyclinic', 'rkml', 'ramakrishna math lucknow'],
    state: 'Uttar Pradesh',
    stateSlug: 'uttar-pradesh',
    domain: 'rkml.org',
    officialUrl: 'https://rkml.org',
    directCareerUrl: 'https://rkml.org'
  },
  {
    id: 'inst-charak-hospital',
    name: 'Charak Hospital & Research Centre, Lucknow',
    nameHi: 'चरक हॉस्पिटल एवं रिसर्च सेंटर, लखनऊ',
    institutionType: 'trust_private_hospital',
    keywords: ['charak hospital'],
    state: 'Uttar Pradesh',
    stateSlug: 'uttar-pradesh',
    domain: 'charakhospital.org',
    officialUrl: 'https://www.charakhospital.org',
    directCareerUrl: 'https://www.charakhospital.org'
  },
  {
    id: 'inst-era-medical-college',
    name: "Era's Lucknow Medical College & Hospital / Era University",
    nameHi: 'एरा लखनऊ मेडिकल कॉलेज एवं हॉस्पिटल / एरा यूनिवर्सिटी',
    institutionType: 'trust_private_hospital',
    keywords: ['era medical college', 'elmc', 'era university'],
    state: 'Uttar Pradesh',
    stateSlug: 'uttar-pradesh',
    domain: 'elmcindia.org',
    officialUrl: 'https://elmcindia.org',
    directCareerUrl: 'https://elmcindia.org/'
  },
  // All-India Major Cancer, Charitable Trust, Govt Autonomous & Multi-State Hospitals
  {
    id: 'inst-tmc-all-india',
    name: 'Tata Memorial Centre (TMC Mumbai, Varanasi HBCH, Mullanpur, Vizag, Guwahati)',
    nameHi: 'टाटा मेमोरियल सेंटर (TMC मुंबई, वाराणसी, मुल्लांपुर, विजाग, गुवाहाटी)',
    institutionType: 'govt_hospital',
    keywords: ['tata memorial', 'tmc', 'hbch'],
    state: 'All India (Central)',
    stateSlug: 'all-india',
    domain: 'tmc.gov.in',
    officialUrl: 'https://tmc.gov.in',
    directCareerUrl: 'https://tmc.gov.in'
  },
  {
    id: 'inst-cmc-vellore',
    name: 'Christian Medical College (CMC) Vellore Charitable Trust',
    nameHi: 'क्रिश्चियन मेडिकल कॉलेज (CMC) वेल्लोर ट्रस्ट',
    institutionType: 'trust_private_hospital',
    keywords: ['cmc vellore', 'christian medical college'],
    state: 'Tamil Nadu',
    stateSlug: 'tamil-nadu',
    domain: 'cmcvellore.ac.in',
    officialUrl: 'https://www.cmcvellore.ac.in',
    directCareerUrl: 'https://clin.cmcvellore.ac.in/cmcapp/'
  },
  {
    id: 'inst-sgrh-delhi',
    name: 'Sir Ganga Ram Hospital (Charitable Trust), New Delhi',
    nameHi: 'सर गंगा राम हॉस्पिटल (ट्रस्ट), नई दिल्ली',
    institutionType: 'trust_private_hospital',
    keywords: ['ganga ram', 'sgrh'],
    state: 'Delhi (NCT)',
    stateSlug: 'delhi',
    domain: 'sgrh.com',
    officialUrl: 'https://www.sgrh.com',
    directCareerUrl: 'https://www.sgrh.com'
  },
  {
    id: 'inst-jipmer-pgimer-nimhans',
    name: 'JIPMER Puducherry, PGIMER Chandigarh & NIMHANS Bengaluru',
    nameHi: 'JIPMER पुडुचेरी, PGIMER चंडीगढ़ व NIMHANS बेंगलुरु',
    institutionType: 'govt_hospital',
    keywords: ['jipmer', 'pgimer', 'nimhans'],
    state: 'All India (Central)',
    stateSlug: 'all-india',
    domain: 'jipmer.edu.in',
    officialUrl: 'https://jipmer.edu.in',
    directCareerUrl: 'https://jipmer.edu.in/announcement/jobs'
  },
  {
    id: 'inst-fortis-manipal-narayana',
    name: 'Fortis Healthcare, Manipal Hospitals & Narayana Health All-India Careers',
    nameHi: 'फोर्टिस हेल्थकेयर, मणिपाल हॉस्पिटल्स व नारायण हेल्थ (अखिल भारतीय)',
    institutionType: 'trust_private_hospital',
    keywords: ['fortis', 'manipal hospital', 'narayana health'],
    state: 'All India (Central)',
    stateSlug: 'all-india',
    domain: 'fortishealthcare.com',
    officialUrl: 'https://www.fortishealthcare.com',
    directCareerUrl: 'https://www.fortishealthcare.com/careers'
  },
  {
    id: 'inst-kokilaben-lilavati-mumbai',
    name: 'Kokilaben Dhirubhai Ambani Hospital & Lilavati Hospital (Mumbai / Indore)',
    nameHi: 'कोकिलाबेन धीरूभाई अंबानी हॉस्पिटल व लीलावती हॉस्पिटल (मुंबई / इंदौर)',
    institutionType: 'trust_private_hospital',
    keywords: ['kokilaben', 'lilavati', 'kdah'],
    state: 'Maharashtra',
    stateSlug: 'maharashtra',
    domain: 'kokilabenhospital.com',
    officialUrl: 'https://www.kokilabenhospital.com',
    directCareerUrl: 'https://www.kokilabenhospital.com/'
  },
  {
    id: 'inst-amrita-aster-kims-sankara',
    name: 'Amrita Hospital (Kochi/Faridabad), Aster Medcity, KIMS Health & Sankara Nethralaya',
    nameHi: 'अमृता हॉस्पिटल, एस्टर मेडिसिटी, KIMS हेल्थ व शंकर नेत्रालय (ट्रस्ट/प्राइवेट)',
    institutionType: 'trust_private_hospital',
    keywords: ['amrita hospital', 'aster', 'kims health', 'sankara nethralaya'],
    state: 'Kerala',
    stateSlug: 'kerala',
    domain: 'amritahospitals.org',
    officialUrl: 'https://www.amritahospitals.org',
    directCareerUrl: 'https://www.amritahospitals.org/careers'
  },
  {
    id: 'inst-yashoda-care-telangana',
    name: 'Yashoda Hospitals & CARE Hospitals (Hyderabad / Telangana / AP)',
    nameHi: 'यशोदा हॉस्पिटल्स व केयर हॉस्पिटल्स (हैदराबाद / तेलंगाना / आंध्र)',
    institutionType: 'trust_private_hospital',
    keywords: ['yashoda hospital', 'care hospital'],
    state: 'Telangana',
    stateSlug: 'telangana',
    domain: 'yashodahospitals.com',
    officialUrl: 'https://www.yashodahospitals.com',
    directCareerUrl: 'https://www.yashodahospitals.com/careers/'
  },
  {
    id: 'inst-shalby-gujarat-mp-rj',
    name: 'Shalby Multi-Specialty Hospitals (Ahmedabad, Surat, Jaipur, Indore)',
    nameHi: 'शैल्बी मल्टी-स्पेशलिटी हॉस्पिटल्स (अहमदाबाद, जयपुर, इंदौर)',
    institutionType: 'trust_private_hospital',
    keywords: ['shalby hospital'],
    state: 'Gujarat',
    stateSlug: 'gujarat',
    domain: 'shalby.org',
    officialUrl: 'https://www.shalby.org',
    directCareerUrl: 'https://www.shalby.org/careers/'
  },
  {
    id: 'inst-hinduja-sahyadri-rubyhall-mh',
    name: 'P.D. Hinduja Hospital Mumbai, Ruby Hall Clinic & Sahyadri Hospitals Pune',
    nameHi: 'पी.डी. हिंदुजा हॉस्पिटल मुंबई, रूबी हॉल व सह्याद्री हॉस्पिटल्स पुणे',
    institutionType: 'trust_private_hospital',
    keywords: ['hinduja hospital', 'ruby hall', 'sahyadri hospital'],
    state: 'Maharashtra',
    stateSlug: 'maharashtra',
    domain: 'hindujahospital.com',
    officialUrl: 'https://www.hindujahospital.com',
    directCareerUrl: 'https://www.hindujahospital.com/careers'
  },
  {
    id: 'inst-paras-health-north',
    name: 'Paras Health Hospitals (Patna, Darbhanga, Gurugram, Panchkula, Srinagar)',
    nameHi: 'पारस हेल्थ हॉस्पिटल्स (पटना, दरभंगा, गुरुग्राम, पंचकूला, श्रीनगर)',
    institutionType: 'trust_private_hospital',
    keywords: ['paras hospital', 'paras health'],
    state: 'Bihar',
    stateSlug: 'bihar',
    domain: 'parashospitals.com',
    officialUrl: 'https://www.parashospitals.com',
    directCareerUrl: 'https://www.parashospitals.com/careers'
  },
  {
    id: 'inst-desun-kolkata',
    name: 'Desun Hospital & Heart Institute (Kolkata & Siliguri)',
    nameHi: 'देसुन हॉस्पिटल व हार्ट इंस्टीट्यूट (कोलकाता व सिलीगुड़ी)',
    institutionType: 'trust_private_hospital',
    keywords: ['desun hospital'],
    state: 'West Bengal',
    stateSlug: 'west-bengal',
    domain: 'desunhospital.com',
    officialUrl: 'https://www.desunhospital.com',
    directCareerUrl: 'https://www.desunhospital.com/'
  },
  {
    id: 'inst-regency-metro-up-ncr',
    name: 'Regency Healthcare (Kanpur/Lucknow) & Metro Group of Hospitals (NCR/Meerut)',
    nameHi: 'रीजेंसी हेल्थकेयर (कानपुर/लखनऊ) व मेट्रो हॉस्पिटल्स (NCR/मेरठ)',
    institutionType: 'trust_private_hospital',
    keywords: ['regency hospital', 'regency healthcare', 'metro hospital'],
    state: 'Uttar Pradesh',
    stateSlug: 'uttar-pradesh',
    domain: 'regencyhealthcare.in',
    officialUrl: 'https://regencyhealthcare.in',
    directCareerUrl: 'https://regencyhealthcare.in/careers/'
  },
  {
    id: 'inst-igims-ruhs-dmer-scb-govt',
    name: 'State Govt Medical Colleges (IGIMS Patna, RUHS Jaipur, DMER Mumbai, SCB Cuttack, BMCRI)',
    nameHi: 'राज्य सरकारी मेडिकल कॉलेज व अस्पताल (IGIMS पटना, RUHS जयपुर, DMER मुंबई, SCB कटक)',
    institutionType: 'govt_hospital',
    keywords: ['igims', 'ruhs', 'dmer', 'scb medical', 'bmcri', 'bjmc'],
    state: 'All India (Central)',
    stateSlug: 'all-india',
    domain: 'igims.org',
    officialUrl: 'https://www.igims.org',
    directCareerUrl: 'https://www.igims.org'
  }
];

export function matchInstitutionalPortal(title: string, description: string, urlStr: string): InstitutionalPortalEntry | null {
  const combined = `${title} ${description} ${urlStr}`.toLowerCase();
  for (const portal of INSTITUTIONAL_HOSPITAL_WATCHLIST) {
    if (urlStr.toLowerCase().includes(portal.domain)) {
      return portal;
    }
  }
  for (const portal of INSTITUTIONAL_HOSPITAL_WATCHLIST) {
    if (portal.keywords.some((kw) => combined.includes(kw))) {
      return portal;
    }
  }
  return null;
}

/**
 * Matches any auto-synced notification/title/URL against the pre-registered All-India Watchlist
 * so new Samvida or Govt Jobs auto-map to the verified portal, exact state, and direct registration/OTR URL.
 */
export function matchWatchlistPortal(title: string, description: string, urlStr: string): WatchlistPortalEntry | null {
  const combined = `${title} ${description} ${urlStr}`.toLowerCase();

  // Exact domain match first (strongest signal)
  for (const portal of OFFICIAL_PORTAL_WATCHLIST) {
    if (urlStr.toLowerCase().includes(portal.domain)) {
      return portal;
    }
  }

  // Keyword match across state boards, Samvida portals, PSUs & Central Commissions (strict word boundaries)
  // Prefer the longest matching keyword; on tie prefer the most dedicated (fewest-keyword) entry.
  let bestPortal: WatchlistPortalEntry | null = null;
  let bestKwLen = -1;
  let bestKwCount = Infinity;

  for (const portal of OFFICIAL_PORTAL_WATCHLIST) {
    for (const kw of portal.keywords) {
      const trimmed = kw.trim();
      const escaped = trimmed.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      if (!escaped) continue;
      if (new RegExp(`(?:^|[^a-z0-9])${escaped}(?:$|[^a-z0-9])`, 'i').test(combined)) {
        if (
          trimmed.length > bestKwLen ||
          (trimmed.length === bestKwLen && portal.keywords.length < bestKwCount)
        ) {
          bestPortal = portal;
          bestKwLen = trimmed.length;
          bestKwCount = portal.keywords.length;
        }
      }
    }
  }

  return bestPortal;
}
