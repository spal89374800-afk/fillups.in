// Static hosts (Render / Cloudflare) serve files directly. The original
// fillupo app uses clean client-side URLs, so each public URL needs a real
// index.html next to it; otherwise a refresh or a shared link returns 404.
//
// This script copies the built dist/index.html into every route the ported app
// understands. It runs after `vite build` and before `frontend/sync-dist.mjs`.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { INITIAL_SAMVIDA_JOBS } from '../frontend/original/data/samvidaJobs.ts';
import { QUALIFICATION_LEVELS, getJobDistricts } from '../frontend/original/utils/jobHelpers.ts';
import { slugifyText } from '../frontend/original/utils/seoManager.ts';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(scriptDir, '..');
const distDir = path.join(rootDir, 'dist');
const indexHtml = path.join(distDir, 'index.html');

if (!fs.existsSync(indexHtml)) {
  console.error('[app-routes] dist/index.html missing — run vite build first.');
  process.exit(1);
}

const routes = new Set<string>([
  '/updates',
  '/samvida-jobs',
  '/permanent-jobs',
  '/admissions',
  '/scholarships',
  '/admit-card',
  '/results-merit',
  '/answer-keys',
  '/syllabus',
  '/portal',
  '/seo-hub',
]);

for (const job of INITIAL_SAMVIDA_JOBS) {
  if (job.slug) routes.add(`/samvida-jobs/${job.slug}`);
  if (job.state) routes.add(`/state/${slugifyText(job.state)}`);
  for (const district of getJobDistricts(job)) {
    routes.add(`/district/${slugifyText(district)}`);
  }
}

for (const qualification of QUALIFICATION_LEVELS) {
  routes.add(`/qualification/${slugifyText(qualification)}`);
}

let written = 0;
for (const route of routes) {
  const clean = route.replace(/^\/+|\/+$/g, '');
  if (!clean) continue;
  const dir = path.join(distDir, ...clean.split('/'));
  fs.mkdirSync(dir, { recursive: true });
  fs.copyFileSync(indexHtml, path.join(dir, 'index.html'));
  written += 1;
}

console.log(`[app-routes] wrote ${written} static route shells for the original app.`);

// Live vacancies arrive from the feed after the build, so their detail URLs
// cannot be pre-generated. A 404 shell lets static hosts boot the app for those
// shared links instead of showing a bare "Not Found" page.
fs.copyFileSync(indexHtml, path.join(distDir, '404.html'));

// Include the new client routes in the deployed sitemap (public sitemap is
// regenerated on every build, so appending here never duplicates entries).
const sitemapPath = path.join(distDir, 'sitemap.xml');
if (fs.existsSync(sitemapPath)) {
  const sitemap = fs.readFileSync(sitemapPath, 'utf8');
  const additions: string[] = [];
  for (const route of routes) {
    const loc = `https://fillupo.in${route}`;
    if (!sitemap.includes(`<loc>${loc}</loc>`) && !sitemap.includes(`<loc>${loc}/</loc>`)) {
      additions.push(`  <url><loc>${loc}</loc><changefreq>daily</changefreq><priority>0.8</priority></url>`);
    }
  }
  if (additions.length > 0 && sitemap.includes('</urlset>')) {
    fs.writeFileSync(sitemapPath, sitemap.replace('</urlset>', `${additions.join('\n')}\n</urlset>`));
    console.log(`[app-routes] added ${additions.length} URLs to sitemap.xml.`);
  }
}
