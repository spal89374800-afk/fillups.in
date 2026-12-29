// @ts-nocheck — Cloudflare Workers runtime types are provided by wrangler at deploy time.
// SEO pages are generated at the edge so crawlers always get crawlable HTML on the
// canonical domain, even when the origin app is asleep or not in production mode.
//
// New vacancies/jobs/yojana added to the Render API automatically get a real 200
// page (unique title/meta/canonical/JSON-LD + crawlable HTML) and appear in the live
// sitemap.xml without any rebuild or Cloudflare deployment.

const SITE_URL = 'https://fillupo.in';
const ORIGIN = 'https://fillups-in-hta5.onrender.com';
const CATALOG_TTL_MS = 120_000;
const ITEM_TTL_MS = 60_000;
const PAGE_CACHE_TTL_SECONDS = 120;
const EDGE_TTL_SECONDS = 120;
const SITEMAP_TTL_SECONDS = 120;

const NOT_FOUND_HTML = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>404 Not Found | fillupo.in</title></head>
<body style="font-family:system-ui,sans-serif;background:#07090E;color:#e2e8f0;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;text-align:center">
<div><h1 style="font-size:2rem;margin:0 0 8px">404 — Page Not Found</h1>
<p style="color:#94a3b8;margin:0 0 20px">This page no longer exists or may have been removed.</p>
<a href="/" style="color:#fbbf24;font-weight:700;text-decoration:none">Go to home →</a></div>
</body></html>`;

const TOOL_SLUGS = [
  'image-compress',
  'image-resize',
  'image-crop',
  'background-remover',
  'pdf-compress',
  'pdf-to-image',
  'jpg-to-pdf',
  'merge-pdf',
  'split-pdf'
];

const STATE_SLUGS = [
  'all-india', 'andhra-pradesh', 'arunachal-pradesh', 'assam', 'bihar', 'chhattisgarh',
  'goa', 'gujarat', 'haryana', 'himachal-pradesh', 'jharkhand', 'karnataka', 'kerala',
  'madhya-pradesh', 'maharashtra', 'manipur', 'meghalaya', 'mizoram', 'nagaland', 'odisha',
  'punjab', 'rajasthan', 'sikkim', 'tamil-nadu', 'telangana', 'tripura', 'uttar-pradesh',
  'uttarakhand', 'west-bengal', 'andaman-nicobar', 'chandigarh', 'dnh-dd', 'delhi',
  'jammu-kashmir', 'ladakh', 'lakshadweep', 'puducherry'
];

// Category path in SPA navigation is `/sarkari-yojana` for yojna, else `/${item.category}`.
function canonicalPrefixForCategory(category: string): string {
  if (category === 'yojna') return '/sarkari-yojana';
  return `/${category}`;
}

// Prefixes understood by the jobs portal (both CATEGORIES.path and CATEGORIES.id forms).
const PORTAL_PREFIX_TO_CATEGORY: Record<string, string> = {
  '/sarkari-yojana': 'yojna',
  '/yojna': 'yojna',
  '/samvida-jobs': 'samvida',
  '/samvida': 'samvida',
  '/permanent-jobs': 'permanent',
  '/permanent': 'permanent',
  '/private-jobs': 'private-jobs',
  '/admission': 'admission',
  '/scholarships': 'scholarship',
  '/scholarship': 'scholarship',
  '/admit-card': 'admit-card',
  '/samvida-admit-card': 'samvida-admit-card',
  '/results': 'result',
  '/result': 'result',
  '/answer-keys': 'answer-key',
  '/answer-key': 'answer-key',
  '/syllabus': 'syllabus'
};

const CATEGORY_PAGES: { path: string; title: string; label: string }[] = [
  { path: '/sarkari-yojana', title: 'Sarkari Yojana 2026 — Government Schemes & Welfare Updates | fillupo.in', label: 'Sarkari Yojana' },
  { path: '/samvida-jobs', title: 'Samvida Jobs 2026 — Latest Samvida Vacancy Notifications | fillupo.in', label: 'Samvida Jobs' },
  { path: '/permanent-jobs', title: 'Permanent Government Jobs 2026 — Sarkari Naukri Updates | fillupo.in', label: 'Permanent Jobs' },
  { path: '/private-jobs', title: 'Private Jobs 2026 — Verified Private Sector Openings | fillupo.in', label: 'Private Jobs' },
  { path: '/admission', title: 'Admission 2026 — School, College & Exam Admission Notifications | fillupo.in', label: 'Admission' },
  { path: '/scholarships', title: 'Scholarships 2026 — Government Scholarship & Fellowship Updates | fillupo.in', label: 'Scholarships' },
  { path: '/admit-card', title: 'Admit Card 2026 — Government Exam Hall Tickets & Download Links | fillupo.in', label: 'Admit Card' },
  { path: '/samvida-admit-card', title: 'Samvida Admit Card 2026 — Contract Recruitment Hall Tickets | fillupo.in', label: 'Samvida Admit Card' },
  { path: '/results', title: 'Sarkari Result 2026 — Latest Government Exam Results & Merit Lists | fillupo.in', label: 'Results' },
  { path: '/answer-keys', title: 'Answer Key 2026 — Official Answer Keys & Response Sheets | fillupo.in', label: 'Answer Keys' },
  { path: '/syllabus', title: 'Syllabus 2026 — Government Exam Syllabus & Exam Pattern | fillupo.in', label: 'Syllabus' }
];

const CATEGORY_LABEL: Record<string, string> = {
  yojna: 'Sarkari Yojana',
  samvida: 'Samvida Jobs',
  permanent: 'Permanent Jobs',
  'private-jobs': 'Private Jobs',
  admission: 'Admission',
  scholarship: 'Scholarships',
  'admit-card': 'Admit Card',
  'samvida-admit-card': 'Samvida Admit Card',
  result: 'Sarkari Result',
  'answer-key': 'Answer Key',
  syllabus: 'Syllabus'
};

let servicesCache: { at: number; services: any[] } | null = null;
let catalogCache: { at: number; items: any[] } | null = null;
const itemCache = new Map<string, { at: number; item: any | null }>();
let shellCache: string | null = null;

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

async function fetchJsonWithRetry(url: string, timeoutMs = 15000): Promise<Response | null> {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(url, {
        headers: { 'user-agent': 'Mozilla/5.0 (compatible; fillupo.in SEO worker)' },
        signal: AbortSignal.timeout(timeoutMs)
      });
      if (res.status !== 429 && (res.status < 500 || res.status > 504)) return res;
    } catch {
      // retry below
    }
    await new Promise(resolve => setTimeout(resolve, 1000 * (attempt + 1)));
  }
  return null;
}

async function getServices(): Promise<any[]> {
  const now = Date.now();
  if (servicesCache && now - servicesCache.at < CATALOG_TTL_MS) return servicesCache.services;
  const res = await fetchJsonWithRetry(`${ORIGIN}/api/public/services`);
  if (res && res.ok) {
    try {
      const data = await res.json();
      const services = Array.isArray(data?.services) ? data.services : [];
      servicesCache = { at: now, services };
      return services;
    } catch {
      // fall through to cache
    }
  }
  return servicesCache?.services || [];
}

async function getCatalog(): Promise<any[]> {
  const now = Date.now();
  if (catalogCache && now - catalogCache.at < CATALOG_TTL_MS) return catalogCache.items;

  // Preferred: single lightweight endpoint (minimal fields, tiny JSON payload).
  const lightRes = await fetchJsonWithRetry(`${ORIGIN}/api/items-sitemap-index`, 12000);
  if (lightRes && lightRes.ok) {
    try {
      const data = await lightRes.json();
      const items = Array.isArray(data?.items) ? data.items : [];
      if (items.length > 0) {
        catalogCache = { at: now, items };
        return items;
      }
    } catch {
      // fall through to paginated fallback below
    }
  }

  // Fallback for older backend deploys without the lightweight endpoint.
  const collected: any[] = [];
  const PAGE_SIZE = 100;
  for (let page = 0; page < 20; page++) {
    const res = await fetchJsonWithRetry(`${ORIGIN}/api/items?limit=${PAGE_SIZE}&offset=${page * PAGE_SIZE}`);
    if (!res || !res.ok) {
      return catalogCache?.items || [];
    }
    try {
      const data = await res.json();
      const items = Array.isArray(data?.items) ? data.items : Array.isArray(data) ? data : [];
      for (const item of items) {
        if (item && item.slug && item.category) collected.push(item);
      }
      if (!data?.hasMore || items.length === 0) break;
    } catch {
      break;
    }
  }
  if (collected.length > 0) {
    catalogCache = { at: now, items: collected };
    return collected;
  }
  return catalogCache?.items || [];
}

async function getItemBySlug(slug: string): Promise<{ status: 'found'; item: any } | { status: 'missing' } | { status: 'unknown' }> {
  const now = Date.now();
  const cached = itemCache.get(slug);
  if (cached && now - cached.at < ITEM_TTL_MS) {
    return cached.item ? { status: 'found', item: cached.item } : { status: 'missing' };
  }

  const res = await fetchJsonWithRetry(`${ORIGIN}/api/items/${encodeURIComponent(slug)}`, 18000);
  if (res) {
    if (res.status === 404) {
      if (itemCache.size > 2000) itemCache.clear();
      itemCache.set(slug, { at: now, item: null });
      return { status: 'missing' };
    }
    if (res.ok) {
      try {
        const data = await res.json();
        const item = data?.item || data;
        if (item && item.slug) {
          if (itemCache.size > 2000) itemCache.clear();
          itemCache.set(slug, { at: now, item });
          return { status: 'found', item };
        }
      } catch {
        // treat as unknown below
      }
    }
  }

  // Fallback to cached catalog when Render is slow/cold-starting.
  if (catalogCache) {
    const found = catalogCache.items.find(entry => entry.slug === slug);
    if (found) return { status: 'found', item: found };
  }
  return { status: 'unknown' };
}

async function getAppShell(env: any, url: URL): Promise<string> {
  if (shellCache) return shellCache;
  try {
    const res = await env.ASSETS.fetch(new Request(new URL('/index.html', url.origin), { method: 'GET' }));
    if (res.ok) {
      const html = await res.text();
      if (html.includes('id="root"')) {
        shellCache = html;
        return html;
      }
    }
  } catch {
    // fallback minimal shell below
  }
  return '<!doctype html><html lang="en"><head><meta charset="utf-8"><title>fillupo.in</title></head><body><div id="root"></div></body></html>';
}

function injectMetaIntoShell(
  shell: string,
  opts: {
    title: string;
    description: string;
    canonical: string;
    body: string;
    jsonLd: unknown;
  }
): string {
  const { title, description, canonical, body, jsonLd } = opts;
  let html = shell
    .replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(title)}</title>`)
    .replace(/(<meta\s+name="description"\s+content=")[^"]*(")/i, `$1${escapeHtml(description)}$2`)
    .replace(/(<link\s+rel="canonical"\s+href=")[^"]*(")/i, `$1${escapeHtml(canonical)}$2`)
    .replace(/(<meta\s+property="og:title"\s+content=")[^"]*(")/i, `$1${escapeHtml(title)}$2`)
    .replace(/(<meta\s+property="og:description"\s+content=")[^"]*(")/i, `$1${escapeHtml(description)}$2`)
    .replace(/(<meta\s+property="og:url"\s+content=")[^"]*(")/i, `$1${escapeHtml(canonical)}$2`)
    .replace(/(<meta\s+name="twitter:title"\s+content=")[^"]*(")/i, `$1${escapeHtml(title)}$2`)
    .replace(/(<meta\s+name="twitter:description"\s+content=")[^"]*(")/i, `$1${escapeHtml(description)}$2`)
    .replace(/<link\s+rel="canonical"[^>]*>\s*/gi, '')
    .replace(/<meta\s+name="description"[^>]*>\s*/gi, '');

  html = html
    .replace(/(<meta\s+property="og:site_name"\s+content=")[^"]*(")/i, '$1fillupo$2')
    .replace(
      '</head>',
      () =>
        `<link rel="canonical" href="${escapeHtml(canonical)}" />\n<meta name="description" content="${escapeHtml(description)}" />\n<script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, '\\u003c')}</script>\n</head>`
    );
  html = html.replace(
    /<div id="root">[\s\S]*?<\/div>(?=\s*(?:<script[^>]*>\s*<\/script>\s*)*<\/body>)/,
    () => `<div id="root">${body}</div>`
  );
  return html;
}

function permanentRedirect(location: string): Response {
  return new Response(null, {
    status: 301,
    headers: {
      location,
      'cache-control': 'public, max-age=3600'
    }
  });
}

function itemUrl(item: any): string {
  const prefix = canonicalPrefixForCategory(String(item.category || 'yojna'));
  return `${SITE_URL}${prefix}/${item.slug}/`;
}

function buildDetailBody(item: any): string {
  const title = item.title?.en || item.title || item.slug;
  const org = item.organization?.en || item.organization || '';
  const desc = item.description?.en || item.description || title;
  const facts: string[] = [];
  if (org) facts.push(`Organization: ${org}`);
  if (item.qualification) facts.push(`Qualification: ${item.qualification}`);
  if (item.lastDate) facts.push(`Last date: ${item.lastDate}`);
  if (item.advertisementNo) facts.push(`Advt No: ${item.advertisementNo}`);
  const factsHtml = facts.length
    ? `<ul>${facts.map(f => `<li>${escapeHtml(f)}</li>`).join('')}</ul>`
    : '';
  return `<main style="min-height:100vh;padding:32px 20px;max-width:960px;margin:0 auto;font-family:system-ui,sans-serif;background:#07090E;color:#e2e8f0"><h1>${escapeHtml(title)}</h1><p>${escapeHtml(desc)}</p>${factsHtml}<p><a href="${SITE_URL}/" style="color:#22d3ee">Go to home</a></p></main>`;
}

function buildListBody(heading: string, description: string, items: any[]): string {
  const listItems = items
    .slice(0, 40)
    .map(item => {
      const href = itemUrl(item).replace(SITE_URL, '');
      return `<li><a href="${escapeHtml(href)}">${escapeHtml(item.title?.en || item.title || item.slug)}</a></li>`;
    })
    .join('');
  return `<main style="min-height:100vh;padding:32px 20px;max-width:960px;margin:0 auto;font-family:system-ui,sans-serif;background:#07090E;color:#e2e8f0"><h1>${escapeHtml(heading)}</h1><p>${escapeHtml(description)}</p><ul>${listItems}</ul><p><a href="${SITE_URL}/" style="color:#22d3ee">Go to home</a></p></main>`;
}

function htmlResponse(html: string, status = 200, extraHeaders: Record<string, string> = {}): Response {
  return new Response(html, {
    status,
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': status === 200 ? `public, max-age=${PAGE_CACHE_TTL_SECONDS}` : 'no-store',
      ...extraHeaders
    }
  });
}

async function handlePortalRoute(
  request: Request,
  url: URL,
  cleanPath: string,
  env: any,
  ctx: any
): Promise<Response> {
  // Only GET/HEAD documents reach here. Never intercept asset files.
  if (/\.[a-z0-9]{2,6}$/i.test(cleanPath)) {
    return env.ASSETS.fetch(request);
  }

  // Canonical list-page aliases -> single 301 to the canonical list URL.
  const aliasListTargets: Record<string, string> = {
    '/yojna': '/sarkari-yojana',
    '/samvida': '/samvida-jobs',
    '/permanent': '/permanent-jobs',
    '/scholarship': '/scholarships',
    '/result': '/results',
    '/answer-key': '/answer-keys'
  };
  if (aliasListTargets[cleanPath]) {
    return permanentRedirect(`${SITE_URL}${aliasListTargets[cleanPath]}/`);
  }

  // 1) Detail pages like /permanent/<slug>, /sarkari-yojana/<slug>, /results/<slug>
  const detailMatch = cleanPath.match(/^\/([a-z-]+)\/([a-z0-9-]+)$/);
  if (detailMatch) {
    const prefix = `/${detailMatch[1]}`;
    const slug = detailMatch[2];
    if (slug !== 'state' && Object.prototype.hasOwnProperty.call(PORTAL_PREFIX_TO_CATEGORY, prefix)) {
      // Non-canonical prefix (/results/<slug>, /yojna/<slug>, etc.) or missing
      // trailing slash -> single 301 hop straight to the canonical detail URL.
      const expectedPath = `${canonicalPrefixForCategory(PORTAL_PREFIX_TO_CATEGORY[prefix])}/${slug}/`;
      if (url.pathname !== expectedPath) {
        return permanentRedirect(`${SITE_URL}${expectedPath}`);
      }

      const cache = caches.default;
      const cacheKey = new Request(`${SITE_URL}${expectedPath}`, { method: 'GET' });
      const hit = await cache.match(cacheKey);
      if (hit) return hit;

      const result = await getItemBySlug(slug);
      if (result.status === 'missing') {
        // Not in backend catalog -> real 404 so fake/dead URLs never get indexed.
        return htmlResponse(NOT_FOUND_HTML, 404, { 'x-worker': 'portal-404' });
      }
      if (result.status === 'found') {
        const item = result.item;
        const title = `${item.title?.en || item.title || slug} | fillupo.in`;
        const rawDesc = item.description?.en || item.description || '';
        const description = String(rawDesc).slice(0, 155) ||
          `${item.title?.en || slug} — official notification, eligibility, last date and apply link on fillupo.in.`;
        // Canonical always points to the item's canonical category URL.
        const canonical = itemUrl(item);
        if (canonical !== `${SITE_URL}${expectedPath}`) {
          return permanentRedirect(canonical);
        }
        const jsonLd = {
          '@context': 'https://schema.org',
          '@type': item.category === 'yojna' ? 'Article' : 'WebPage',
          '@id': `${canonical}#webpage`,
          url: canonical,
          name: item.title?.en || title,
          headline: item.title?.en || slug,
          description,
          inLanguage: 'en-IN',
          isPartOf: { '@id': `${SITE_URL}/#website` }
        };
        const shell = await getAppShell(env, url);
        const html = injectMetaIntoShell(shell, {
          title: title.slice(0, 120),
          description,
          canonical,
          body: buildDetailBody(item),
          jsonLd
        });
        const response = htmlResponse(html, 200, { 'x-worker': 'portal-detail' });
        ctx?.waitUntil?.(cache.put(cacheKey, response.clone()));
        return response;
      }

      // API temporarily unreachable (cold start): serve SPA shell so client retry works.
      const shell = await getAppShell(env, url);
      const fallback = injectMetaIntoShell(shell, {
        title: `${slug.replace(/-/g, ' ')} | fillupo.in`,
        description: 'Official notification details, eligibility, dates and apply link on fillupo.in.',
        canonical: `${SITE_URL}${cleanPath}/`,
        body: `<main><h1>${escapeHtml(slug.replace(/-/g, ' '))}</h1><p>Loading details...</p></main>`,
        jsonLd: { '@context': 'https://schema.org', '@type': 'WebPage', url: `${SITE_URL}${cleanPath}/` }
      });
      return htmlResponse(fallback, 200, { 'x-worker': 'portal-fallback' });
    }
  }

  // 2) Known category list pages (e.g. /samvida-jobs, /results) and state pages:
  // render dynamically from live catalog so new vacancies show up immediately.
  const catPage = CATEGORY_PAGES.find(c => c.path === cleanPath);
  const stateMatch = cleanPath.match(/^\/sarkari-yojana\/state\/([a-z0-9-]+)$/);
  if (catPage || stateMatch) {
    if (url.pathname !== `${cleanPath}/`) {
      return permanentRedirect(`${SITE_URL}${cleanPath}/`);
    }
    const cache = caches.default;
    const cacheKey = new Request(`${SITE_URL}${cleanPath}/`, { method: 'GET' });
    const hit = await cache.match(cacheKey);
    if (hit) return hit;

    const catalog = await getCatalog();
    const stateName = stateMatch
      ? stateMatch[1].replace(/-/g, ' ').replace(/\b\w/g, ch => ch.toUpperCase())
      : '';
    const heading = stateMatch ? `Sarkari Yojana — ${stateName}` : `${catPage!.label} — fillupo.in`;
    const description = stateMatch
      ? `Latest Sarkari Yojana and government scheme updates for ${stateName} on fillupo.in.`
      : `Latest verified ${catPage!.label} notifications, dates and official links on fillupo.in.`;
    const canonical = `${SITE_URL}${cleanPath}/`;
    const targetCategory = catPage ? catPathCategory(catPage.path) : null;
    const items = catalog.filter(item => {
      if (stateMatch) return item.stateSlug === stateMatch[1];
      return targetCategory ? item.category === targetCategory : true;
    });

    const canonicalMeta = catPage
      ? CATEGORY_PAGES.find(c => c.path === cleanPath)?.title || heading
      : `${heading} | fillupo.in`;
    const jsonLd = {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      '@id': `${canonical}#webpage`,
      url: canonical,
      name: canonicalMeta,
      description,
      inLanguage: 'en-IN',
      isPartOf: { '@id': `${SITE_URL}/#website` }
    };
    const shell = await getAppShell(env, url);
    const html = injectMetaIntoShell(shell, {
      title: canonicalMeta,
      description,
      canonical,
      body: buildListBody(heading, description, items),
      jsonLd
    });
    const response = htmlResponse(html, 200, { 'x-worker': 'portal-list' });
    ctx?.waitUntil?.(cache.put(cacheKey, response.clone()));
    return response;
  }

  // 3) Any other portal path (e.g. /portal): pass to static assets.
  return env.ASSETS.fetch(request);
}

function catPathCategory(path: string): string | null {
  return PORTAL_PREFIX_TO_CATEGORY[path] || null;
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
    // Never disallow removed /updates or /jobs URLs here: Googlebot must be able
    // to crawl them and receive the real HTTP 404 so it drops them from the index.
    '',
    `Sitemap: ${SITE_URL}/sitemap.xml`,
    ''
  ].join('\n');
  return new Response(body, {
    headers: {
      'content-type': 'text/plain; charset=utf-8',
      'cache-control': `public, max-age=0, s-maxage=${EDGE_TTL_SECONDS}`
    }
  });
}

async function sitemap(): Promise<Response> {
  const [services, catalog] = await Promise.all([getServices(), getCatalog()]);
  const urls = new Map<string, string>();

  const add = (path: string) => {
    const full = path === '/' ? `${SITE_URL}/` : `${SITE_URL}${path.endsWith('/') ? path : `${path}/`}`;
    if (!urls.has(full)) urls.set(full, '');
  };

  add('/');
  add('/services');
  add('/hi/services');
  for (const slug of TOOL_SLUGS) {
    add(`/tools/${slug}`);
    add(`/hi/tools/${slug}`);
  }
  for (const service of services) {
    if (!service?.slug) continue;
    add(`/services/${service.slug}`);
    add(`/hi/services/${service.slug}`);
  }
  for (const page of CATEGORY_PAGES) add(page.path);
  for (const stateSlug of STATE_SLUGS) add(`/sarkari-yojana/state/${stateSlug}`);

  for (const item of catalog) {
    if (!item.slug || !item.category) continue;
    const prefix = canonicalPrefixForCategory(String(item.category));
    urls.set(`${SITE_URL}${prefix}/${item.slug}/`, '');
  }

  const entries = [...urls.keys()].map(loc =>
    `  <url><loc>${escapeXml(loc)}</loc><changefreq>daily</changefreq></url>`
  );
  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries.join('\n')}\n</urlset>\n`;
  return new Response(body, {
    headers: {
      'content-type': 'application/xml; charset=utf-8',
      'cache-control': `public, max-age=${SITEMAP_TTL_SECONDS}`
    }
  });
}

async function proxyToOrigin(request: Request, url: URL): Promise<Response> {
  // Backend API + Socket.IO live on Render; the frontend is served by Cloudflare Assets.
  const originUrl = new URL(url.pathname + url.search, ORIGIN);
  const retryable = request.method === 'GET' || request.method === 'HEAD';
  let originResponse: Response | null = null;

  for (let attempt = 0; attempt < (retryable ? 2 : 1); attempt++) {
    try {
      const headers = new Headers(request.headers);
      headers.delete('host');
      const init: RequestInit = { method: request.method, headers, redirect: 'manual' };
      if (!retryable) init.body = request.body;
      originResponse = await fetch(originUrl, init);
      if (originResponse.status < 500 || originResponse.status > 504) break;
    } catch (error) {
      if (!retryable || attempt === 1) throw error;
    }
    // Render cold start / 502-504: wait briefly and try once more at the edge.
    await new Promise(resolve => setTimeout(resolve, 1200));
  }

  const response = new Response(originResponse!.body, originResponse!);
  response.headers.set('x-worker', 'PASS');
  return response;
}

export default {
  async fetch(request: Request, env: any, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);

    // Consolidate HTTP -> HTTPS and www -> apex in a single permanent hop.
    if (url.hostname === 'www.fillupo.in' || (url.hostname === 'fillupo.in' && url.protocol === 'http:')) {
      url.protocol = 'https:';
      url.hostname = 'fillupo.in';
      url.port = '';
      return permanentRedirect(url.toString());
    }

    const path = url.pathname.replace(/\/+$/, '') || '/';

    if (path === '/robots.txt') return robots();
    if (path === '/sitemap.xml') {
      const cache = caches.default;
      const cacheKey = new Request(`${SITE_URL}/sitemap.xml`, { method: 'GET' });
      const hit = await cache.match(cacheKey);
      if (hit) return hit;
      const res = await sitemap();
      if (res.ok && ctx?.waitUntil) ctx.waitUntil(cache.put(cacheKey, res.clone()));
      return res;
    }

    // Purane embedded jobs/notice SEO URLs hata diye gaye hain — 404, redirect nahi.
    if (/^\/(?:en\/)?(?:updates|jobs)(?:\/|$)/.test(path)) {
      return new Response(NOT_FOUND_HTML, {
        status: 404,
        headers: {
          'content-type': 'text/html; charset=utf-8',
          'cache-control': 'no-store',
          'x-worker': '404'
        }
      });
    }

    if (path === '/api' || path.startsWith('/api/') || path.startsWith('/socket.io/')) {
      return proxyToOrigin(request, url);
    }

    // onnxruntime WASM is 25.6 MiB (over Cloudflare Assets' 25 MiB cap).
    // Serve the exact same file from jsDelivr with CORS enabled.
    if (/^\/assets\/ort-wasm-simd-threaded.*\.wasm$/.test(path)) {
      return Response.redirect(
        'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.0-dev.20260914-8d85527a0/dist/ort-wasm-simd-threaded.asyncify.wasm',
        302
      );
    }

    // Portal routes (detail + category/state pages) handled dynamically from live
    // catalog so newly added vacancies are live within ~1 minute without a redeploy.
    if (request.method === 'GET' || request.method === 'HEAD') {
      const isPortalPath =
        path === '/portal' ||
        Object.prototype.hasOwnProperty.call(PORTAL_PREFIX_TO_CATEGORY, path) ||
        path.startsWith('/sarkari-yojana/') ||
        Object.keys(PORTAL_PREFIX_TO_CATEGORY).some(p => path.startsWith(`${p}/`));

      if (isPortalPath && env?.ASSETS) {
        return handlePortalRoute(request, url, path, env, ctx);
      }
    }

    // Everything else is served by Cloudflare Assets (static files, service/tool
    // SEO pages, SPA shells, 404.html).
    if (env?.ASSETS) {
      return env.ASSETS.fetch(request);
    }
    return proxyToOrigin(request, url);
  }
};
