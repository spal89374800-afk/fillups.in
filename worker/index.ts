// @ts-nocheck — Cloudflare Workers runtime types are provided by wrangler at deploy time.
// SEO pages are generated at the edge so crawlers always get crawlable HTML on the
// canonical domain, even when the origin app is asleep or not in production mode.

const SITE_URL = 'https://fillupo.in';
const ORIGIN = 'https://fillups-in-hta5.onrender.com';
const CATALOG_TTL_MS = 60_000;
const EDGE_TTL_SECONDS = 300;
const SITEMAP_TTL_SECONDS = 60;
const NOT_FOUND_HTML = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>404 Not Found | fillupo.in</title></head>
<body style="font-family:system-ui,sans-serif;background:#07090E;color:#e2e8f0;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;text-align:center">
<div><h1 style="font-size:2rem;margin:0 0 8px">404 — Page Not Found</h1>
<p style="color:#94a3b8;margin:0 0 20px">This old jobs/updates page no longer exists.</p>
<a href="/" style="color:#fbbf24;font-weight:700;text-decoration:none">Go to home →</a></div>
</body></html>`;

let catalogCache: { at: number; services: any[] } | null = null;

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
  const services = await getServices();
  const now = new Date().toISOString();
  const urls = [
    { loc: `${SITE_URL}/`, lastmod: now },
    { loc: `${SITE_URL}/services`, lastmod: now },
    { loc: `${SITE_URL}/hi/services`, lastmod: now },
    ...services.flatMap(s => [
      { loc: `${SITE_URL}/services/${s.slug}`, lastmod: s.updatedAt || now },
      { loc: `${SITE_URL}/hi/services/${s.slug}`, lastmod: s.updatedAt || now }
    ])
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
  async fetch(request: Request, _env: unknown, _ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, '') || '/';

    if (path === '/robots.txt') return robots();
    if (path === '/sitemap.xml') return await sitemap();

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

    // Everything else is served by Cloudflare Assets (static files, generated
    // SEO shells, and SPA index.html fallback via not_found_handling).
    return proxyToOrigin(request, url);
  }
};
