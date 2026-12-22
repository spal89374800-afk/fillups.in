// Static-host route shells for the downloaded fillupo.in Sarkari Jobs &
// Yojana portal. Every public URL needs a real index.html next to it so a
// refresh or a shared link boots the portal instead of showing a bare 404.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { INDIA_STATES_AND_UTS } from '../frontend/jobsPortal/src/data/states.ts';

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
if (fs.existsSync(catalogPath)) {
  try {
    const catalog = JSON.parse(fs.readFileSync(catalogPath, 'utf8')) as Array<{ category?: string; slug?: string }>;
    for (const item of catalog) {
      if (!item.slug || !item.category) continue;
      const prefix = item.category === 'yojna' ? '/sarkari-yojana' : `/${item.category}`;
      routes.add(`${prefix}/${item.slug}`);
      if (item.category === 'result') routes.add(`/results/${item.slug}`);
      if (item.category === 'answer-key') routes.add(`/answer-keys/${item.slug}`);
    }
  } catch (error) {
    console.warn('[app-routes] could not read jobs catalog:', error);
  }
}

let written = 0;
for (const route of routes) {
  const clean = route.replace(/^\/+|\/+$/g, '');
  const dir = clean ? path.join(distDir, ...clean.split('/')) : distDir;
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), shell);
  written += 1;
}

fs.copyFileSync(indexHtml, path.join(distDir, '404.html'));

const sitemapPath = path.join(distDir, 'sitemap.xml');
if (fs.existsSync(sitemapPath)) {
  const isLegacySeoPath = (route: string) => /^\/(?:en\/)?(?:updates|jobs)(?:\/|$)/.test(route);
  let sitemap = fs.readFileSync(sitemapPath, 'utf8');
  // Drop any legacy /updates or /jobs URLs inherited from an older sitemap.
  sitemap = sitemap.replace(
    /\s*<url>\s*<loc>https:\/\/fillupo\.in\/(?:en\/)?(?:updates|jobs)(?:\/[^<]*)?<\/loc>[\s\S]*?<\/url>/g,
    ''
  );
  const additions: string[] = [];
  for (const route of routes) {
    if (route === '/' || route === '/portal' || isLegacySeoPath(route)) continue;
    const loc = `https://fillupo.in${route}`;
    if (!sitemap.includes(`<loc>${loc}</loc>`) && !sitemap.includes(`<loc>${loc}/</loc>`)) {
      additions.push(`  <url><loc>${loc}</loc><changefreq>daily</changefreq><priority>0.8</priority></url>`);
    }
  }
  const finalSitemap = additions.length > 0 && sitemap.includes('</urlset>')
    ? sitemap.replace('</urlset>', `${additions.join('\n')}\n</urlset>`)
    : sitemap;
  fs.writeFileSync(sitemapPath, finalSitemap);
}

console.log(`[app-routes] wrote ${written} static route shells for the fillupo.in jobs portal.`);
