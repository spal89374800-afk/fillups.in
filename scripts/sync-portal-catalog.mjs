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

  // Compare without volatile per-request verification timestamps. If nothing real
  // changed, leave the file untouched so CI does not commit and force a Render
  // backend restart every 30 minutes (which wiped in-memory sync state).
  const stripVolatile = (items) =>
    items.map((item) => {
      if (!item || typeof item !== 'object') return item;
      const clone = { ...item };
      if (clone.verification && typeof clone.verification === 'object') {
        const v = { ...clone.verification };
        delete v.verifiedAt;
        clone.verification = v;
      }
      return clone;
    });

  const existingRaw = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : '';
  if (existingRaw.trim()) {
    try {
      const existing = JSON.parse(existingRaw);
      if (
        Array.isArray(existing) &&
        JSON.stringify(stripVolatile(existing)) === JSON.stringify(stripVolatile(cleaned))
      ) {
        console.log(`[seo-sync] catalog unchanged (${cleaned.length} items) — skipping write to avoid restart loop`);
        return;
      }
    } catch {
      // fall through to overwrite malformed snapshot
    }
  }

  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, `${JSON.stringify(cleaned, null, 2)}\n`, 'utf8');
  console.log(`[seo-sync] wrote ${cleaned.length} changed catalog items`);
}

main().catch((err) => {
  console.warn('[seo-sync] catalog refresh skipped:', err && err.message ? err.message : err);
});
