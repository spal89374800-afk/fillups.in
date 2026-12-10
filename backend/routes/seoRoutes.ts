import { Router } from 'express';
import type { NextFunction, Request, Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import {
  getPublicServiceBySlug,
  getSiteUrl,
  listPublicServices
} from '../services/publicCatalogService.ts';
import {
  renderExpiredGovernmentNoticeHtml,
  renderGovernmentNoticePageHtml,
  renderGovernmentNoticesIndexHtml,
  renderServiceNotFoundHtml,
  renderServicePageHtml,
  renderServicesIndexHtml
} from '../services/seoPageRenderer.ts';
import { getToolReviewSummary } from '../services/toolReviewService.ts';
import {
  getGovernmentNoticeBySlug,
  listGovernmentNotices
} from '../services/governmentNoticeService.ts';
import { isMongoConnected } from '../config/db.ts';

type Lang = 'en' | 'hi';

const TOOL_SLUGS = new Set([
  'image-compress',
  'image-resize',
  'image-crop',
  'background-remover',
  'pdf-compress',
  'pdf-to-image',
  'jpg-to-pdf',
  'merge-pdf',
  'split-pdf'
]);

function escapeXml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function detectLang(requestPath: string): Lang {
  return requestPath.startsWith('/hi/') || requestPath === '/hi' ? 'hi' : 'en';
}

// Real reviews only: never emit fake AggregateRating markup. Injected into
// the generated tool page HTML so crawlers see it without running JavaScript.
function injectToolRatingSchema(
  html: string,
  toolSlug: string,
  summary: { average: number; count: number },
  hi: boolean,
  siteUrl: string
): string {
  if (!summary.count || summary.average <= 0) return html;
  const name = `${toolSlug.split('-').map(part => part.charAt(0).toUpperCase() + part.slice(1)).join(' ')} — fillupo.in`;
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name,
    url: `${siteUrl}${hi ? '/hi' : ''}/tools/${toolSlug}`,
    applicationCategory: 'MultimediaApplication',
    operatingSystem: 'Any',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'INR' },
    aggregateRating: {
      '@type': 'AggregateRating',
      ratingValue: summary.average,
      reviewCount: summary.count,
      bestRating: 5,
      worstRating: 1
    }
  };
  const json = JSON.stringify(schema).replace(/</g, '\\u003c');
  const script = `<script type="application/ld+json">${json}</script>`;
  return html.includes('</head>')
    ? html.replace('</head>', `${script}\n  </head>`)
    : `${html}${script}`;
}

function normalizeSlugParam(value: unknown): string {
  return String(value || '').trim().toLowerCase().replace(/[^a-z0-9-]/g, '');
}

export function createSeoRouter(options: { distPath: string; isProduction: boolean }) {
  const router = Router();
  const siteUrl = getSiteUrl();
  let cachedIndexFile: { path: string; mtimeMs: number; html: string } | null = null;

  const readBaseHtml = (): string | null => {
    const indexFile = path.join(options.distPath, 'index.html');
    try {
      const stat = fs.statSync(indexFile);
      if (cachedIndexFile && cachedIndexFile.path === indexFile && cachedIndexFile.mtimeMs === stat.mtimeMs) {
        return cachedIndexFile.html;
      }
      const html = fs.readFileSync(indexFile, 'utf8');
      cachedIndexFile = { path: indexFile, mtimeMs: stat.mtimeMs, html };
      return html;
    } catch {
      return null;
    }
  };

  router.get('/robots.txt', (_req, res) => {
    res.type('text/plain').send([
      'User-agent: *',
      'Allow: /',
      'Disallow: /api/',
      'Disallow: /login',
      'Disallow: /order/',
      'Disallow: /admin',
      'Disallow: /dashboard',
      '',
      `Sitemap: ${siteUrl}/sitemap.xml`,
      ''
    ].join('\n'));
  });

  router.get('/sitemap.xml', async (_req, res) => {
    const services = listPublicServices();
    const now = new Date().toISOString();
    const staticUrls = [
      `${siteUrl}/`,
      `${siteUrl}/services`,
      `${siteUrl}/hi/services`,
      ...[...TOOL_SLUGS].flatMap(slug => [
        `${siteUrl}/tools/${slug}`,
        `${siteUrl}/hi/tools/${slug}`
      ])
    ];
    const serviceUrls = services.flatMap(service => {
      const lastmod = service.updatedAt || now;
      return [
        `${siteUrl}/services/${service.slug}`,
        `${siteUrl}/hi/services/${service.slug}`
      ].map(url => ({ url, lastmod }));
    });
    let noticeUrls: Array<{ url: string; lastmod: string }> = [];
    if (isMongoConnected()) {
      try {
        const { notices } = await listGovernmentNotices({ limit: 1000 });
        noticeUrls = notices.map(notice => ({
          url: `${siteUrl}/updates/${encodeURIComponent(notice.slug)}`,
          lastmod: notice.updatedAt || notice.publishedAt || now
        }));
      } catch (error) {
        console.error('[SEO] Government notice sitemap lookup failed:', error);
      }
    }
    const urls = [
      ...staticUrls.map(url => ({ url, lastmod: now })),
      ...serviceUrls,
      ...noticeUrls
    ];
    const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(item => `  <url>
    <loc>${escapeXml(item.url)}</loc>
    <lastmod>${escapeXml(item.lastmod)}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>${item.url.endsWith('/services') || item.url.endsWith('/hi/services') ? '0.9' : '0.8'}</priority>
  </url>`).join('\n')}
</urlset>`;
    res.type('application/xml').setHeader('cache-control', 'public, max-age=300, s-maxage=600');
    res.send(body);
  });

  router.get(['/updates', '/en/updates'], async (_req, res, next) => {
    if (!options.isProduction) return next();
    const baseHtml = readBaseHtml();
    if (!baseHtml) return next();
    if (!isMongoConnected()) {
      return res.status(503).type('text').setHeader('cache-control', 'no-store').send('Government updates are temporarily unavailable.');
    }
    try {
      const { notices, states } = await listGovernmentNotices({ limit: 1000 });
      const html = renderGovernmentNoticesIndexHtml(baseHtml, notices, states, siteUrl);
      res.status(200).type('html').setHeader('cache-control', 'public, max-age=60, s-maxage=120');
      res.send(html);
    } catch (error) {
      console.error('[SEO] Government notice index render failed:', error);
      res.status(500).type('text').setHeader('cache-control', 'no-store').send('Could not load government updates.');
    }
  });

  router.get(['/updates/:slug', '/en/updates/:slug'], async (req, res, next) => {
    if (!options.isProduction) return next();
    const baseHtml = readBaseHtml();
    if (!baseHtml) return next();
    if (!isMongoConnected()) {
      return res.status(503).type('text').setHeader('cache-control', 'no-store').send('Government updates are temporarily unavailable.');
    }
    try {
      const slug = normalizeSlugParam(req.params.slug);
      const result = await getGovernmentNoticeBySlug(slug);
      if (result.expired) {
        res.status(410).type('html').setHeader('cache-control', 'no-store');
        return res.send(renderExpiredGovernmentNoticeHtml(baseHtml, siteUrl));
      }
      if (!result.notice) {
        return res.status(404).type('text').setHeader('cache-control', 'no-store')
          .send('Government notice not found.');
      }
      res.status(200).type('html').setHeader('cache-control', 'no-store');
      res.send(renderGovernmentNoticePageHtml(baseHtml, result.notice, siteUrl));
    } catch (error) {
      console.error('[SEO] Government notice detail render failed:', error);
      res.status(500).type('text').setHeader('cache-control', 'no-store').send('Could not load this government notice.');
    }
  });

  // A notice page is deleted from the static output once its deadline passes.
  // Without this route the old URL would fall through to the SPA shell. Serve
  // the same honest "expired" page (with noindex) instead, so old Google and
  // WhatsApp links keep working and never show a bare 404.
  router.get(
    ['/jobs/:category/:state/:slug', '/en/jobs/:category/:state/:slug'],
    async (req, res, next) => {
      if (!options.isProduction) return next();
      const category = normalizeSlugParam(req.params.category);
      const state = normalizeSlugParam(req.params.state);
      const slug = normalizeSlugParam(req.params.slug);
      const staticFile = path.join(options.distPath, 'jobs', category, state, slug, 'index.html');
      if (fs.existsSync(staticFile)) return next();
      if (!isMongoConnected()) return next();
      const baseHtml = readBaseHtml();
      if (!baseHtml) return next();
      try {
        const result = await getGovernmentNoticeBySlug(slug);
        if (!result.expired) return next();
        res.status(410).type('html').setHeader('cache-control', 'no-store');
        return res.send(renderExpiredGovernmentNoticeHtml(baseHtml, siteUrl));
      } catch (error) {
        console.error('[SEO] Expired notice render failed:', error);
        return next();
      }
    }
  );

  const handleHtml = (
    req: Request,
    res: Response,
    next: NextFunction,
    build: (baseHtml: string, lang: Lang) => { status: number; html: string }
  ) => {
    // Local development keeps using Vite's HTML transform + React dev server.
    // Production uses the built index.html and injects SEO tags server-side.
    if (!options.isProduction) return next();
    const baseHtml = readBaseHtml();
    if (!baseHtml) return next();
    const lang = detectLang(req.path);
    const { status, html } = build(baseHtml, lang);
    res.status(status).type('html').setHeader('cache-control', 'public, max-age=120, s-maxage=300');
    res.send(html);
  };

  const serveIndex = (req: Request, res: Response, next: NextFunction) =>
    handleHtml(req, res, next, (baseHtml, lang) => ({
      status: 200,
      html: renderServicesIndexHtml(baseHtml, listPublicServices(), lang, siteUrl)
    }));

  const serveService = (req: Request, res: Response, next: NextFunction) =>
    handleHtml(req, res, next, (baseHtml, lang) => {
      const slug = normalizeSlugParam(req.params.slug);
      const service = getPublicServiceBySlug(slug);
      if (!service) {
        return { status: 404, html: renderServiceNotFoundHtml(baseHtml, lang, siteUrl) };
      }
      return { status: 200, html: renderServicePageHtml(baseHtml, service, lang, siteUrl) };
    });

  router.get(['/services', '/en/services', '/hi/services'], serveIndex);
  router.get(['/services/:slug', '/en/services/:slug', '/hi/services/:slug'], serveService);

  // Dedicated tool pages are generated at build time with unique SEO tags and
  // a crawlable content shell. Serve them for both `/tools/slug` and the
  // trailing-slash form so the canonical URL never redirects.
  router.get(
    ['/tools/:slug', '/en/tools/:slug', '/hi/tools/:slug'],
    async (req, res, next) => {
      const slug = normalizeSlugParam(req.params.slug);
      if (!TOOL_SLUGS.has(slug)) return next();
      const hi = req.path.startsWith('/hi/');
      const file = path.join(
        options.distPath,
        ...(hi ? ['hi'] : []),
        'tools',
        slug,
        'index.html'
      );
      if (!fs.existsSync(file)) return next();
      let html = fs.readFileSync(file, 'utf8');
      try {
        const summary = await getToolReviewSummary(slug);
        html = injectToolRatingSchema(html, slug, summary, hi, siteUrl);
      } catch (error) {
        console.error('[SEO] Tool review schema injection failed:', error);
      }
      res
        .status(200)
        .type('html')
        .setHeader('cache-control', 'public, max-age=120, s-maxage=300');
      res.send(html);
    }
  );

  return router;
}
