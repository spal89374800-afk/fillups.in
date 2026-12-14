/**
 * Notices that must never be published again.
 *
 * Some records imported earlier were based on an old advertisement (for
 * example the 2023-24 NHM Bihar / UP recruitment) but carried freshly invented
 * "2026" dates. Publishing them again would mislead applicants, so every layer
 * that reads the notice feed skips them:
 *
 *  - the live job catalog (frontend/original/utils/liveNotices.ts)
 *  - the home page notice cards (frontend/components/GovernmentNotices.tsx)
 *  - the static /jobs pages and sitemap (scripts/generate-notices.mjs)
 *
 * Add future removals here so a single edit hides a notice everywhere.
 */
export const BLOCKED_NOTICE_IDS = new Set(['up-nhm-cho-2026']);

export const BLOCKED_NOTICE_SLUGS = new Set([
  'up-nhm-samvida-cho-bharti-2026',
  'up-nhm-community-health-officer-cho-samvida-recruitment-2026-5-582-posts-up-nhm-cho-2026',
]);

// Live jobs are stored with a `live-` prefix; cached copies keep that prefix,
// so compare both the raw and the stripped value.
function keysOf(value) {
  const raw = String(value || '').trim();
  if (!raw) return [];
  return raw.startsWith('live-') ? [raw, raw.slice(5)] : [raw];
}

export function isBlockedNotice(notice) {
  if (!notice || typeof notice !== 'object') return false;
  const candidates = [...keysOf(notice.id), ...keysOf(notice.slug)];
  return candidates.some(
    value => BLOCKED_NOTICE_IDS.has(value) || BLOCKED_NOTICE_SLUGS.has(value)
  );
}
