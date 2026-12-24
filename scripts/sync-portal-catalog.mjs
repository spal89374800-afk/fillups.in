/**
 * Refresh the committed jobs/yojana catalog snapshot from the live API.
 *
 * Used by .github/workflows/seo-sync.yml so a push triggers a static rebuild
 * and generate-app-routes.mts can create route shells + sitemap entries for
 * newly synced items automatically. On API failure the existing file is kept.
 */
import fs from 'node:fs';
import path from 'node:path';

const API = process.env.CATALOG_API_URL || 'https://fillups-in-hta5.onrender.com/api/items';
const OUT = path.resolve(process.cwd(), 'backend/jobsPortal/data/synced-catalog.json');
const PAGE_SIZE = 100;
const MAX_PAGES = 20;

async function main() {
  const collected = [];

  for (let page = 0; page < MAX_PAGES; page += 1) {
    const url = new URL(API);
    url.searchParams.set('limit', String(PAGE_SIZE));
    url.searchParams.set('offset', String(page * PAGE_SIZE));
    const res = await fetch(url, {
      headers: { 'user-agent': 'Mozilla/5.0 (compatible; fillupo-seo-sync)' }
    });
    if (!res.ok) throw new Error(`catalog HTTP ${res.status}`);
    const data = await res.json();
    const items = Array.isArray(data?.items) ? data.items : (Array.isArray(data) ? data : null);
    if (!items) throw new Error('catalog response missing items[]');

    for (const item of items) {
      if (item && typeof item === 'object' && item.slug && item.category) collected.push(item);
    }

    if (!data?.hasMore || items.length === 0) break;
  }

  if (collected.length === 0) {
    console.log('[seo-sync] catalog empty — keeping existing snapshot');
    return;
  }

  const seen = new Set();
  const cleaned = collected.filter((item) => {
    const key = `${item.category}:${item.slug}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, `${JSON.stringify(cleaned, null, 2)}\n`, 'utf8');
  console.log(`[seo-sync] wrote ${cleaned.length} catalog items`);
}

main().catch((err) => {
  console.warn('[seo-sync] catalog refresh skipped:', err && err.message ? err.message : err);
});
