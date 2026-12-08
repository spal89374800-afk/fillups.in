/**
 * Conservative extraction of factual fields from an official government notice
 * PDF. Used by the backend API and by the static page generator.
 *
 * Rules:
 * - Only values that the notice actually writes are returned.
 * - If a field is not clearly present, it stays undefined. Callers must show
 *   "Not mentioned in the official notice" instead of guessing.
 * - Scanned/image-only PDFs are not OCR'd here; they simply yield no fields.
 */
export const NOTICE_FACTS_VERSION = 5;

const OFFICIAL_SUFFIXES = ['.gov.in', '.nic.in', '.gov', '.ac.in'];
const MAX_PDF_BYTES = 15_000_000;
const MAX_PDF_PAGES = 15;

export function normalizeNoticeText(value) {
  return String(value ?? '')
    .replace(/\u00a0/g, ' ')
    .replace(/[\r\n]+/g, ' ')
    .replace(/[ \t]+/g, ' ')
    .trim();
}

function cleanFact(value, maxLength = 260) {
  const text = String(value ?? '')
    .replace(/\s+/g, ' ')
    .replace(/^[\s:;,.–—-]+|[\s:;,.–—-]+$/g, '')
    .trim();
  return text ? text.slice(0, maxLength) : undefined;
}

// Rejects the broken glyph runs that pdf.js returns for some scanned/fontless
// PDFs, so garbage never reaches the public notice page.
function isReadableFact(value, maxWords = 40) {
  const text = String(value || '').trim();
  if (!text) return false;
  if (/[\uFFFD\u0000-\u0008\u000B\u000C\u000E-\u001F]/.test(text)) return false;
  if (/https?:\/\/|www\./i.test(text)) return false;
  if (text.split(/\s+/).length > maxWords) return false;
  return true;
}

export function isOfficialNoticeUrl(raw) {
  try {
    const url = new URL(String(raw || ''));
    const host = url.hostname.toLowerCase();
    return url.protocol === 'https:' &&
      !url.username &&
      !url.password &&
      (!url.port || url.port === '443') &&
      OFFICIAL_SUFFIXES.some(suffix => host.endsWith(suffix));
  } catch {
    return false;
  }
}

// Dates in Indian government PDFs are usually DD/MM/YYYY or DD Month YYYY.
// Date-only values become 23:59:59 IST so a notice stays live through its
// whole last day.
export function parseNoticeDate(value) {
  const text = cleanFact(value, 80);
  if (!text) return undefined;
  const numeric = text.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  const isoDate = text.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const monthName = text.match(/^(\d{1,2})\s+([A-Za-z]{3,9})\s+(\d{4})$/);
  if (numeric || isoDate || monthName) {
    const year = Number(numeric ? numeric[3] : isoDate ? isoDate[1] : monthName?.[3]);
    let month = Number(numeric ? numeric[2] : isoDate ? isoDate[2] : NaN);
    const day = Number(numeric ? numeric[1] : isoDate ? isoDate[3] : monthName?.[1]);
    if (monthName) {
      const months = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
      month = months.indexOf(monthName[2].slice(0, 3).toLowerCase()) + 1;
    }
    if (!month) return undefined;
    const result = new Date(Date.UTC(year, month - 1, day, 18, 29, 59, 999));
    if (result.getUTCFullYear() === year && result.getUTCMonth() === month - 1 && result.getUTCDate() === day) {
      return result;
    }
    return undefined;
  }
  const parsed = new Date(text);
  return Number.isNaN(parsed.getTime()) ? undefined : parsed;
}

const DATE_CAPTURE = '((?:\\d{1,2}[/-]){2}\\d{4}|\\d{4}-\\d{2}-\\d{2}|\\d{1,2}\\s+[A-Za-z]{3,9}\\s+\\d{4})';

export function findLastDateFromText(value) {
  const text = normalizeNoticeText(value);
  const pattern = new RegExp(
    `(?:last\\s+date(?:\\s+(?:to\\s+apply|for\\s+(?:online\\s+)?(?:application|submission)))?|application\\s+(?:closing|last)\\s+date|closing\\s+date|deadline(?:\\s+for\\s+(?:online\\s+)?application)?|apply\\s+before)\\s*[:\\-–]?\\s*${DATE_CAPTURE}`,
    'i'
  );
  const match = text.match(pattern);
  return match ? parseNoticeDate(match[1]) : undefined;
}

export function findVacancyCountFromText(value) {
  const text = normalizeNoticeText(value);
  const patterns = [
    /(?:total\s+(?:no\.?\s+of\s+)?(?:posts?|vacanc(?:y|ies)|vacant\s+seats?))\s*[:\-–]?\s*([\d][\d,]{0,7})/i,
    /(?:number\s+of\s+(?:posts?|vacanc(?:y|ies)))\s*[:\-–]?\s*([\d][\d,]{0,7})/i,
    /(?:(?:no\.?|number)\s+of\s+(?:posts?|vacanc(?:y|ies)))\s*[:\-–]?\s*([\d][\d,]{0,7})/i,
    /tentative\s+vacanc(?:y|ies)\D{0,60}?(?:are|is|approx\.?|:)\s*([\d][\d,]{2,7})/i,
    /there\s+are\s+(?:approx\.?|about|around)?\s*([\d][\d,]{2,7})\s+(?:tentative\s+)?vacanc/i
  ];
  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (!match) continue;
    const count = Number(match[1].replace(/,/g, ''));
    if (Number.isInteger(count) && count > 0 && count <= 1_000_000) return count;
  }
  return undefined;
}

export function findQualificationFromText(value) {
  const text = normalizeNoticeText(value);
  const matches = [...text.matchAll(/(?:educational\s+)?qualifications?\s*(?:\([^)]{0,60}\))?\s*[:\-–]?\s*([^\n]{8,400})/gi)];
  for (const match of matches) {
    const raw = match[1];
    const stop = raw.search(/\b(?:age|experience|pay\s*scale|salary|selection\s+(?:process|procedure)|application\s+fee|how\s+to\s+apply|last\s+date|desirable|note|eligibility\s+criteria)\b/i);
    let candidate = cleanFact(stop > 6 ? raw.slice(0, stop) : raw, 400);
    if (!candidate) continue;
    // Start at the qualification itself so surrounding prose is dropped.
    const marker = candidate.search(/\b(?:10th|12th|matric|intermediate|graduat\w*|degree|diploma|b\.?\s?tech|b\.?\s?sc|b\.?\s?com|b\.?\s?a\b|m\.?\s?sc|m\.?\s?a\b|m\.?\s?com|gnm|nursing|iti|post\s*graduate|ph\.?\s*d|certificate|equivalent)\b/i);
    if (marker > 0) candidate = candidate.slice(marker);
    const sentence = candidate.search(/[.;]\s/);
    if (sentence > 8) candidate = candidate.slice(0, sentence);
    candidate = cleanFact(candidate, 240);
    if (!candidate || !isReadableFact(candidate, 35)) continue;
    // A qualification line does not contain a calendar date; if it does, the
    // match came from surrounding prose.
    if (/\b\d{1,2}[./-]\d{1,2}[./-]\d{4}\b/.test(candidate)) continue;
    // Lists of documents (certificates, ID proofs) are not qualifications.
    if (/\b(?:pwbd|documents?|self[- ]attested)\b/i.test(candidate)) continue;
    if (/^certificate\b(?!\s+(?:in|of|from|course))/i.test(candidate)) continue;
    if (/\b(degree|diploma|graduate|graduation|matric|10th|12th|intermediate|b\.?\s?tech|b\.?\s?sc|b\.?\s?com|b\.?\s?a\b|m\.?\s?sc|m\.?\s?a\b|m\.?\s?com|gnm|nursing|iti|post\s*graduate|ph\.?\s*d|certificate|pass(?:ed)?|equivalent)\b/i.test(candidate)) {
      return candidate;
    }
  }
  return undefined;
}

export function findAgeLimitFromText(value) {
  const text = normalizeNoticeText(value);
  // A clear 18-27 / 18 to 27 years range is the safest form.
  const range = text.match(/(?:^|[^0-9])(\d{1,2})\s*(?:-|–|—|to)\s*(\d{1,2})\s*(?:years?|yrs?)(?:\s*(?:of\s+age|as\s+on[^.\n]{0,40}))?/i);
  if (range) {
    const min = Number(range[1]);
    const max = Number(range[2]);
    if (min >= 14 && max <= 70 && max > min) return `${min} to ${max} years`;
  }
  const labelled = text.match(/(?:minimum|maximum|upper|lower|relaxed)\s+age(?:\s+limit)?\s*(?:is|:|-|–)?\s*(\d{1,2})\s*(?:years?|yrs?)/i);
  if (labelled) {
    const limit = Number(labelled[1]);
    if (limit >= 14 && limit <= 70) {
      return cleanFact(labelled[0], 120);
    }
  }
  return undefined;
}

export function findApplicationFeeFromText(value) {
  const text = normalizeNoticeText(value);
  const match = text.match(/application\s+fee\s*[:\-–]?\s*([^\n]{0,260})/i);
  if (!match) return undefined;
  const raw = match[1];
  const amount = raw.match(/(?:₹|rs\.?|inr)\s*[\d,]+(?:\s*\/-)?(?:\s*\([^)]{0,80}\))?/i);
  if (amount) return cleanFact(amount[0], 120);
  if (/\b(?:no\s+(?:application\s+)?fee|nil|exempt(?:ed|ion)?|free\s+of\s+cost)\b/i.test(raw)) {
    return cleanFact(raw.slice(0, 160), 160);
  }
  return undefined;
}

export function findApplicationStartDateFromText(value) {
  const text = normalizeNoticeText(value);
  const pattern = new RegExp(
    `(?:application\\s+(?:start|starts|starting|begin|begins|opening)|online\\s+application\\s+(?:start|starts|begin|begins)|start(?:ing)?\\s+date(?:\\s+of\\s+(?:online\\s+)?application)?|opening\\s+date(?:\\s+of\\s+(?:online\\s+)?application)?|apply\\s+online\\s+from)\\s*(?:on|from|w\\.e\\.f\\.?)?\\s*[:\\-–]?\\s*${DATE_CAPTURE}`,
    'i'
  );
  const match = text.match(pattern);
  return match ? parseNoticeDate(match[1]) : undefined;
}

export function pickOfficialLinksFromAnnotations(annotations) {
  const urls = [];
  for (const annotation of Array.isArray(annotations) ? annotations : []) {
    const raw = annotation?.url || annotation?.unsafeUrl;
    if (typeof raw !== 'string' || !raw.trim()) continue;
    try {
      const url = new URL(raw.trim());
      if (!isOfficialNoticeUrl(url.toString())) continue;
      urls.push(url.toString());
    } catch {
      continue;
    }
  }
  const unique = [...new Set(urls)];
  const applicationUrl = unique.find(url =>
    /(?:apply|registration|register|online[-_ ]?form|recruit|career|vacanc)/i.test(url) &&
    !/\.pdf(?:[?#]|$)/i.test(url)
  );
  const syllabusUrl = unique.find(url => /syllabus|exam[-_ ]?pattern/i.test(url));
  return { applicationUrl, syllabusUrl };
}

export function parseNoticeFacts(text, links = {}) {
  const normalized = normalizeNoticeText(text);
  return {
    vacancyCount: findVacancyCountFromText(normalized),
    qualification: findQualificationFromText(normalized),
    ageLimit: findAgeLimitFromText(normalized),
    applicationFee: findApplicationFeeFromText(normalized),
    applicationStartDate: findApplicationStartDateFromText(normalized)?.toISOString(),
    lastDate: findLastDateFromText(normalized)?.toISOString(),
    applicationUrl: links.applicationUrl,
    syllabusUrl: links.syllabusUrl
  };
}

/**
 * @param {string} url
 * @param {{ maxPages?: number, fetchImpl?: (url: string) => Promise<Response> }} [options]
 */
export async function extractPdfNoticeFacts(url, { maxPages = MAX_PDF_PAGES, fetchImpl } = {}) {
  if (!isOfficialNoticeUrl(url)) throw new Error('Only official HTTPS PDF links are read.');
  const response = await (typeof fetchImpl === 'function'
    ? fetchImpl(url)
    : fetch(url, {
        headers: { 'user-agent': 'Mozilla/5.0 (compatible; fillupo.in notice reader)' },
        signal: AbortSignal.timeout(25_000)
      }));
  if (!response.ok) throw new Error(`PDF responded with HTTP ${response.status}.`);
  const contentType = response.headers.get('content-type') || '';
  if (!/pdf/i.test(contentType) && !/\.pdf(?:[?#]|$)/i.test(url)) {
    throw new Error('The official link is not a PDF.');
  }
  const length = Number(response.headers.get('content-length') || 0);
  if (length > MAX_PDF_BYTES) throw new Error('The official PDF is too large to read.');

  const data = new Uint8Array(await response.arrayBuffer());
  const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const doc = await getDocument({
    data,
    useWorkerFetch: false,
    isEvalSupported: false,
    useSystemFonts: true,
    disableFontFace: true
  }).promise;

  let text = '';
  const annotations = [];
  const totalPages = doc.numPages;
  try {
    const pageCount = Math.min(totalPages, maxPages);
    for (let pageNumber = 1; pageNumber <= pageCount; pageNumber++) {
      const page = await doc.getPage(pageNumber);
      const content = await page.getTextContent();
      text += content.items.map(item => item.str || '').join(' ') + '\n';
      try {
        annotations.push(...await page.getAnnotations());
      } catch {
        // Annotation extraction is optional; text fields still work.
      }
    }
  } finally {
    await doc.destroy();
  }

  return {
    ...parseNoticeFacts(text, pickOfficialLinksFromAnnotations(annotations)),
    pageCount: totalPages
  };
}
