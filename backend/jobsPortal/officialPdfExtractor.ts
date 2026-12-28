const MAX_PDF_BYTES = 6 * 1024 * 1024; // 6 MB hard safety limit
const MAX_HTML_BYTES = 1024 * 1024; // 1 MB hard limit for discovering PDF links on HTML notice pages
const FETCH_TIMEOUT_MS = 10_000;
// Hard page cap prevents multi-hundred-page PDFs from blowing up heap on small servers.
const MAX_PDF_PAGES_TO_READ = 80;

// Uses the pdfjs-dist dependency already installed in this project, so no
// extra `unpdf` package is required for the jobs portal.
// IMPORTANT: loadingTask.destroy() is mandatory — without it pdf.js retains the
// fake worker, message handlers, parsed object/font caches and the full PDF byte
// buffer for every document read, leaking RAM until Render OOM-restarts.
async function extractPdfText(data: Uint8Array): Promise<{ totalPages: number; text: string }> {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const loadingTask = pdfjs.getDocument({
    data,
    isEvalSupported: false,
    disableFontFace: true,
    verbosity: 0
  });
  try {
    const doc = await loadingTask.promise;
    const totalPages = doc.numPages;
    const pagesToRead = Math.min(totalPages, MAX_PDF_PAGES_TO_READ);
    const lines: string[] = [];
    for (let pageNo = 1; pageNo <= pagesToRead; pageNo += 1) {
      const page = await doc.getPage(pageNo);
      try {
        const content = await page.getTextContent();
        const parts: string[] = [];
        for (const item of content.items as Array<{ str?: unknown }>) {
          if (typeof item?.str === 'string' && item.str) parts.push(item.str);
        }
        lines.push(parts.join(' '));
      } finally {
        page.cleanup();
      }
    }
    return { totalPages, text: lines.join('\n') };
  } finally {
    try {
      await loadingTask.destroy();
    } catch {
      // Cleanup must never make a readable PDF fail.
    }
  }
}

export interface ExtractedPdfFields {
  lastDate?: string; // YYYY-MM-DD
  totalPosts?: number;
  fee?: string;
  feeBreakdown?: {
    general: string;
    obc: string;
    ews: string;
    scSt: string;
    femalePwbd: string;
    paymentMode: string;
  };
  qualification?: string;
  ageLimit?: string;
  minAge?: number;
  maxAge?: number;
  advertisementNo?: string;
}

export interface PdfMatchContext {
  jobTitle?: string;
  advertisementNo?: string;
  category?: string;
  noticeYear?: number;
}

export interface PdfExtractionResult {
  ok: boolean;
  pdfUrl?: string;
  pageCount?: number;
  textLength?: number;
  verifiedMatch?: boolean;
  matchReason?: string;
  extractedFields: string[];
  data: ExtractedPdfFields;
  reason?:
    | 'invalid_url'
    | 'domain_not_allowed'
    | 'fetch_failed'
    | 'too_large'
    | 'not_a_pdf'
    | 'pdf_link_not_found'
    | 'scanned_or_empty_pdf'
    | 'job_mismatch'
    | 'parse_error';
}

const MONTH_MAP: Record<string, number> = {
  jan: 1,
  january: 1,
  feb: 2,
  february: 2,
  mar: 3,
  march: 3,
  apr: 4,
  april: 4,
  may: 5,
  jun: 6,
  june: 6,
  jul: 7,
  july: 7,
  aug: 8,
  august: 8,
  sep: 9,
  sept: 9,
  september: 9,
  oct: 10,
  october: 10,
  nov: 11,
  november: 11,
  dec: 12,
  december: 12
};

function isPrivateOrLocalHost(hostname: string): boolean {
  const h = hostname.toLowerCase();
  if (h === 'localhost' || h === '::1' || h.endsWith('.local')) return true;
  if (/^127\./.test(h)) return true;
  if (/^10\./.test(h)) return true;
  if (/^192\.168\./.test(h)) return true;
  if (/^169\.254\./.test(h)) return true;
  if (/^172\.(1[6-9]|2\d|3[0-1])\./.test(h)) return true;
  if (/^(fc|fd)[0-9a-f]{2}:/i.test(h)) return true;
  return false;
}

function validateSafeUrl(rawUrl: string, isAllowedDomain: (u: string) => boolean): 'ok' | 'invalid_url' | 'domain_not_allowed' {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return 'invalid_url';
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return 'invalid_url';
  }
  if (isPrivateOrLocalHost(parsed.hostname)) {
    return 'domain_not_allowed';
  }
  if (!isAllowedDomain(parsed.toString())) {
    return 'domain_not_allowed';
  }
  return 'ok';
}

async function readResponseWithLimit(
  res: Response,
  maxBytes: number
): Promise<{ buffer: Uint8Array; tooLarge: boolean }> {
  const contentLen = Number(res.headers.get('content-length') || 0);
  if (contentLen > maxBytes) {
    return { buffer: new Uint8Array(), tooLarge: true };
  }

  if (!res.body) {
    const ab = await res.arrayBuffer();
    if (ab.byteLength > maxBytes) return { buffer: new Uint8Array(), tooLarge: true };
    return { buffer: new Uint8Array(ab), tooLarge: false };
  }

  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) {
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel().catch(() => {});
        return { buffer: new Uint8Array(), tooLarge: true };
      }
      chunks.push(value);
    }
  }

  const merged = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return { buffer: merged, tooLarge: false };
}

function isPdfMagicBytes(buf: Uint8Array): boolean {
  // Check first 1024 bytes for %PDF- header (some govt servers prepend whitespace/BOM)
  const head = new TextDecoder('latin1').decode(buf.subarray(0, Math.min(buf.length, 1024)));
  return head.includes('%PDF-');
}

function toIsoDate(year: number, month: number, day: number): string | undefined {
  if (year < 2025 || year > 2030) return undefined;
  if (month < 1 || month > 12 || day < 1 || day > 31) return undefined;
  const dt = new Date(Date.UTC(year, month - 1, day));
  if (dt.getUTCFullYear() !== year || dt.getUTCMonth() !== month - 1 || dt.getUTCDate() !== day) {
    return undefined;
  }
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function parseDateFromFragment(fragment: string): string | undefined {
  // Pattern 1: DD/MM/YYYY, DD-MM-YYYY, DD.MM.YYYY
  const numeric = fragment.match(/\b(\d{1,2})[./-](\d{1,2})[./-](20\d{2})\b/);
  if (numeric) {
    return toIsoDate(Number(numeric[3]), Number(numeric[2]), Number(numeric[1]));
  }

  // Pattern 2: DD Month YYYY (e.g. 25 January 2027, 15th Feb 2027)
  const dmy = fragment.match(
    /\b(\d{1,2})(?:st|nd|rd|th)?\s+(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)[,.]?\s+(20\d{2})\b/i
  );
  if (dmy) {
    const m = MONTH_MAP[dmy[2].toLowerCase()];
    if (m) return toIsoDate(Number(dmy[3]), m, Number(dmy[1]));
  }

  // Pattern 3: Month DD, YYYY
  const mdy = fragment.match(
    /\b(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+(\d{1,2})(?:st|nd|rd|th)?[,.]?\s+(20\d{2})\b/i
  );
  if (mdy) {
    const m = MONTH_MAP[mdy[1].toLowerCase()];
    if (m) return toIsoDate(Number(mdy[3]), m, Number(mdy[2]));
  }

  // Pattern 4: YYYY-MM-DD
  const iso = fragment.match(/\b(20\d{2})-(\d{2})-(\d{2})\b/);
  if (iso) {
    return toIsoDate(Number(iso[1]), Number(iso[2]), Number(iso[3]));
  }

  return undefined;
}

function normalizeWhitespace(raw: string): string {
  return raw
    .replace(/\u00a0/g, ' ')
    .replace(/[ \t]+/g, ' ')
    .replace(/\r?\n\s*/g, '\n')
    .trim();
}

export function parseOfficialNoticeText(rawText: string): {
  data: ExtractedPdfFields;
  extractedFields: string[];
} {
  const text = normalizeWhitespace(rawText);
  const data: ExtractedPdfFields = {};
  const extractedFields: string[] = [];

  // 1. Exact Last Date (only from strong deadline context — never guess)
  const lastDateRegex =
    /(?:last\s+date(?:\s+(?:for|of|to)\s+(?:receipt|submission|online|applying|application|form|registration|fee)[^:\n]{0,45})?|closing\s+date(?:\s+of\s+[^:\n]{0,30})?|deadline(?:\s+to\s+apply)?|applications?\s+(?:must|should)\s+reach\s+on\s+or\s+before|apply\s+on\s+or\s+before|receipt\s+of\s+applications?\s*(?:is|up\s*to|till)|अंतिम\s+तिथि)\s*[:\-–]?\s*([^\n]{0,90})/gi;

  const candidateDates: string[] = [];
  let lm: RegExpExecArray | null;
  while ((lm = lastDateRegex.exec(text)) !== null) {
    const dt = parseDateFromFragment(lm[1] || '');
    if (dt) candidateDates.push(dt);
  }
  if (candidateDates.length > 0) {
    // Prefer the latest valid explicit closing date when multiple lines exist (e.g., notice mentions extended date)
    candidateDates.sort();
    data.lastDate = candidateDates[candidateDates.length - 1];
    extractedFields.push('lastDate');
  }

  // 2. Total Posts / Vacancies
  const postsPatterns = [
    /(?:total\s+(?:no\.?\s*of\s+|number\s+of\s+)?(?:vacancies|posts)|number\s+of\s+vacancies|no\.?\s*of\s+(?:vacancies|posts)|कुल\s+पद)\s*[:\-–=]?\s*(\d{1,3}(?:,\d{2,3})*|\d{1,6})\b/i,
    /\b(\d{1,3}(?:,\d{2,3})*|\d{1,6})\s+(?:vacancies|posts)\s+(?:are|is)\s+(?:available|advertised|notified|to\s+be\s+filled)/i
  ];
  for (const re of postsPatterns) {
    const m = text.match(re);
    if (m) {
      const count = Number(m[1].replace(/,/g, ''));
      if (Number.isInteger(count) && count >= 1 && count <= 500_000) {
        data.totalPosts = count;
        extractedFields.push('totalPosts');
        break;
      }
    }
  }

  // 3. Application Fee (exact ₹ amount or explicit Nil/Free/Exempted)
  const feeMatch = text.match(
    /(?:application\s+fee|examination\s+fee|exam\s+fee|registration\s+fee|fee\s+payable|आवेदन\s+शुल्क)\s*[:\-–]?\s*([^\n]{0,220}(?:\n[^\n]{0,120})?)/i
  );
  if (feeMatch) {
    const feeBlock = feeMatch[1].replace(/\n/g, ' ');
    const explicitFreeOnly =
      /\b(no\s+application\s+fee|no\s+fee|fee\s+exempted|nil\s+fee|free\s+of\s+cost)\b/i.test(feeBlock) &&
      !/(?:rs\.?|inr|₹)\s*[1-9]\d{1,4}/i.test(feeBlock);

    if (explicitFreeOnly) {
      data.fee = '₹0 (No Application Fee)';
      data.feeBreakdown = {
        general: '₹0 (Nil)',
        obc: '₹0 (Nil)',
        ews: '₹0 (Nil)',
        scSt: '₹0 (Nil)',
        femalePwbd: '₹0 (Nil)',
        paymentMode: 'No fee required (as stated in official PDF)'
      };
      extractedFields.push('fee');
    } else {
      const amounts = Array.from(feeBlock.matchAll(/(?:₹|rs\.?|inr)\s*([0-9][0-9,]{1,5})(?:\s*\/-)?/gi))
        .map((m) => Number(m[1].replace(/,/g, '')))
        .filter((n) => n >= 10 && n <= 10_000);
      const uniqueAmounts = Array.from(new Set(amounts)).sort((a, b) => b - a);

      if (uniqueAmounts.length > 0) {
        const genAmt = uniqueAmounts[0];
        const lowerAmt = uniqueAmounts.length > 1 ? uniqueAmounts[uniqueAmounts.length - 1] : null;
        const scStExempt = /\b(sc|st|pwbd|pwd|female|women|ex-?servicemen)\b[^.]{0,60}\b(exempt(?:ed)?|nil|free|no\s+fee|₹\s*0|rs\.?\s*0)\b/i.test(
          feeBlock
        );
        const scStLabel = scStExempt
          ? '₹0 (Exempted as per PDF)'
          : lowerAmt !== null
          ? `₹${lowerAmt}`
          : 'Check Official PDF';

        data.fee =
          scStExempt || lowerAmt !== null
            ? `₹${genAmt} (Gen/UR) · ${scStExempt ? '₹0 (SC/ST/Exempted)' : `₹${lowerAmt} (Reserved)`}`
            : `₹${genAmt} (as per Official PDF)`;
        data.feeBreakdown = {
          general: `₹${genAmt}`,
          obc: `₹${genAmt}`,
          ews: lowerAmt !== null ? `₹${lowerAmt}` : `₹${genAmt} (Verify in PDF)`,
          scSt: scStLabel,
          femalePwbd: scStExempt ? '₹0 (Exempted)' : 'Check Official PDF',
          paymentMode: 'Online / Official Portal (Extracted from PDF)'
        };
        extractedFields.push('fee');
      }
    }
  }

  // 4. Educational Qualification (concise detected degrees/levels from qualification section)
  const qualSectionMatch = text.match(
    /(?:essential\s+qualification|educational\s+qualification|minimum\s+qualification|qualification(?:\s*\/\s*experience)?|eligibility\s+criteria|शैक्षिक\s+योग्यता)\s*[:\-–]?\s*([^\n]{0,280}(?:\n[^\n]{0,160})?)/i
  );
  const qualScope = qualSectionMatch ? qualSectionMatch[1].replace(/\n/g, ' ') : text.slice(0, 6000);
  const qualLabels: Array<[RegExp, string]> = [
    [/\b(mbbs)\b/i, 'MBBS'],
    [/\b(b\.?\s*sc\.?\s*nursing)\b/i, 'B.Sc Nursing'],
    [/\b(gnm)\b/i, 'GNM'],
    [/\b(anm)\b/i, 'ANM'],
    [/\b(b\.?\s*pharma|m\.?\s*pharma|d\.?\s*pharma)\b/i, 'Pharmacy Degree/Diploma'],
    [/\b(ph\.?\s*d\.?)\b/i, 'Ph.D'],
    [/\b(m\.?\s*tech|m\.?\s*e\.?\b)/i, 'M.Tech/M.E.'],
    [/\b(b\.?\s*tech|b\.?\s*e\.?\b)/i, 'B.Tech/B.E.'],
    [/\b(post\s*graduat(?:e|ion)|master'?s\s+degree|m\.?\s*sc\.?|m\.?\s*com\.?|m\.?\s*a\.?\b|mca|mba)\b/i, 'Post Graduate'],
    [/\b(b\.?\s*ed\.?)\b/i, 'B.Ed'],
    [/\b(ll\.?\s*b\.?)\b/i, 'LLB'],
    [/\b(bachelor'?s\s+degree|graduat(?:e|ion)|any\s+degree|b\.?\s*sc\.?|b\.?\s*com\.?|b\.?\s*a\.?\b|bca|bba)\b/i, 'Graduate'],
    [/\b(diploma)\b/i, 'Diploma'],
    [/\b(iti|ncvt|scvt)\b/i, 'ITI'],
    [/\b(12th|10\+2|intermediate|higher\s+secondary|hsc)\b/i, '12th (10+2)'],
    [/\b(10th|matric(?:ulation)?|high\s+school|sslc|ssc)\b/i, '10th Pass']
  ];
  const matchedQuals: string[] = [];
  for (const [re, label] of qualLabels) {
    if (re.test(qualScope) && !matchedQuals.includes(label)) {
      matchedQuals.push(label);
    }
    if (matchedQuals.length >= 4) break;
  }
  if (matchedQuals.length > 0 && qualSectionMatch) {
    data.qualification = `${matchedQuals.join(' / ')} (from Official PDF)`;
    extractedFields.push('qualification');
  }

  // 5. Age Limit
  const ageSection = text.match(/(?:age\s+limit|upper\s+age(?:\s+limit)?|minimum\s+age|आयु\s+सीमा)\s*[:\-–]?\s*([^\n]{0,160})/i);
  if (ageSection) {
    const line = ageSection[1];
    const range = line.match(/\b(1[6-9]|2\d|3\d|4\d)\s*(?:to|-|–|years?\s+to)\s*(2\d|3\d|4\d|5\d|6[0-5])\s*(?:years?|yrs\.?)?/i);
    if (range) {
      const minA = Number(range[1]);
      const maxA = Number(range[2]);
      if (minA < maxA) {
        data.minAge = minA;
        data.maxAge = maxA;
        data.ageLimit = `${minA} - ${maxA} Years (as per Official PDF)`;
        extractedFields.push('ageLimit');
      }
    } else {
      const maxOnly = line.match(/(?:not\s+exceeding|up\s+to|maximum|below|max\.?)\s*(2\d|3\d|4\d|5\d|6[0-5])\s*(?:years?|yrs\.?)/i);
      if (maxOnly) {
        const maxA = Number(maxOnly[1]);
        data.minAge = 18;
        data.maxAge = maxA;
        data.ageLimit = `Up to ${maxA} Years (as per Official PDF)`;
        extractedFields.push('ageLimit');
      }
    }
  }

  // 6. Advertisement / Notification No.
  const advtMatch = text.match(
    /(?:advt\.?\s*no\.?|advertisement\s+no\.?|notification\s+no\.?|cen\s+no\.?|vacancy\s+no\.?)\s*[:\-–]?\s*([A-Za-z0-9/_().-]{3,38})/i
  );
  if (advtMatch && !/^(of|the|for|date|dated|is|are)$/i.test(advtMatch[1])) {
    data.advertisementNo = advtMatch[1].replace(/[.,;:]$/, '');
    extractedFields.push('advertisementNo');
  }

  return { data, extractedFields };
}

const MATCH_STOPWORDS = new Set([
  'the', 'and', 'for', 'with', 'from', 'that', 'this', 'your', 'are', 'was', 'has', 'have',
  'all', 'new', 'out', 'now', 'via', 'not', 'but', 'per', 'pdf', 'http', 'https', 'www',
  'recruitment', 'vacancy', 'vacancies', 'bharti', 'notification', 'notice', 'advt',
  'advertisement', 'online', 'form', 'forms', 'apply', 'portal', 'official', 'govt',
  'government', 'india', 'indian', 'state', 'board', 'commission', 'live', 'released',
  'declared', 'download', 'direct', 'link', 'check', 'latest', 'update', 'updates',
  'posts', 'post', 'job', 'jobs', 'career', 'careers', 'active', 'open', 'closing',
  'last', 'date', 'exam', 'exams', 'examination', 'admit', 'card', 'hall', 'ticket',
  'answer', 'key', 'result', 'results', 'merit', 'list', 'scorecard', 'syllabus',
  'response', 'sheet', 'provisional', 'final', 'tentative', 'window', 'objection',
  'group', 'phase', 'stage', 'grade', 'level', 'scale', 'tier', 'paper', 'mains',
  'prelims', 'pre', 'written', 'test', 'total', 'various', 'multiple', 'dept', 'department',
  'delhi', 'lucknow', 'mumbai', 'kolkata', 'chennai', 'bengaluru', 'bangalore', 'hyderabad',
  'patna', 'jaipur', 'bhopal', 'chandigarh', 'pune', 'nagpur', 'kanpur', 'varanasi',
  'gorakhpur', 'prayagraj', 'allahabad', 'dehradun', 'ranchi', 'raipur', 'guwahati',
  'uttar', 'pradesh', 'madhya', 'bihar', 'rajasthan', 'haryana', 'punjab', 'uttarakhand',
  'jharkhand', 'chhattisgarh', 'maharashtra', 'gujarat', 'karnataka', 'kerala', 'tamil',
  'nadu', 'andhra', 'telangana', 'odisha', 'bengal', 'assam', 'himachal', 'jammu', 'kashmir',
  'aiims', 'sgpgi', 'sgpgims', 'kgmu', 'csir', 'icmr', 'icar', 'isro', 'drdo', 'barc',
  'upsc', 'ssc', 'rrb', 'rrc', 'ibps', 'sbi', 'rbi', 'nta', 'dsssb', 'uppsc', 'upsssc',
  'bpsc', 'bssc', 'mppsc', 'rpsc', 'rssb', 'hssc', 'mpsc', 'tnpsc', 'kpsc', 'wbpsc',
  'opsc', 'gpsc', 'jkssb', 'grse', 'hal', 'bhel', 'sail', 'ntpc', 'ongc', 'iocl', 'gail',
  '2024', '2025', '2026', '2027', '2028', 'jan', 'feb', 'mar', 'apr', 'may', 'jun',
  'jul', 'aug', 'sep', 'sept', 'oct', 'nov', 'dec'
]);

const JUNK_PDF_RE =
  /(security[-_ ]?audit|annual[-_ ]?report|audit[-_ ]?report|tender|rfp|nit[-_]|corrigendum[-_ ]?tender|rti|citizen[-_ ]?charter|budget|balance[-_ ]?sheet|financial[-_ ]?statement|posh|sexual[-_ ]?harassment|grievance|holiday[-_ ]?list|telephone[-_ ]?directory|newsletter|magazine|annual[-_ ]?account|vigilance|anti[-_ ]?ragging|privacy[-_ ]?policy|terms[-_ ]?of|user[-_ ]?manual|faq|sitemap|kept[-_ ]?on[-_ ]?hold|litigation|debar)/i;

function extractAdvtNumbers(text: string): string[] {
  const found = new Set<string>();
  const re = /(?:advt\.?|advertisement|cen|no\.?)?\s*([a-z]{0,4}\s*0?\d{1,3}\s*[\/-]\s*20\d{2}|\b0?\d{1,3}\s*\/\s*\d{2}\b)/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    const norm = m[1].toLowerCase().replace(/\s+/g, '').replace(/-/g, '/').replace(/^0+(\d)/, '$1');
    if (norm.length >= 4) found.add(norm);
  }
  return Array.from(found);
}

function normalizeAdvtToken(raw: string): string {
  return raw.toLowerCase().replace(/\s+/g, '').replace(/-/g, '/').replace(/\/0+(\d)/g, '/$1').replace(/^0+(\d)/, '$1');
}

function extractSignificantKeywords(title: string): string[] {
  const tokens = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !MATCH_STOPWORDS.has(w) && !/^\d+$/.test(w));
  return Array.from(new Set(tokens));
}

function hasStrongContext(ctx?: PdfMatchContext): boolean {
  if (!ctx) return false;
  if (ctx.advertisementNo && ctx.advertisementNo.trim().length >= 3) return true;
  if (ctx.jobTitle && extractSignificantKeywords(ctx.jobTitle).length >= 1) return true;
  return false;
}

export function scorePdfCandidateForJob(
  pdfUrl: string,
  anchorText: string,
  context?: PdfMatchContext
): { score: number; matchedKeywords: number; matchedAdvt: boolean; rejectedMismatch: boolean } {
  const combined = `${anchorText} ${pdfUrl}`.toLowerCase();
  const lowerUrl = pdfUrl.toLowerCase();
  if (JUNK_PDF_RE.test(combined)) {
    return { score: -999, matchedKeywords: 0, matchedAdvt: false, rejectedMismatch: true };
  }
  let score = 0;
  let matchedKeywords = 0;
  let matchedAdvt = false;
  let rejectedMismatch = false;

  const isAdmitCtx = context?.category === 'admit-card' || context?.category === 'samvida-admit-card';
  const isAnswerKeyCtx = context?.category === 'answer-key';
  const isResultCtx = context?.category === 'result';

  if (isAdmitCtx) {
    if (/(admit.?card|hall.?ticket|call.?letter|city.?intimation|exam.?schedule)/i.test(combined)) score += 4;
    if (/(answer.?key|result|merit.?list|final.?selection|circulars-orders)/i.test(combined)) score -= 8;
  } else if (isAnswerKeyCtx) {
    if (/(answer.?key|response.?sheet|objection|provisional.?key|omr)/i.test(combined)) score += 4;
    if (/(admit.?card|hall.?ticket|syllabus)/i.test(anchorText)) score -= 6;
  } else if (isResultCtx) {
    if (/(result|merit.?list|scorecard|selected|cut.?off|shortlist)/i.test(combined)) score += 4;
    if (/(admit.?card|hall.?ticket|syllabus)/i.test(anchorText)) score -= 6;
  } else {
    if (/(advt|advertisement|detailed.?notif|notification|recruitment|vacancy|bharti)/i.test(combined)) score += 3;
    if (/(corrigendum|notice|circular|brochure|bulletin|information)/i.test(combined)) score += 2;
    if (/(syllabus|answer.?key|result|hindi.?manual|user.?manual|faq)/i.test(anchorText)) score -= 6;
    if (/(dr\.\s+[a-z]+\s+[a-z]+.*interview|interview\s+notice\s+\d)/i.test(combined)) {
      return { score: -999, matchedKeywords: 0, matchedAdvt: false, rejectedMismatch: true };
    }
  }

  if (!context) {
    return { score, matchedKeywords: 0, matchedAdvt: false, rejectedMismatch: false };
  }

  const targetAdvts = new Set<string>([
    ...extractAdvtNumbers(context.advertisementNo || ''),
    ...extractAdvtNumbers(context.jobTitle || '')
  ]);
  const normCombined = combined.replace(/%2f/g, '/').replace(/\s+/g, '').replace(/-/g, '/');

  if (targetAdvts.size > 0) {
    for (const advt of targetAdvts) {
      const variants = [advt, normalizeAdvtToken(advt), advt.replace('/', '-')];
      if (variants.some((v) => v && normCombined.includes(v.replace(/-/g, '/')))) {
        matchedAdvt = true;
        score += 15;
        break;
      }
    }
    if (!matchedAdvt) {
      const candidateAdvts = extractAdvtNumbers(`${anchorText} ${lowerUrl.replace(/%2f/g, '/')}`);
      if (candidateAdvts.length > 0) {
        rejectedMismatch = true;
        score -= 10;
      }
    }
  }

  const keywords = extractSignificantKeywords(context.jobTitle || '');
  for (const kw of keywords) {
    const kwRe = new RegExp(`(?:^|[^a-z0-9])${kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?:$|[^a-z0-9])`, 'i');
    if (kwRe.test(combined)) {
      matchedKeywords += 1;
      score += 4;
    }
  }

  if (context.noticeYear && combined.includes(String(context.noticeYear))) {
    score += 2;
  }

  return { score, matchedKeywords, matchedAdvt, rejectedMismatch };
}

export function verifyPdfTextMatchesJob(
  fullText: string,
  context?: PdfMatchContext
): { matched: boolean; reason: string } {
  if (!hasStrongContext(context)) {
    return { matched: true, reason: 'no_context_filter' };
  }
  const lower = fullText.toLowerCase();
  const normText = lower.replace(/\s+/g, '').replace(/-/g, '/');

  const targetAdvts = [
    ...extractAdvtNumbers(context?.advertisementNo || ''),
    ...extractAdvtNumbers(context?.jobTitle || '')
  ];
  if (targetAdvts.length > 0) {
    for (const advt of targetAdvts) {
      if (normText.includes(advt) || normText.includes(normalizeAdvtToken(advt))) {
        return { matched: true, reason: `Matched advertisement number ${advt}` };
      }
    }
  }

  const keywords = extractSignificantKeywords(context?.jobTitle || '');
  const hits = keywords.filter((kw) => {
    const kwRe = new RegExp(`(?:^|[^a-z0-9])${kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?:$|[^a-z0-9])`, 'i');
    return kwRe.test(lower);
  });

  const requiredHits = keywords.length >= 3 ? 2 : 1;
  if (keywords.length > 0 && hits.length >= requiredHits) {
    if (targetAdvts.length > 0) {
      // Explicit Advt. No. was requested but missing from PDF — verify it isn't a different Advt. No. PDF
      const pdfAdvts = extractAdvtNumbers(fullText.slice(0, 2500));
      if (pdfAdvts.length > 0) {
        return { matched: false, reason: `Expected Advt. ${targetAdvts[0]} but PDF lists ${pdfAdvts[0]}` };
      }
    }
    return { matched: true, reason: `Matched job keywords: ${hits.slice(0, 4).join(', ')}` };
  }

  return {
    matched: false,
    reason: `PDF text did not match target job (${hits.length}/${requiredHits} required keyword hits)`
  };
}

export async function discoverPdfUrlFromHtml(
  pageUrl: string,
  isAllowedDomain: (u: string) => boolean,
  context?: PdfMatchContext
): Promise<string | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6000);
  try {
    const res = await fetch(pageUrl, {
      signal: controller.signal,
      redirect: 'follow',
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; fillupo.in-pdf-reader/1.0)',
        Accept: 'text/html,application/xhtml+xml'
      }
    });
    if (!res.ok) return null;
    if (validateSafeUrl(res.url || pageUrl, isAllowedDomain) !== 'ok') return null;
    const { buffer, tooLarge } = await readResponseWithLimit(res, MAX_HTML_BYTES);
    if (tooLarge) return null;
    const html = new TextDecoder('utf-8', { fatal: false }).decode(buffer);
    return selectMatchingPdfFromHtml(html, res.url || pageUrl, isAllowedDomain, context);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export function selectMatchingPdfFromHtml(
  html: string,
  baseUrl: string,
  isAllowedDomain: (u: string) => boolean,
  context?: PdfMatchContext
): string | null {
  const base = new URL(baseUrl);
  const linkRegex = /<a\b[^>]*href\s*=\s*["']([^"']+\.pdf(?:\?[^"']*)?)["'][^>]*>([\s\S]*?)<\/a>/gi;
  const candidates: Array<{ url: string; score: number; matchedKeywords: number; matchedAdvt: boolean; rejectedMismatch: boolean }> = [];
  const strictMode = hasStrongContext(context);
  const totalKeywords = extractSignificantKeywords(context?.jobTitle || '').length;

  let m: RegExpExecArray | null;
  while ((m = linkRegex.exec(html)) !== null) {
    let absUrl: string;
    try {
      absUrl = new URL(m[1].trim(), base).toString();
    } catch {
      continue;
    }
    if (validateSafeUrl(absUrl, isAllowedDomain) !== 'ok') continue;
    const anchorText = m[2].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    const res = scorePdfCandidateForJob(absUrl, anchorText, context);
    if (strictMode && res.rejectedMismatch) continue;
    candidates.push({ url: absUrl, ...res });
  }

  candidates.sort((a, b) => b.score - a.score);
  const best = candidates[0];
  if (!best) return null;

  if (strictMode) {
    const minKeywords = totalKeywords >= 2 ? 2 : 1;
    const strongEnough =
      best.matchedAdvt ||
      (best.matchedKeywords >= minKeywords && best.score >= (minKeywords === 2 ? 8 : 6));
    if (!strongEnough) return null;
  }

  return best.url;
}

export async function extractOfficialPdfDetails(
  rawUrl: string,
  isAllowedDomain: (u: string) => boolean,
  matchContext?: PdfMatchContext
): Promise<PdfExtractionResult> {
  const check = validateSafeUrl(rawUrl, isAllowedDomain);
  if (check !== 'ok') {
    return { ok: false, extractedFields: [], data: {}, reason: check };
  }

  // Resolve direct PDF link (either given URL is already a PDF, or discover PDF link from official HTML notice page)
  let pdfUrl = rawUrl;
  const looksLikePdf = /\.pdf(?:$|\?|#)/i.test(rawUrl);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  try {
    const res = await fetch(pdfUrl, {
      signal: controller.signal,
      redirect: 'follow',
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; fillupo.in-pdf-reader/1.0)',
        Accept: 'application/pdf,text/html;q=0.9,*/*;q=0.8'
      }
    });

    if (!res.ok) {
      return { ok: false, pdfUrl, extractedFields: [], data: {}, reason: 'fetch_failed' };
    }

    const finalUrl = res.url || pdfUrl;
    if (validateSafeUrl(finalUrl, isAllowedDomain) !== 'ok') {
      return { ok: false, pdfUrl: finalUrl, extractedFields: [], data: {}, reason: 'domain_not_allowed' };
    }

    const contentType = (res.headers.get('content-type') || '').toLowerCase();
    const isPdfResponse = contentType.includes('application/pdf') || /\.pdf(?:$|\?|#)/i.test(finalUrl);

    if (!isPdfResponse && !looksLikePdf) {
      // It's an HTML notice page — search it for an official notification PDF link
      await res.body?.cancel().catch(() => {});
      const discoveredPdf = await discoverPdfUrlFromHtml(finalUrl, isAllowedDomain, matchContext);
      if (!discoveredPdf) {
        return { ok: false, pdfUrl: finalUrl, verifiedMatch: false, extractedFields: [], data: {}, reason: 'pdf_link_not_found' };
      }
      pdfUrl = discoveredPdf;
      const pdfRes = await fetch(pdfUrl, {
        signal: controller.signal,
        redirect: 'follow',
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; fillupo.in-pdf-reader/1.0)',
          Accept: 'application/pdf,*/*;q=0.8'
        }
      });
      if (!pdfRes.ok) {
        return { ok: false, pdfUrl, extractedFields: [], data: {}, reason: 'fetch_failed' };
      }
      if (validateSafeUrl(pdfRes.url || pdfUrl, isAllowedDomain) !== 'ok') {
        return { ok: false, pdfUrl: pdfRes.url || pdfUrl, extractedFields: [], data: {}, reason: 'domain_not_allowed' };
      }
      const { buffer, tooLarge } = await readResponseWithLimit(pdfRes, MAX_PDF_BYTES);
      if (tooLarge) return { ok: false, pdfUrl, extractedFields: [], data: {}, reason: 'too_large' };
      if (!isPdfMagicBytes(buffer)) {
        return { ok: false, pdfUrl, extractedFields: [], data: {}, reason: 'not_a_pdf' };
      }
      return await parsePdfBuffer(buffer, pdfRes.url || pdfUrl, matchContext);
    }

    const { buffer, tooLarge } = await readResponseWithLimit(res, MAX_PDF_BYTES);
    if (tooLarge) return { ok: false, pdfUrl: finalUrl, extractedFields: [], data: {}, reason: 'too_large' };
    if (!isPdfMagicBytes(buffer)) {
      return { ok: false, pdfUrl: finalUrl, extractedFields: [], data: {}, reason: 'not_a_pdf' };
    }
    return await parsePdfBuffer(buffer, finalUrl, matchContext);
  } catch {
    return { ok: false, pdfUrl, extractedFields: [], data: {}, reason: 'fetch_failed' };
  } finally {
    clearTimeout(timer);
  }
}

async function parsePdfBuffer(
  buffer: Uint8Array,
  pdfUrl: string,
  matchContext?: PdfMatchContext
): Promise<PdfExtractionResult> {
  try {
    const { totalPages, text } = await extractPdfText(buffer);
    const fullText = typeof text === 'string' ? text : '';
    if (fullText.trim().length < 40) {
      return {
        ok: false,
        pdfUrl,
        pageCount: totalPages,
        textLength: fullText.trim().length,
        extractedFields: [],
        data: {},
        reason: 'scanned_or_empty_pdf'
      };
    }

    const matchCheck = verifyPdfTextMatchesJob(fullText, matchContext);
    if (!matchCheck.matched) {
      return {
        ok: false,
        pdfUrl,
        pageCount: totalPages,
        textLength: fullText.length,
        verifiedMatch: false,
        matchReason: matchCheck.reason,
        extractedFields: [],
        data: {},
        reason: 'job_mismatch'
      };
    }

    const { data, extractedFields } = parseOfficialNoticeText(fullText);
    return {
      ok: true,
      pdfUrl,
      pageCount: totalPages,
      textLength: fullText.length,
      verifiedMatch: true,
      matchReason: matchCheck.reason,
      extractedFields,
      data
    };
  } catch {
    return { ok: false, pdfUrl, extractedFields: [], data: {}, reason: 'parse_error' };
  }
}
