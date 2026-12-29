// Static-host route shells for the downloaded fillupo.in Sarkari Jobs &
// Yojana portal. Every public URL gets a real index.html with its own unique
// title/description/canonical/JSON-LD plus crawlable catalog content so search
// engines index each page on its own instead of seeing a copy of the homepage.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { INDIA_STATES_AND_UTS } from '../frontend/jobsPortal/src/data/states.ts';

type CatalogItem = {
  category?: string;
  slug?: string;
  stateSlug?: string;
  title?: { en?: string; hi?: string };
  description?: { en?: string; hi?: string };
  organization?: { en?: string; hi?: string };
  lastDate?: string;
  officialUrl?: string;
};

const SITE = 'https://fillupo.in';
const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(scriptDir, '..');
const distDir = path.join(rootDir, 'dist');
const indexHtml = path.join(distDir, 'index.html');

if (!fs.existsSync(indexHtml)) {
  console.error('[app-routes] dist/index.html missing — run vite build first.');
  process.exit(1);
}

const shell = fs.readFileSync(indexHtml, 'utf8');
const routes = new Set<string>([
  '/',
  '/portal',
  '/sarkari-yojana',
  '/samvida-jobs',
  '/permanent-jobs',
  '/private-jobs',
  '/admission',
  '/scholarships',
  '/admit-card',
  '/samvida-admit-card',
  '/results',
  '/answer-keys',
  '/syllabus'
]);

for (const state of INDIA_STATES_AND_UTS) {
  routes.add(`/sarkari-yojana/state/${state.slug}`);
}

const catalogPath = path.join(rootDir, 'backend', 'jobsPortal', 'data', 'synced-catalog.json');
let catalog: CatalogItem[] = [];
if (fs.existsSync(catalogPath)) {
  try {
    catalog = JSON.parse(fs.readFileSync(catalogPath, 'utf8')) as CatalogItem[];
    for (const item of catalog) {
      if (!item.slug || !item.category) continue;
      const prefix = item.category === 'yojna' ? '/sarkari-yojana' : `/${item.category}`;
      // Only canonical detail URLs — never emit /results/<slug> or /answer-keys/<slug>
      // duplicates of /result/<slug> and /answer-key/<slug>.
      routes.add(`${prefix}/${item.slug}`);
    }
  } catch (error) {
    console.warn('[app-routes] could not read jobs catalog:', error);
  }
}

const ROUTE_META: Record<string, { title: string; description: string; h1: string; category?: string }> = {
  '/sarkari-yojana': {
    title: 'Sarkari Yojana 2026 — Government Schemes & Welfare Updates | fillupo.in',
    description: 'Latest central and state government yojana notifications, eligibility, benefits, official portals and application details on fillupo.in.',
    h1: 'Sarkari Yojana — Government Schemes & Welfare Updates',
    category: 'yojna',
  },
  '/samvida-jobs': {
    title: 'Samvida Jobs 2026 — Latest Samvida Vacancy Notifications | fillupo.in',
    description: 'Verified Samvida / contract government job vacancies, qualification, last date and official apply links.',
    h1: 'Samvida Jobs — Latest Vacancy Notifications',
    category: 'samvida',
  },
  '/permanent-jobs': {
    title: 'Permanent Government Jobs 2026 — Sarkari Naukri Updates | fillupo.in',
    description: 'Latest permanent government recruitment notifications, post details, syllabus and official application links.',
    h1: 'Permanent Government Jobs — Sarkari Naukri',
    category: 'permanent',
  },
  '/private-jobs': {
    title: 'Private Jobs 2026 — Verified Private Sector Openings | fillupo.in',
    description: 'Verified private sector job openings, recruitment drives and official application links.',
    h1: 'Private Jobs — Verified Openings',
    category: 'private-jobs',
  },
  '/admission': {
    title: 'Admission 2026 — School, College & Exam Admission Notifications | fillupo.in',
    description: 'Latest government school, college, university and entrance exam admission notifications and last dates.',
    h1: 'Admission Notifications 2026',
    category: 'admission',
  },
  '/scholarships': {
    title: 'Scholarships 2026 — Government Scholarship & Fellowship Updates | fillupo.in',
    description: 'Central and state government scholarship, fellowship and financial assistance schemes with eligibility and deadlines.',
    h1: 'Government Scholarships & Fellowships',
    category: 'scholarship',
  },
  '/admit-card': {
    title: 'Admit Card 2026 — Government Exam Hall Tickets & Download Links | fillupo.in',
    description: 'Latest government exam admit cards, hall ticket release dates and official download links.',
    h1: 'Admit Card — Exam Hall Tickets',
    category: 'admit-card',
  },
  '/samvida-admit-card': {
    title: 'Samvida Admit Card 2026 — Contract Recruitment Hall Tickets | fillupo.in',
    description: 'Samvida and contract recruitment exam admit cards, exam dates and official download links.',
    h1: 'Samvida Admit Card',
    category: 'samvida-admit-card',
  },
  '/results': {
    title: 'Sarkari Result 2026 — Government Exam Results & Merit Lists | fillupo.in',
    description: 'Latest government exam results, merit lists, cut-offs and official result PDF links.',
    h1: 'Sarkari Result — Latest Exam Results',
    category: 'result',
  },
  '/answer-keys': {
    title: 'Answer Key 2026 — Government Exam Answer Keys & Objection Dates | fillupo.in',
    description: 'Official and provisional answer keys for central and state exams, with objection windows and result dates.',
    h1: 'Exam Answer Keys',
    category: 'answer-key',
  },
  '/syllabus': {
    title: 'Syllabus & Exam Pattern 2026 — Government Exam Syllabus | fillupo.in',
    description: 'Latest government exam syllabus, exam pattern, marking scheme and official PDF links.',
    h1: 'Syllabus & Exam Pattern',
    category: 'syllabus',
  }
};

function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function routeSeo(route: string): {
  canonical: string;
  title: string;
  description: string;
  h1: string;
  items: CatalogItem[];
} {
  const clean = route.replace(/^\/+|\/+$/g, '');
  const canonical = route === '/' ? `${SITE}/` : `${SITE}/${clean}/`;

  if (ROUTE_META[route]) {
    const meta = ROUTE_META[route];
    return {
      canonical,
      title: meta.title,
      description: meta.description,
      h1: meta.h1,
      items: meta.category ? catalog.filter(item => item.category === meta.category).slice(0, 25) : []
    };
  }

  const stateMatch = clean.match(/^sarkari-yojana\/state\/([a-z0-9-]+)$/);
  if (stateMatch) {
    const state = INDIA_STATES_AND_UTS.find(entry => entry.slug === stateMatch[1]);
    if (state) {
      const items = catalog.filter(item => item.stateSlug === state.slug).slice(0, 25);
      return {
        canonical,
        title: `${state.name} Sarkari Yojana & Government Schemes 2026 | fillupo.in`,
        description: `${state.name} government schemes, welfare yojana, vacancies and official notifications with eligibility and last dates.`,
        h1: `${state.name} Sarkari Yojana & Government Updates`,
        items
      };
    }
  }

  const slug = clean.split('/').pop() || '';
  const item = catalog.find(entry => entry.slug === slug);
  if (item?.title?.en) {
    const title = `${item.title.en} | fillupo.in`;
    const description = item.description?.en || `${item.title.en} — official notification details, eligibility, last date and apply link on fillupo.in.`;
    return { canonical, title, description, h1: item.title.en, items: [item] };
  }

  return {
    canonical,
    title: 'Sarkari Jobs, Yojana & Government Updates 2026 | fillupo.in',
    description: 'Latest government jobs, yojana, admit cards, results, syllabus and admission notifications on fillupo.in.',
    h1: 'Sarkari Jobs, Yojana & Government Updates',
    items: []
  };
}

function buildRouteHtml(base: string, seo: ReturnType<typeof routeSeo>): string {
  let html = base
    .replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(seo.title)}</title>`)
    .replace(
      /(<meta\s+name="description"\s+content=")[^"]*(")/i,
      `$1${escapeHtml(seo.description)}$2`
    )
    .replace(/(<link\s+rel="canonical"\s+href=")[^"]*(")/i, `$1${escapeHtml(seo.canonical)}$2`)
    .replace(/(<meta\s+property="og:title"\s+content=")[^"]*(")/i, `$1${escapeHtml(seo.title)}$2`)
    .replace(/(<meta\s+property="og:description"\s+content=")[^"]*(")/i, `$1${escapeHtml(seo.description)}$2`)
    .replace(/(<meta\s+property="og:url"\s+content=")[^"]*(")/i, `$1${escapeHtml(seo.canonical)}$2`)
    .replace(/(<meta\s+name="twitter:title"\s+content=")[^"]*(")/i, `$1${escapeHtml(seo.title)}$2`)
    .replace(/(<meta\s+name="twitter:description"\s+content=")[^"]*(")/i, `$1${escapeHtml(seo.description)}$2`);

  const jsonLd = {
    '@type': seo.items.length === 1 ? 'Article' : 'CollectionPage',
    '@id': `${seo.canonical}#webpage`,
    url: seo.canonical,
    name: seo.title,
    description: seo.description,
    inLanguage: 'en-IN',
    isPartOf: { '@id': `${SITE}/#website` },
    ...(seo.items.length > 0
      ? {
          mainEntity: {
            '@type': 'ItemList',
            itemListElement: seo.items.slice(0, 20).map((item, index) => ({
              '@type': 'ListItem',
              position: index + 1,
              name: item.title?.en || item.slug,
              url: `${SITE}${item.category === 'yojna' ? '/sarkari-yojana' : `/${item.category}`}/${item.slug}/`
            }))
          }
        }
      : {})
  };
  html = html.replace(
    /\n(\s*)\]\n\s*\}\n\s*<\/script>/,
    `,\n$1  ${JSON.stringify(jsonLd).replace(/</g, '\\u003c')}\n$1]\n$1}\n    </script>`
  );

  // Crawlable static content in #root; React replaces it on hydration.
  const listItems = seo.items
    .map(item => {
      const href = `${item.category === 'yojna' ? '/sarkari-yojana' : `/${item.category}`}/${item.slug}/`;
      return `<li><a href="${escapeHtml(href)}">${escapeHtml(item.title?.en || item.slug)}</a>${item.organization?.en ? ` — ${escapeHtml(item.organization.en)}` : ''}${item.lastDate ? ` (Last date: ${escapeHtml(item.lastDate)})` : ''}</li>`;
    })
    .join('\n');
  const body = `<main style="min-height:100vh;padding:32px 20px;max-width:960px;margin:0 auto;font-family:system-ui,sans-serif;background:#07090E;color:#e2e8f0"><h1>${escapeHtml(seo.h1)}</h1><p>${escapeHtml(seo.description)}</p><ul>${listItems}</ul><p><a href="${SITE}/" style="color:#22d3ee">Go to home</a></p></main>`;
  html = html.replace(
    /<div id="root">[\s\S]*?<\/div>(?=\s*(?:<script[^>]*>\s*<\/script>\s*)*<\/body>)/,
    () => `<div id="root">${body}</div>`
  );
  return html;
}

let written = 0;
for (const route of routes) {
  const clean = route.replace(/^\/+|\/+$/g, '');
  const dir = clean ? path.join(distDir, ...clean.split('/')) : distDir;
  fs.mkdirSync(dir, { recursive: true });
  const html = route === '/' || route === '/portal' ? shell : buildRouteHtml(shell, routeSeo(route));
  fs.writeFileSync(path.join(dir, 'index.html'), html);
  written += 1;
}

// Real 404 page (not the SPA shell) so removed legacy /updates and /jobs URLs
// never boot the portal even if a static host serves 404.html for them.
fs.writeFileSync(
  path.join(distDir, '404.html'),
  '<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex"><title>404 Not Found | fillupo.in</title></head>' +
  '<body style="font-family:system-ui,sans-serif;background:#07090E;color:#e2e8f0;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;text-align:center">' +
  '<div><h1>404 — Page Not Found</h1><p>This page no longer exists.</p><a href="/" style="color:#fbbf24">Go to home</a></div></body></html>\n'
);

const sitemapPath = path.join(distDir, 'sitemap.xml');
if (fs.existsSync(sitemapPath)) {
  const isLegacySeoPath = (route: string) => /^\/(?:en\/)?(?:updates|jobs)(?:\/|$)/.test(route);
  let sitemap = fs.readFileSync(sitemapPath, 'utf8');
  sitemap = sitemap.replace(
    /\s*<url>\s*<loc>https:\/\/fillupo\.in\/(?:en\/)?(?:updates|jobs)(?:\/[^<]*)?<\/loc>[\s\S]*?<\/url>/g,
    ''
  );
  const additions: string[] = [];
  for (const route of routes) {
    if (route === '/' || route === '/portal' || isLegacySeoPath(route)) continue;
    const cleanRoute = route.replace(/^\/+|\/+$/g, '');
    const loc = `${SITE}/${cleanRoute}/`;
    const altLoc = `${SITE}/${cleanRoute}`;
    if (!sitemap.includes(`<loc>${loc}</loc>`) && !sitemap.includes(`<loc>${altLoc}</loc>`)) {
      additions.push(`  <url><loc>${loc}</loc><changefreq>daily</changefreq><priority>0.8</priority></url>`);
    }
  }
  let finalSitemap = additions.length > 0 && sitemap.includes('</urlset>')
    ? sitemap.replace('</urlset>', `${additions.join('\n')}\n</urlset>`)
    : sitemap;
  // Canonicalize to trailing-slash URLs (matches Cloudflare/static-host 307 behavior).
  finalSitemap = finalSitemap.replace(/<loc>(https:\/\/fillupo\.in(?:\/[a-z0-9][^<]*?)?)<\/loc>/g, (_m, url) => {
    const normalized = url === `${SITE}/` || url.endsWith('/') ? url : `${url}/`;
    return `<loc>${normalized}</loc>`;
  });
  // Deduplicate <url> entries by <loc>.
  const seenLoc = new Set<string>();
  finalSitemap = finalSitemap.replace(/\s*<url>\s*<loc>([^<]+)<\/loc>[\s\S]*?<\/url>/g, (block, loc) => {
    if (seenLoc.has(loc)) return '';
    seenLoc.add(loc);
    return block;
  });
  fs.writeFileSync(sitemapPath, finalSitemap);
}

console.log(`[app-routes] wrote ${written} SEO-optimized static route shells for the fillupo.in jobs portal.`);
