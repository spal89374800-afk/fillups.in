import fs from 'fs';
import path from 'path';
import { PortalItem } from '../../frontend/jobsPortal/src/types';

const POSTED_LOG_PATH = path.resolve(process.cwd(), 'data', 'telegram-posted.json');
const MAX_POSTED_HISTORY = 1000;
const MAX_POSTS_PER_SYNC = 5;

let postedSlugs: Set<string> | null = null;

function getTelegramConfig(): { token: string; channelId: string; baseUrl: string } | null {
  const token = (process.env.TELEGRAM_BOT_TOKEN || '').trim();
  const channelId = (process.env.TELEGRAM_CHANNEL_ID || '').trim();
  if (!token || !channelId) return null;

  const rawBase = (process.env.APP_URL || '').trim();
  const baseUrl =
    rawBase && rawBase !== 'MY_APP_URL' ? rawBase.replace(/\/$/, '') : 'https://fillupo.in';
  return { token, channelId, baseUrl };
}

function loadPostedSlugs(): Set<string> {
  if (postedSlugs) return postedSlugs;
  try {
    if (fs.existsSync(POSTED_LOG_PATH)) {
      const raw = fs.readFileSync(POSTED_LOG_PATH, 'utf8');
      const arr = JSON.parse(raw);
      if (Array.isArray(arr)) {
        postedSlugs = new Set(arr.filter((s): s is string => typeof s === 'string'));
        return postedSlugs;
      }
    }
  } catch {
    // Start fresh if log is unreadable
  }
  postedSlugs = new Set();
  return postedSlugs;
}

function savePostedSlugs(set: Set<string>): void {
  try {
    const dir = path.dirname(POSTED_LOG_PATH);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    const list = Array.from(set).slice(-MAX_POSTED_HISTORY);
    fs.writeFileSync(POSTED_LOG_PATH, JSON.stringify(list, null, 2), 'utf8');
  } catch {
    // Non-fatal persistence error
  }
}

function escapeHtml(text: string): string {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function formatCategoryBadge(category: PortalItem['category']): string {
  switch (category) {
    case 'yojna':
      return 'Sarkari Yojana';
    case 'samvida':
      return 'Samvida Job';
    case 'permanent':
      return 'Permanent Govt Job';
    case 'private-jobs':
      return 'Verified Private Job';
    case 'admission':
      return 'Admission Alert';
    case 'scholarship':
      return 'Scholarship Alert';
    case 'admit-card':
      return 'Admit Card Out';
    case 'samvida-admit-card':
      return 'Samvida Admit Card';
    case 'result':
      return 'Result Out';
    case 'answer-key':
      return 'Answer Key Out';
    case 'syllabus':
      return 'Syllabus Update';
    default:
      return 'Latest Update';
  }
}

function formatTelegramMessage(item: PortalItem, baseUrl: string): string {
  const prefix = item.category === 'yojna' ? '/sarkari-yojana' : `/${item.category}`;
  const detailUrl = `${baseUrl}${prefix}/${item.slug}`;
  const badge = formatCategoryBadge(item.category);
  const title = escapeHtml(item.title.en);
  const org = escapeHtml(item.organization.en);
  const state = escapeHtml(item.state || 'All India');
  const lastDate =
    item.deadlineType === 'ongoing'
      ? 'Ongoing'
      : item.lastDate
      ? escapeHtml(item.lastDate)
      : 'Check Official Notice';
  const postsLine = item.totalPosts ? `\n<b>Posts:</b> ${escapeHtml(item.totalPosts)}` : '';
  const feeLine = item.fee ? `\n<b>Fee:</b> ${escapeHtml(item.fee)}` : '';

  return [
    `<b>${badge} — Verified Update</b>`,
    ``,
    `<b>${title}</b>`,
    `<b>Organization:</b> ${org}`,
    `<b>State:</b> ${state}${postsLine}${feeLine}`,
    `<b>Last Date:</b> ${lastDate}`,
    ``,
    `<a href="${escapeHtml(detailUrl)}">View Details &amp; Apply on fillupo.in</a>`
  ].join('\n');
}

export function isTelegramAutoPostConfigured(): boolean {
  return getTelegramConfig() !== null;
}

export async function postNewItemsToTelegram(items: PortalItem[]): Promise<{
  attempted: number;
  posted: number;
  skipped: boolean;
}> {
  const cfg = getTelegramConfig();
  if (!cfg || items.length === 0) {
    return { attempted: 0, posted: 0, skipped: true };
  }

  const seen = loadPostedSlugs();
  const candidates = items
    .filter((item) => item.slug && !seen.has(item.slug) && item.lifecycleStatus !== 'closed')
    .slice(0, MAX_POSTS_PER_SYNC);

  if (candidates.length === 0) {
    return { attempted: 0, posted: 0, skipped: false };
  }

  let posted = 0;
  const endpoint = `https://api.telegram.org/bot${cfg.token}/sendMessage`;

  for (const item of candidates) {
    const text = formatTelegramMessage(item, cfg.baseUrl);
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 8000);
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: cfg.channelId,
          text,
          parse_mode: 'HTML',
          disable_web_page_preview: false
        }),
        signal: controller.signal
      });
      clearTimeout(timeout);

      if (res.ok) {
        seen.add(item.slug);
        posted += 1;
      } else {
        console.warn(`[fillupo.in] Telegram post failed (${res.status}) for ${item.slug}`);
      }
    } catch {
      console.warn(`[fillupo.in] Telegram post error for ${item.slug}`);
    }
  }

  if (posted > 0) {
    savePostedSlugs(seen);
  }

  return { attempted: candidates.length, posted, skipped: false };
}
