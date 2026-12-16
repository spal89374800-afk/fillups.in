/**
 * Resolves the best official links for a notice.
 *
 * Goal: when a user clicks "Official PDF" they should land on the exact PDF;
 * when login/apply is needed they should land on the exact login page; when
 * only a notice page exists we open that page (not a homepage, not a Google
 * search). Homepage is the last fallback and is labelled honestly.
 */

const OFFICIAL_SUFFIXES = ['.gov.in', '.nic.in', '.gov', '.ac.in'];

export function isOfficialUrl(raw) {
  try {
    const url = new URL(String(raw || ''));
    const host = url.hostname.toLowerCase();
    return (url.protocol === 'https:' || url.protocol === 'http:') &&
      !url.username && !url.password &&
      OFFICIAL_SUFFIXES.some(suffix => host === suffix.slice(1) || host.endsWith(suffix));
  } catch {
    return false;
  }
}

export function normalizeUrl(raw) {
  const value = String(raw || '').trim();
  if (!value) return '';
  try {
    const url = new URL(value.startsWith('http') ? value : `https://${value.replace(/^\/+/, '')}`);
    // Prefer https, but keep http for old govt PDFs that only serve http.
    return url.toString();
  } catch {
    return '';
  }
}

export function isDirectPdfUrl(value) {
  const url = normalizeUrl(value);
  if (!url) return false;
  try {
    return /\.pdf$/i.test(decodeURIComponent(new URL(url).pathname));
  } catch {
    return /\.pdf(?:[?#]|$)/i.test(url);
  }
}

export function isHomepageUrl(value) {
  const url = normalizeUrl(value);
  if (!url) return false;
  try {
    const u = new URL(url);
    const path = (u.pathname || '/').replace(/\/+$/, '');
    return path === '' && !u.search && !u.hash;
  } catch {
    return false;
  }
}

export function officialHomepage(value) {
  const url = normalizeUrl(value);
  if (!url) return '';
  try {
    const u = new URL(url);
    return `${u.protocol}//${u.hostname}/`;
  } catch {
    return '';
  }
}

export function isLoginOrApplyUrl(value) {
  const url = normalizeUrl(value).toLowerCase();
  if (!url) return false;
  return /\/(login|signin|sign-in|apply|registration|register|candidate-login|recruitment\/apply|online-application|onlinereg|userlogin)\b/i.test(url)
    || /[?&](login|apply|register)=/i.test(url);
}

function sameHost(a, b) {
  try {
    return new URL(normalizeUrl(a)).hostname.toLowerCase() === new URL(normalizeUrl(b)).hostname.toLowerCase();
  } catch {
    return false;
  }
}

function pickFirst(...values) {
  for (const value of values) {
    const url = normalizeUrl(value);
    if (url) return url;
  }
  return '';
}

/**
 * Resolve links for a notice-like object.
 * Accepts both backend notice shape and frontend/live shapes.
 */
export function resolveNoticeLinks(notice = {}) {
  const rawPdf = pickFirst(notice.officialPdfUrl, notice.pdfUrl);
  const rawApply = pickFirst(notice.applicationUrl, notice.applyOnlineUrl, notice.applyLoginUrl);
  const rawNotice = pickFirst(notice.noticeUrl, notice.applyUrl, notice.sourceUrl);
  const rawWebsite = pickFirst(notice.websiteUrl, notice.officialWebsiteUrl);

  const pdfUrl = isDirectPdfUrl(rawPdf) ? rawPdf : (isDirectPdfUrl(rawNotice) ? rawNotice : '');
  // Notice page: a non-PDF official page that is not just a bare homepage.
  let noticeUrl = '';
  if (rawNotice && !isDirectPdfUrl(rawNotice)) noticeUrl = rawNotice;
  else if (rawPdf && !isDirectPdfUrl(rawPdf)) noticeUrl = rawPdf;

  // Apply/login: prefer explicit applicationUrl, else a login-like noticeUrl.
  let applyUrl = rawApply;
  if (!applyUrl && isLoginOrApplyUrl(noticeUrl)) applyUrl = noticeUrl;
  // If the only specific page is itself a login/apply page, treat it as apply.
  const noticeIsLogin = isLoginOrApplyUrl(noticeUrl);

  // Website: real homepage/reference. Never a raw feed endpoint.
  let websiteUrl = rawWebsite;
  if (websiteUrl && !isOfficialUrl(websiteUrl) && rawNotice) websiteUrl = officialHomepage(rawNotice);
  if (!websiteUrl) websiteUrl = officialHomepage(noticeUrl || pdfUrl || applyUrl);

  // If the "notice page" is actually just the homepage and we have no better
  // specific page, keep it as website but don't pretend it's a notice page.
  const noticeIsHomepage = isHomepageUrl(noticeUrl);
  const noticeIsUseful = !!noticeUrl && !noticeIsHomepage && !noticeIsLogin;
  const applyIsUseful = !!applyUrl && applyUrl !== websiteUrl;

  // Primary action: exact PDF > useful notice page > apply/login > website.
  let primaryUrl = '';
  let primaryKind = 'website';
  if (pdfUrl) { primaryUrl = pdfUrl; primaryKind = 'pdf'; }
  else if (noticeIsUseful) { primaryUrl = noticeUrl; primaryKind = 'notice'; }
  else if (applyIsUseful) { primaryUrl = applyUrl; primaryKind = 'apply'; }
  else { primaryUrl = websiteUrl || noticeUrl || applyUrl || ''; primaryKind = 'website'; }

  // A second action users often need: apply/login when primary is PDF/notice.
  let secondaryApplyUrl = '';
  if (applyIsUseful && primaryKind !== 'apply' && applyUrl !== primaryUrl) secondaryApplyUrl = applyUrl;

  return {
    pdfUrl,
    noticeUrl: noticeIsUseful ? noticeUrl : '',
    applyUrl: applyIsUseful ? applyUrl : '',
    websiteUrl: websiteUrl || '',
    primaryUrl,
    primaryKind,
    secondaryApplyUrl,
    // True when we have no specific document/page, only a homepage.
    homepageOnly: !pdfUrl && !noticeIsUseful && !applyIsUseful,
  };
}

export function primaryLabel(links, lang = 'en') {
  const hi = String(lang).toLowerCase().startsWith('hi');
  switch (links.primaryKind) {
    case 'pdf': return hi ? 'आधिकारिक PDF खोलें' : 'Open Official PDF';
    case 'notice': return hi ? 'आधिकारिक सूचना पेज' : 'Open Official Notice';
    case 'apply': return hi ? 'आधिकारिक आवेदन / लॉगिन' : 'Official Apply / Login';
    default: return hi ? 'आधिकारिक वेबसाइट' : 'Official Website';
  }
}

export function applyLabel(lang = 'en') {
  const hi = String(lang).toLowerCase().startsWith('hi');
  return hi ? 'आधिकारिक आवेदन / लॉगिन' : 'Official Apply / Login';
}
