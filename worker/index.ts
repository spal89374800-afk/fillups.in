// @ts-nocheck — Cloudflare Workers runtime types are provided by wrangler at deploy time.
// SEO pages are generated at the edge so crawlers always get crawlable HTML on the
// canonical domain, even when the origin app is asleep or not in production mode.

import { isBlockedNotice } from '../shared/blockedNotices.mjs';
import { isStaleNotice } from '../shared/noticeFreshness.mjs';
import { ALL_INDIA, STATES_AND_UTS, canonicalState } from '../shared/states.mjs';
import { resolveNoticeLinks, primaryLabel } from '../shared/noticeLinks.mjs';

const SITE_URL = 'https://fillupo.in';
const ORIGIN = 'https://fillups-in.onrender.com';
const CATALOG_TTL_MS = 60_000;
const EDGE_TTL_SECONDS = 300;
const SITEMAP_TTL_SECONDS = 60;

let catalogCache: { at: number; services: any[] } | null = null;
let noticeCache: { at: number; notices: any[] } | null = null;

function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeXml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

async function getServices(): Promise<any[]> {
  const now = Date.now();
  if (catalogCache && now - catalogCache.at < CATALOG_TTL_MS) return catalogCache.services;
  try {
    const res = await fetch(`${ORIGIN}/api/public/services`, {
      headers: { 'user-agent': 'Mozilla/5.0 (compatible; fillupo.in SEO worker)' }
    });
    if (!res.ok) throw new Error(`catalog ${res.status}`);
    const data = await res.json();
    const services = Array.isArray(data?.services) ? data.services : [];
    catalogCache = { at: now, services };
    return services;
  } catch {
    return catalogCache?.services || [];
  }
}

async function getNotices(): Promise<any[]> {
  const now = Date.now();
  if (noticeCache && now - noticeCache.at < CATALOG_TTL_MS) return noticeCache.notices;
  try {
    const res = await fetch(`${ORIGIN}/api/public/notices?limit=1000`, {
      headers: { 'user-agent': 'Mozilla/5.0 (compatible; fillupo.in SEO worker)' }
    });
    if (!res.ok) throw new Error(`notices ${res.status}`);
    const data = await res.json();
    const notices = (Array.isArray(data?.notices) ? data.notices : []).filter(
      (notice: unknown) => !isBlockedNotice(notice) && !isStaleNotice(notice)
    );
    noticeCache = { at: now, notices };
    return notices;
  } catch (error) {
    console.error('[worker] Government notice sitemap fetch failed:', error);
    return noticeCache?.notices || [];
  }
}

async function fetchNoticeList(url: URL): Promise<{ notices: any[]; states: string[] }> {
  const params = new URLSearchParams({ limit: '1000' });
  for (const key of ['state', 'category', 'q']) {
    const raw = url.searchParams.get(key)?.trim();
    if (!raw) continue;
    const value = key === 'state' ? canonicalState(raw) : raw;
    params.set(key, value.slice(0, key === 'q' ? 80 : 100));
  }
  const response = await fetch(`${ORIGIN}/api/public/notices?${params}`, {
    headers: { 'user-agent': 'Mozilla/5.0 (compatible; fillupo.in updates)' }
  });
  if (!response.ok) throw new Error(`notice list ${response.status}`);
  const data = await response.json();
  if (!data?.success || !Array.isArray(data.notices)) throw new Error('notice API returned an invalid response');
  const notices = data.notices
    .filter((notice: unknown) => !isBlockedNotice(notice) && !isStaleNotice(notice))
    .map((notice: any) => ({ ...notice, state: canonicalState(notice.state) }));
  const apiStates = Array.isArray(data.states) ? data.states.map(canonicalState) : [];
  const states = Array.from(new Set([...STATES_AND_UTS, ...apiStates]))
    .filter((state: string) => state !== ALL_INDIA)
    .sort((a: string, b: string) => a.localeCompare(b));
  return { notices, states };
}

async function fetchNotice(slug: string): Promise<{ notice?: any; expired: boolean; missing: boolean }> {
  // Notices removed from shared/blockedNotices.mjs stay gone even though the
  // origin database may still hold the old record.
  if (isBlockedNotice({ slug })) return { expired: true, missing: false };
  const response = await fetch(`${ORIGIN}/api/public/notices/${encodeURIComponent(slug)}`, {
    headers: { 'user-agent': 'Mozilla/5.0 (compatible; fillupo.in updates)' }
  });
  const data = await response.json().catch(() => ({}));
  if (response.status === 410 || data?.expired) return { expired: true, missing: false };
  if (response.status === 404) return { expired: false, missing: true };
  if (!response.ok || !data?.success || !data.notice) {
    throw new Error(`notice detail ${response.status}`);
  }
  if (isStaleNotice(data.notice)) return { expired: true, missing: false };
  return {
    notice: { ...data.notice, state: canonicalState(data.notice.state) },
    expired: false,
    missing: false
  };
}

function formatNoticeDate(value?: string): string {
  if (!value) return 'Check the official notice';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Check the official notice';
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Kolkata'
  }).format(date);
}

function noticeCategory(category: string): string {
  return ({
    job: 'Government job',
    exam: 'Exam',
    admission: 'Admission',
    scholarship: 'Scholarship'
  } as Record<string, string>)[category] || 'Government notice';
}

function noticeCard(notice: any): string {
  const slug = String(notice.slug || '');
  const title = String(notice.title || 'Government notice');
  const description = String(notice.description || '');
  const links = resolveNoticeLinks(notice);
  const label = primaryLabel(links, 'en');
  return `<article class="notice-card">
    <p class="notice-meta">${escapeHtml(noticeCategory(notice.category))} · ${escapeHtml(notice.state || 'India')}</p>
    <h2><a href="/updates/${encodeURIComponent(slug)}">${escapeHtml(title)}</a></h2>
    ${description ? `<p>${escapeHtml(description)}</p>` : ''}
    <p><strong>Last date:</strong> ${escapeHtml(formatNoticeDate(notice.lastDate))}</p>
    <p class="notice-source">Official source: ${escapeHtml(notice.sourceName || 'Government department')}</p>
    <a class="notice-button" href="/updates/${encodeURIComponent(slug)}">View details</a>
    <a class="notice-link" href="${escapeHtml(links.primaryUrl || notice.applyUrl || notice.sourceUrl || '#')}" target="_blank" rel="noopener noreferrer">${escapeHtml(label)} ↗</a>
  </article>`;
}

function updatesIndexBody(data: { notices: any[]; states: string[] }, url: URL): string {
  const state = url.searchParams.get('state') || '';
  const category = url.searchParams.get('category') || '';
  const query = url.searchParams.get('q') || '';
  const stateOptions = data.states.map(value =>
    `<option value="${escapeHtml(value)}"${value === state ? ' selected' : ''}>${escapeHtml(value)}</option>`
  ).join('');
  const cards = data.notices.map(noticeCard).join('');
  const empty = '<p class="empty-state">No current notices match these filters. Official feeds must be configured by the administrator.</p>';
  return `<main class="updates-main">
    <a class="back-link" href="/">← Back to Fillupo</a>
    <header class="updates-hero">
      <p class="kicker">Official-source updates</p>
      <h1>Government jobs, exams, admissions &amp; scholarships</h1>
      <p>Browse active notices imported from configured official feeds. Confirm the full details, eligibility, and dates on the issuing authority's website.</p>
    </header>
    <form class="filters" action="/updates" method="get">
      <label>Category<select name="category">
        <option value="">All categories</option>
        <option value="job"${category === 'job' ? ' selected' : ''}>Government jobs</option>
        <option value="exam"${category === 'exam' ? ' selected' : ''}>Exams</option>
        <option value="admission"${category === 'admission' ? ' selected' : ''}>Admissions</option>
        <option value="scholarship"${category === 'scholarship' ? ' selected' : ''}>Scholarships</option>
      </select></label>
      <label>State<select name="state"><option value="">All India</option>${stateOptions}</select></label>
      <label>Search<input name="q" value="${escapeHtml(query)}" maxlength="80" placeholder="Search notices" /></label>
      <button type="submit">Search updates</button>
    </form>
    <section class="notice-grid" aria-label="Current government notices">${cards || empty}</section>
    <p class="coverage-note">Coverage depends on official feeds configured for each department and state. Fillupo cannot guarantee every notice nationwide.</p>
  </main>`;
}

function noticeDetailBody(notice: any): string {
  const title = String(notice.title || 'Government notice');
  const category = noticeCategory(String(notice.category || ''));
  const links = resolveNoticeLinks(notice);
  const primary = links.primaryUrl || String(notice.applyUrl || notice.sourceUrl || '#');
  const primaryLabelText = primaryLabel(links, 'en');
  const sourceUrl = String(notice.websiteUrl || notice.sourceUrl || '#');
  const syllabus = typeof notice.syllabusUrl === 'string' && notice.syllabusUrl
    ? `<p><a class="notice-button" href="${escapeHtml(notice.syllabusUrl)}" target="_blank" rel="noopener noreferrer">Open official syllabus / guidelines ↗</a></p>`
    : '';
  const applyBtn = links.secondaryApplyUrl
    ? `<p><a class="notice-button" href="${escapeHtml(links.secondaryApplyUrl)}" target="_blank" rel="noopener noreferrer">Official Apply / Login ↗</a></p>`
    : '';
  return `<main class="updates-main detail-main">
    <a class="back-link" href="/updates">← All government updates</a>
    <article class="updates-hero">
      <p class="kicker">${escapeHtml(category)} · ${escapeHtml(notice.state || 'India')}</p>
      <h1>${escapeHtml(title)}</h1>
      ${notice.description ? `<p>${escapeHtml(notice.description)}</p>` : ''}
    </article>
    <section class="notice-detail">
      <h2>Important details</h2>
      <p><strong>Last date:</strong> ${escapeHtml(formatNoticeDate(notice.lastDate))}</p>
      ${!notice.lastDate ? '<p>The feed did not provide a verified deadline. Check the original notice before applying.</p>' : ''}
      <p><strong>Official source:</strong> <a href="${escapeHtml(sourceUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(notice.sourceName || 'Government department')} ↗</a></p>
      <p>The issuing authority's notification is the final source for eligibility, syllabus, deadlines, and corrections.</p>
      <p><a class="notice-button" href="${escapeHtml(primary)}" target="_blank" rel="noopener noreferrer">${escapeHtml(primaryLabelText)} ↗</a></p>
      ${applyBtn}
      ${syllabus}
      ${links.homepageOnly ? '<p><em>Direct PDF/notice link is not available for this update yet. The official website is shown above.</em></p>' : ''}
    </section>
  </main>`;
}

function updatesCss(): string {
  return `<style>
    *{box-sizing:border-box}body{margin:0;background:#050914;color:#e2e8f0;font:15px/1.6 system-ui,-apple-system,sans-serif}
    a{color:#67e8f9;text-decoration:none}a:hover{color:#fff}.updates-main{max-width:1120px;margin:auto;padding:28px 18px 56px}
    .back-link{display:inline-block;margin-bottom:16px;font-size:13px;font-weight:700}.updates-hero{padding:28px;border:1px solid #164e63;border-radius:24px;background:linear-gradient(135deg,#0f2436,#0b1020);margin-bottom:20px}
    .kicker,.notice-meta{margin:0 0 8px;color:#67e8f9;font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:.1em}
    h1{margin:0;font-size:clamp(28px,5vw,44px);line-height:1.15}.updates-hero>p:last-child{max-width:780px;color:#aab8ca}
    .filters{display:grid;grid-template-columns:1fr 1fr 2fr auto;gap:12px;align-items:end;padding:16px;margin-bottom:20px;border:1px solid #263449;border-radius:18px;background:#0b1220}
    .filters label{display:grid;gap:5px;color:#aab8ca;font-size:11px;font-weight:700}.filters select,.filters input{height:42px;width:100%;padding:0 11px;border:1px solid #334155;border-radius:10px;background:#070c17;color:#fff}
    .filters button,.notice-button{display:inline-flex;align-items:center;justify-content:center;min-height:42px;padding:0 15px;border:0;border-radius:10px;background:#0891b2;color:#fff;font-size:12px;font-weight:800}
    .notice-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,290px),1fr));gap:14px}.notice-card,.notice-detail{padding:18px;border:1px solid #243247;border-radius:18px;background:#0b1220}
    .notice-card h2{margin:0 0 8px;font-size:17px;line-height:1.35}.notice-card>p{font-size:13px;color:#cbd5e1}.notice-card .notice-source{font-size:11px;color:#8593a6}
    .notice-link{display:inline-block;margin-left:10px;font-size:12px;font-weight:700}.empty-state,.coverage-note{padding:18px;color:#94a3b8}.coverage-note{text-align:center;font-size:11px}
    .detail-main{max-width:850px}.notice-detail h2{margin-top:0}.notice-detail p{color:#cbd5e1}
    @media(max-width:700px){.filters{grid-template-columns:1fr 1fr}.filters label:nth-child(3){grid-column:1/-1}.filters button{grid-column:1/-1}.updates-hero{padding:21px}}
  </style>`;
}

function noticeHtml(options: {
  title: string;
  description: string;
  canonical: string;
  body: string;
  robots?: string;
  jsonLd: unknown;
}): string {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${escapeHtml(options.title)} | fillupo.in</title>
    <meta name="description" content="${escapeHtml(options.description)}" />
    <meta name="robots" content="${escapeHtml(options.robots || 'index, follow, max-image-preview:large')}" />
    <link rel="canonical" href="${escapeHtml(options.canonical)}" />
    <meta property="og:type" content="website" /><meta property="og:site_name" content="fillupo.in" />
    <meta property="og:title" content="${escapeHtml(options.title)}" /><meta property="og:description" content="${escapeHtml(options.description)}" />
    <meta property="og:url" content="${escapeHtml(options.canonical)}" />
    <script type="application/ld+json">${JSON.stringify(options.jsonLd).replace(/</g, '\\u003c')}</script>
    ${updatesCss()}</head><body>${options.body}<footer class="updates-main"><a href="${SITE_URL}/">Fillupo.in — <span style="display:inline-flex;align-items:center;padding:3px 10px;border-radius:999px;background:#f58220;color:#fff;font-size:10px;font-weight:900;letter-spacing:.04em;text-transform:uppercase">Trusted by India</span></a></footer></body></html>`;
}

function seoHtml(options: {
  lang: 'en' | 'hi';
  title: string;
  description: string;
  enUrl: string;
  hiUrl: string;
  body: string;
  jsonLd: unknown;
}): string {
  const { lang, title, description, enUrl, hiUrl, body, jsonLd } = options;
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${escapeHtml(title)}</title>
<meta name="description" content="${escapeHtml(description)}" />
<meta name="robots" content="index, follow, max-image-preview:large" />
<link rel="canonical" href="${escapeHtml(lang === 'hi' ? hiUrl : enUrl)}" />
<link rel="alternate" hreflang="en-IN" href="${escapeHtml(enUrl)}" />
<link rel="alternate" hreflang="hi-IN" href="${escapeHtml(hiUrl)}" />
<link rel="alternate" hreflang="x-default" href="${escapeHtml(enUrl)}" />
<meta property="og:type" content="website" />
<meta property="og:site_name" content="fillupo.in" />
<meta property="og:title" content="${escapeHtml(title)}" />
<meta property="og:description" content="${escapeHtml(description)}" />
<meta property="og:url" content="${escapeHtml(lang === 'hi' ? hiUrl : enUrl)}" />
<meta name="twitter:card" content="summary" />
<script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, '\\u003c')}</script>
<style>body{font-family:system-ui,sans-serif;max-width:860px;margin:40px auto;padding:0 20px;color:#0f172a;line-height:1.6}a{color:#0d9488}</style>
</head>
<body>
${body}
<p><a href="${SITE_URL}/">→ Apply / Jan Seva services on fillupo.in</a></p>
</body>
</html>`;
}

function indexBody(services: any[], lang: 'en' | 'hi'): string {
  const heading = lang === 'hi' ? 'सभी सरकारी सेवाएँ और फ़ॉर्म' : 'All government services & online forms';
  const items = services.length
    ? `<ul>${services.map(s => `<li><a href="${SITE_URL}/${lang === 'hi' ? 'hi/' : ''}services/${escapeHtml(s.slug)}">${escapeHtml(s.icon || '📝')} ${escapeHtml(s.name)}</a></li>`).join('')}</ul>`
    : `<p>${lang === 'hi' ? 'सेवाएँ लोड हो रही हैं...' : 'Services are loading...'}</p>`;
  return `<h1>${escapeHtml(heading)}</h1><p>${lang === 'hi' ? 'fillupo.in पर विश्वसनीय जन सेवा ऑपरेटरों के साथ ऑनलाइन फ़ॉर्म और सरकारी सेवाएँ।' : 'Apply online for certificates, forms and government services with verified Jan Seva operators on fillupo.in.'}</p>${items}`;
}

function serviceBody(service: any, lang: 'en' | 'hi'): string {
  const reqs = Array.isArray(service.requirements) ? service.requirements : [];
  const fee = service.fees || {};
  const feeText = [
    fee.govt ? `Govt fee ₹${fee.govt}` : '',
    fee.service ? `Service fee ₹${fee.service}` : '',
    fee.total ? `Total ₹${fee.total}` : ''
  ].filter(Boolean).join(' · ');
  return `<h1>${escapeHtml(service.icon || '📝')} ${escapeHtml(service.name)}</h1>
<p>${escapeHtml(service.description || '')}</p>
<h2>${lang === 'hi' ? 'ज़रूरी दस्तावेज़' : 'Required documents'}</h2>
<ul>${reqs.map((r: string) => `<li>${escapeHtml(r)}</li>`).join('') || `<li>—</li>`}</ul>
<p><strong>${lang === 'hi' ? 'शुल्क' : 'Fees'}:</strong> ${escapeHtml(feeText || '—')}</p>
<p><strong>${lang === 'hi' ? 'क्षेत्र' : 'Scope'}:</strong> ${escapeHtml(service.scope || 'online_form')}</p>`;
}

function robots(): Response {
  const body = [
    'User-agent: *',
    'Allow: /',
    'Disallow: /api/',
    'Disallow: /login',
    'Disallow: /order/',
    'Disallow: /admin',
    'Disallow: /dashboard',
    '',
    `Sitemap: ${SITE_URL}/sitemap.xml`,
    ''
  ].join('\n');
  return new Response(body, {
    headers: {
      'content-type': 'text/plain; charset=utf-8',
      'cache-control': `public, max-age=0, s-maxage=${EDGE_TTL_SECONDS}`,
      'x-worker': 'HIT'
    }
  });
}

async function sitemap(): Promise<Response> {
  const [services, notices] = await Promise.all([getServices(), getNotices()]);
  const now = new Date().toISOString();
  const urls = [
    { loc: `${SITE_URL}/`, lastmod: now },
    { loc: `${SITE_URL}/services`, lastmod: now },
    { loc: `${SITE_URL}/hi/services`, lastmod: now },
    ...services.flatMap(s => [
      { loc: `${SITE_URL}/services/${s.slug}`, lastmod: s.updatedAt || now },
      { loc: `${SITE_URL}/hi/services/${s.slug}`, lastmod: s.updatedAt || now }
    ]),
    ...notices.map(notice => ({
      loc: `${SITE_URL}/updates/${encodeURIComponent(notice.slug)}`,
      lastmod: notice.updatedAt || notice.publishedAt || now
    }))
  ];
  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `  <url><loc>${escapeXml(u.loc)}</loc><lastmod>${escapeXml(u.lastmod)}</lastmod><changefreq>weekly</changefreq></url>`).join('\n')}\n</urlset>`;
  return new Response(body, {
    headers: {
      'content-type': 'application/xml; charset=utf-8',
      'cache-control': `public, max-age=0, s-maxage=${SITEMAP_TTL_SECONDS}`,
      'x-worker': 'HIT'
    }
  });
}

export default {
  async fetch(request: Request, _env: unknown, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, '') || '/';
    const isHi = path === '/hi/services' || path.startsWith('/hi/services/');

    if (path === '/robots.txt') return robots();
    if (path === '/sitemap.xml') return await sitemap();

    const updatesIndex = path === '/updates' || path === '/en/updates';
    const updatesDetail = path.match(/^\/(?:en\/)?updates\/([a-z0-9-]+)$/);
    if (updatesIndex || updatesDetail) {
      if (!['GET', 'HEAD'].includes(request.method)) {
        return new Response('Method not allowed', {
          status: 405,
          headers: { allow: 'GET, HEAD', 'x-worker': 'HIT' }
        });
      }

      try {
        if (updatesDetail) {
          const slug = updatesDetail[1];
          const result = await fetchNotice(slug);
          const canonical = `${SITE_URL}/updates/${encodeURIComponent(slug)}`;
          if (result.expired) {
            const body = noticeHtml({
              title: 'This government notice has expired',
              description: 'This notice is no longer available because its application deadline has passed.',
              canonical: `${SITE_URL}/updates`,
              robots: 'noindex, nofollow',
              body: '<main class="updates-main"><section class="updates-hero"><h1>This notice has expired</h1><p>Its application deadline has passed and it is no longer listed as active.</p><a class="notice-button" href="/updates">Browse current updates</a></section></main>',
              jsonLd: { '@context': 'https://schema.org', '@type': 'WebPage', name: 'Expired government notice' }
            });
            return new Response(request.method === 'HEAD' ? null : body, {
              status: 410,
              headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-worker': 'HIT' }
            });
          }
          if (result.missing) {
            const body = noticeHtml({
              title: 'Government notice not found',
              description: 'The requested government notice was not found.',
              canonical: `${SITE_URL}/updates`,
              robots: 'noindex, nofollow',
              body: '<main class="updates-main"><section class="updates-hero"><h1>Notice not found</h1><p>This government notice is unavailable.</p><a class="notice-button" href="/updates">Browse current updates</a></section></main>',
              jsonLd: { '@context': 'https://schema.org', '@type': 'WebPage', name: 'Government notice not found' }
            });
            return new Response(request.method === 'HEAD' ? null : body, {
              status: 404,
              headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-worker': 'HIT' }
            });
          }

          const notice = result.notice;
          const title = `${notice.title} — ${noticeCategory(notice.category)}`;
          const description = notice.description ||
            `${noticeCategory(notice.category)} notice for ${notice.state}. Check the official source for eligibility, application details, and dates.`;
          const body = noticeHtml({
            title,
            description,
            canonical,
            body: noticeDetailBody(notice),
            jsonLd: {
              '@context': 'https://schema.org',
              '@type': 'Article',
              headline: notice.title,
              description,
              datePublished: notice.publishedAt,
              dateModified: notice.updatedAt || notice.publishedAt,
              mainEntityOfPage: canonical,
              author: { '@type': 'Organization', name: notice.sourceName, url: notice.sourceUrl },
              publisher: { '@type': 'Organization', name: 'fillupo.in', url: SITE_URL }
            }
          });
          return new Response(request.method === 'HEAD' ? null : body, {
            status: 200,
            headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-worker': 'HIT' }
          });
        }

        const data = await fetchNoticeList(url);
        const canonical = `${SITE_URL}/updates`;
        const title = 'Latest Government Jobs, Exams, Admissions & Scholarships';
        const description = 'Browse current government job, exam, admission, and scholarship notices from configured official sources.';
        const body = noticeHtml({
          title,
          description,
          canonical,
          body: updatesIndexBody(data, url),
          jsonLd: {
            '@context': 'https://schema.org',
            '@type': 'CollectionPage',
            name: title,
            description,
            url: canonical,
            mainEntity: {
              '@type': 'ItemList',
              itemListElement: data.notices.slice(0, 100).map((notice, index) => ({
                '@type': 'ListItem',
                position: index + 1,
                url: `${SITE_URL}/updates/${encodeURIComponent(String(notice.slug || ''))}`,
                name: notice.title
              }))
            }
          }
        });
        return new Response(request.method === 'HEAD' ? null : body, {
          status: 200,
          headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-worker': 'HIT' }
        });
      } catch (error) {
        console.error('[worker] Government updates page failed:', error);
        return new Response('Government updates are temporarily unavailable.', {
          status: 503,
          headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store', 'retry-after': '60', 'x-worker': 'HIT' }
        });
      }
    }

    const isIndex = path === '/services' || path === '/en/services' || path === '/hi/services';
    const detailMatch = path.match(/^\/(?:en\/|hi\/)?services\/([a-z0-9-]+)$/);
    if (!isIndex && !detailMatch) {
      // Pass everything else through to the app origin, but tag the response so
      // it is always obvious whether the Worker route is actually active.
      const originUrl = new URL(path + url.search, ORIGIN);
      const headers = new Headers(request.headers);
      headers.delete('host');
      const init: RequestInit = { method: request.method, headers, redirect: 'manual' };
      if (!['GET', 'HEAD'].includes(request.method)) init.body = request.body;
      const originResponse = await fetch(originUrl, init);
      const response = new Response(originResponse.body, originResponse);
      response.headers.set('x-worker', 'PASS');
      return response;
    }

    const lang: 'en' | 'hi' = isHi ? 'hi' : 'en';
    const services = await getServices();
    const slug = detailMatch?.[1] || '';
    const service = slug ? services.find(s => String(s.slug).toLowerCase() === slug.toLowerCase()) : undefined;

    if (slug && !service) {
      const body = seoHtml({
        lang,
        title: 'Service not found | fillupo.in',
        description: 'The requested service was not found.',
        enUrl: `${SITE_URL}/services/${slug}`,
        hiUrl: `${SITE_URL}/hi/services/${slug}`,
        body: '<h1>Service not found</h1><p><a href="/services">Browse all services</a></p>',
        jsonLd: { '@context': 'https://schema.org', '@type': 'WebPage', name: 'Service not found' }
      });
      return new Response(body, {
        status: 404,
        headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-worker': 'HIT' }
      });
    }

    const enUrl = service ? `${SITE_URL}/services/${service.slug}` : `${SITE_URL}/services`;
    const hiUrl = service ? `${SITE_URL}/hi/services/${service.slug}` : `${SITE_URL}/hi/services`;
    const title = service
      ? `${service.name} — online form & fees | fillupo.in`
      : (lang === 'hi' ? 'सरकारी सेवाएँ और ऑनलाइन फ़ॉर्म | fillupo.in' : 'Government services & online forms | fillupo.in');
    const description = service
      ? `${service.description || service.name}. Required documents and verified Jan Seva operators on fillupo.in.`
      : 'Find government services, online forms, required documents and verified Jan Seva operators on fillupo.in.';

    const body = seoHtml({
      lang,
      title,
      description,
      enUrl,
      hiUrl,
      body: service ? serviceBody(service, lang) : indexBody(services, lang),
      jsonLd: service
        ? {
            '@context': 'https://schema.org',
            '@type': 'Service',
            name: service.name,
            description: service.description || service.name,
            url: enUrl,
            provider: { '@type': 'Organization', name: 'fillupo.in', url: SITE_URL },
            areaServed: service.states?.length ? service.states : 'India'
          }
        : {
            '@context': 'https://schema.org',
            '@type': 'CollectionPage',
            name: title,
            url: enUrl,
            provider: { '@type': 'Organization', name: 'fillupo.in', url: SITE_URL }
          }
    });

    const response = new Response(request.method === 'HEAD' ? null : body, {
      status: 200,
      headers: {
        'content-type': 'text/html; charset=utf-8',
        'cache-control': `public, max-age=0, s-maxage=${EDGE_TTL_SECONDS}`,
        'x-worker': 'HIT'
      }
    });
    if (request.method === 'GET') ctx.waitUntil(caches.default.put(request, response.clone()));
    return response;
  }
};
