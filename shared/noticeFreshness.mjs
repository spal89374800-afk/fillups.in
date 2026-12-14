/**
 * Freshness rules for government notices.
 *
 * A notice is treated as old (and is hidden from listings, sitemaps and the
 * static /jobs pages) when any of these is true:
 *
 *  - its last date has already passed;
 *  - it was published more than 18 months ago and has no deadline at all
 *    (old walk-in advisories and result PDFs);
 *  - it is a job notice whose title carries a year two or more years older
 *    than the current year and has no deadline (old advertisements that were
 *    re-published by the source feed).
 *
 * Recent results/admit cards published this year keep their pages even if the
 * exam year in the title is older, because they are updates, not new vacancies.
 */
export const MAX_NOTICE_AGE_MONTHS = 18;

function parseDate(value) {
  if (!value) return null;
  const time = Date.parse(String(value));
  return Number.isNaN(time) ? null : time;
}

function titleYears(value) {
  const years = [];
  const pattern = /\b(20\d{2})\b/g;
  let match;
  while ((match = pattern.exec(String(value || '')))) years.push(Number(match[1]));
  return years;
}

export function noticeRemovalReason(notice, now = Date.now()) {
  if (!notice || typeof notice !== 'object') return '';

  const lastDate = parseDate(notice.lastDate);
  if (lastDate !== null && lastDate < now) return 'expired';
  if (lastDate !== null) return '';

  const published = parseDate(notice.publishedAt);
  if (published !== null) {
    const cutoff = new Date(now);
    cutoff.setMonth(cutoff.getMonth() - MAX_NOTICE_AGE_MONTHS);
    if (published < cutoff.getTime()) return 'stale';
  }

  if (String(notice.category || '') === 'job') {
    const currentYear = new Date(now).getFullYear();
    const years = titleYears(notice.title);
    if (years.length && Math.min(...years) <= currentYear - 2) return 'old-advertisement';
  }

  return '';
}

export function isStaleNotice(notice, now = Date.now()) {
  return Boolean(noticeRemovalReason(notice, now));
}
