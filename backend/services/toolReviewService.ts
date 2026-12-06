import { createHash, randomUUID } from 'node:crypto';
import { ToolReviewModel } from '../models/index.ts';
import { isMongoConnected, onMongoReady } from '../config/db.ts';

// The 9 public tool slugs. Reviews are shared between the English and Hindi
// URLs because they point at the same tool.
export const TOOL_REVIEW_SLUGS = [
  'image-compress',
  'image-resize',
  'image-crop',
  'background-remover',
  'pdf-compress',
  'pdf-to-image',
  'jpg-to-pdf',
  'merge-pdf',
  'split-pdf'
] as const;

export type ToolReviewSlug = typeof TOOL_REVIEW_SLUGS[number];
export type ToolReviewLanguage = 'en' | 'hi';

export type ToolReviewRecord = {
  id: string;
  toolSlug: string;
  rating: number;
  name: string;
  comment: string;
  language: ToolReviewLanguage;
  status: 'visible' | 'hidden';
  ipHash: string;
  createdAt: string;
};

export type ToolReviewDistribution = Record<'1' | '2' | '3' | '4' | '5', number>;

export type ToolReviewSummary = {
  average: number;
  count: number;
  distribution: ToolReviewDistribution;
};

export type PublicToolReview = {
  id: string;
  name: string;
  rating: number;
  comment: string;
  language: ToolReviewLanguage;
  createdAt: string;
};

const SUMMARY_TTL_MS = 30_000;
const MAX_MEMORY_REVIEWS = 1000;
const MAX_PENDING_WRITES = 1000;
// Shared mobile networks (CGNAT) can put many genuine users behind one IP, so
// the cap is generous. Exact duplicate comments are still blocked separately.
const HOURLY_REVIEW_LIMIT = 15;

// In-memory mirror so reviews still work while MongoDB is connecting (Render
// cold start). Pending writes are flushed as soon as Mongo becomes ready.
const memoryReviews: ToolReviewRecord[] = [];
const pendingWrites: ToolReviewRecord[] = [];
const summaryCache = new Map<string, { data: ToolReviewSummary; expiresAt: number }>();

onMongoReady(() => {
  void flushPendingWrites();
});

function trimMemoryStore() {
  if (memoryReviews.length > MAX_MEMORY_REVIEWS) {
    memoryReviews.splice(0, memoryReviews.length - MAX_MEMORY_REVIEWS);
  }
}

async function flushPendingWrites() {
  if (!isMongoConnected() || pendingWrites.length === 0) return;
  const queued = pendingWrites.splice(0, pendingWrites.length);
  for (const review of queued) {
    try {
      await (ToolReviewModel as any).updateOne(
        { id: review.id },
        { $set: review },
        { upsert: true }
      );
    } catch (error) {
      console.error('[ToolReviews] Could not flush a queued review:', error);
      if (pendingWrites.length < MAX_PENDING_WRITES) pendingWrites.push(review);
    }
  }
  invalidateSummaryCache();
}

export function invalidateSummaryCache() {
  summaryCache.clear();
}

export function isToolReviewSlug(value: unknown): value is ToolReviewSlug {
  return TOOL_REVIEW_SLUGS.includes(String(value || '').toLowerCase() as ToolReviewSlug);
}

/** Strip markup and links, keep the human text, and cap the length. */
export function normalizeReviewComment(value: unknown): string {
  return String(value ?? '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/https?:\/\/\S+|www\.\S+/gi, ' ')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 600);
}

export function normalizeReviewName(value: unknown): string {
  return String(value ?? '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 40);
}

/** Only a salted hash of the IP is stored — never the raw address. */
export function hashReviewIp(ip: string): string {
  const salt = process.env.TOOL_REVIEW_IP_SALT || 'fillupo-tool-reviews';
  return createHash('sha256').update(`${salt}:${ip}`).digest('hex').slice(0, 32);
}

/**
 * Soft anti-bot timing check. Uses the client-reported duration when present.
 * A raw `startedAt` timestamp must never block a user whose phone clock is
 * wrong; only a small positive elapsed time (submission was instant) counts.
 */
export function isReviewSubmissionTooFast(
  body: { elapsedMs?: unknown; startedAt?: unknown },
  now = Date.now()
): boolean {
  const hasElapsed = body.elapsedMs !== undefined && body.elapsedMs !== null && body.elapsedMs !== '';
  const elapsed = Number(body.elapsedMs);
  if (hasElapsed && Number.isFinite(elapsed)) {
    return elapsed >= 0 && elapsed < 1500;
  }
  const startedAt = Number(body.startedAt);
  if (!Number.isFinite(startedAt) || startedAt <= 0) return false;
  const diff = now - startedAt;
  return diff >= 0 && diff < 1500;
}

function cleanReviewDoc(doc: any): ToolReviewRecord | null {
  if (!doc || typeof doc !== 'object') return null;
  const id = String(doc.id || '').trim();
  if (!id) return null;
  const rawDate = doc.createdAt instanceof Date ? doc.createdAt : new Date(doc.createdAt || Date.now());
  return {
    id,
    toolSlug: String(doc.toolSlug || ''),
    rating: Math.max(1, Math.min(5, Math.round(Number(doc.rating) || 1))),
    name: String(doc.name || ''),
    comment: String(doc.comment || ''),
    language: doc.language === 'hi' ? 'hi' : 'en',
    status: doc.status === 'hidden' ? 'hidden' : 'visible',
    ipHash: String(doc.ipHash || ''),
    createdAt: (Number.isNaN(rawDate.getTime()) ? new Date() : rawDate).toISOString()
  };
}

async function loadVisibleReviews(toolSlug: string): Promise<ToolReviewRecord[]> {
  const fromMemory = memoryReviews.filter(
    review => review.toolSlug === toolSlug && review.status === 'visible'
  );

  let fromDatabase: ToolReviewRecord[] = [];
  if (isMongoConnected()) {
    try {
      const docs = await (ToolReviewModel as any)
        .find({ toolSlug, status: 'visible' })
        .sort({ createdAt: -1 })
        .lean()
        .exec();
      fromDatabase = (Array.isArray(docs) ? docs : [])
        .map(cleanReviewDoc)
        .filter((review: ToolReviewRecord | null): review is ToolReviewRecord => Boolean(review));
    } catch (error) {
      console.error('[ToolReviews] Could not read reviews from MongoDB:', error);
    }
  }

  // Memory wins for the same id so a just-submitted review appears immediately
  // even if its Mongo write is still queued.
  const merged = new Map<string, ToolReviewRecord>();
  fromDatabase.forEach(review => merged.set(review.id, review));
  fromMemory.forEach(review => merged.set(review.id, review));
  return [...merged.values()].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export function summarizeReviews(reviews: ToolReviewRecord[]): ToolReviewSummary {
  const distribution: ToolReviewDistribution = { '1': 0, '2': 0, '3': 0, '4': 0, '5': 0 };
  let total = 0;
  for (const review of reviews) {
    const star = Math.max(1, Math.min(5, Math.round(review.rating))) as 1 | 2 | 3 | 4 | 5;
    distribution[String(star) as '1' | '2' | '3' | '4' | '5'] += 1;
    total += star;
  }
  const count = reviews.length;
  return {
    average: count ? Math.round((total / count) * 10) / 10 : 0,
    count,
    distribution
  };
}

export async function getToolReviewSummary(toolSlug: string): Promise<ToolReviewSummary> {
  const cached = summaryCache.get(toolSlug);
  if (cached && cached.expiresAt > Date.now()) return cached.data;
  const reviews = await loadVisibleReviews(toolSlug);
  const summary = summarizeReviews(reviews);
  summaryCache.set(toolSlug, { data: summary, expiresAt: Date.now() + SUMMARY_TTL_MS });
  return summary;
}

export async function getAllToolReviewSummaries(): Promise<Record<string, ToolReviewSummary>> {
  const all: ToolReviewRecord[] = [];
  if (isMongoConnected()) {
    try {
      const docs = await (ToolReviewModel as any)
        .find({ status: 'visible' })
        .select({ id: 1, toolSlug: 1, rating: 1, status: 1, createdAt: 1 })
        .lean()
        .exec();
      (Array.isArray(docs) ? docs : []).forEach((doc: any) => {
        const review = cleanReviewDoc(doc);
        if (review) all.push(review);
      });
    } catch (error) {
      console.error('[ToolReviews] Could not read summaries from MongoDB:', error);
    }
  }

  const merged = new Map<string, ToolReviewRecord>();
  all.forEach(review => merged.set(review.id, review));
  memoryReviews
    .filter(review => review.status === 'visible')
    .forEach(review => merged.set(review.id, review));

  const result: Record<string, ToolReviewSummary> = {};
  for (const slug of TOOL_REVIEW_SLUGS) {
    result[slug] = summarizeReviews(
      [...merged.values()].filter(review => review.toolSlug === slug)
    );
  }
  return result;
}

export async function getToolReviews(
  toolSlug: string,
  options: { limit?: number; offset?: number } = {}
) {
  const reviews = await loadVisibleReviews(toolSlug);
  const summary = summarizeReviews(reviews);
  const limit = Number.isFinite(options.limit) ? Math.max(0, Math.min(20, Math.floor(options.limit as number))) : 6;
  const offset = Number.isFinite(options.offset) ? Math.max(0, Math.floor(options.offset as number)) : 0;
  const page = reviews.slice(offset, offset + limit).map(review => ({
    id: review.id,
    name: review.name,
    rating: review.rating,
    comment: review.comment,
    language: review.language,
    createdAt: review.createdAt
  })) as PublicToolReview[];
  return {
    summary,
    reviews: page,
    total: reviews.length,
    hasMore: offset + page.length < reviews.length
  };
}

export async function canSubmitReview(
  toolSlug: string,
  ipHash: string,
  comment = ''
): Promise<{ ok: boolean; error?: string }> {
  const now = Date.now();
  const dayAgo = new Date(now - 24 * 60 * 60 * 1000);
  const hourAgo = new Date(now - 60 * 60 * 1000);
  const cleanComment = normalizeReviewComment(comment);

  if (isMongoConnected()) {
    try {
      // Only an exact duplicate (same tool, same IP, same text) is blocked.
      // Different people on a shared mobile network must still be able to
      // review the same tool.
      const duplicateFilter: Record<string, unknown> = {
        toolSlug,
        ipHash,
        createdAt: { $gte: dayAgo }
      };
      if (cleanComment) duplicateFilter.comment = cleanComment;
      const duplicate = await (ToolReviewModel as any)
        .findOne(duplicateFilter)
        .select({ id: 1 })
        .lean()
        .exec();
      if (duplicate) {
        return {
          ok: false,
          error: 'This review was already submitted today. You can write a different review.'
        };
      }
      const hourlyCount = await (ToolReviewModel as any)
        .countDocuments({ ipHash, createdAt: { $gte: hourAgo } });
      if (Number(hourlyCount) >= HOURLY_REVIEW_LIMIT) {
        return { ok: false, error: 'Too many reviews from this connection. Please try again later.' };
      }
      return { ok: true };
    } catch (error) {
      console.error('[ToolReviews] Spam check failed, allowing submission:', error);
      return { ok: true };
    }
  }

  const duplicate = memoryReviews.find(
    review =>
      review.toolSlug === toolSlug &&
      review.ipHash === ipHash &&
      (!cleanComment || review.comment === cleanComment) &&
      new Date(review.createdAt).getTime() >= dayAgo.getTime()
  );
  if (duplicate) {
    return {
      ok: false,
      error: 'This review was already submitted today. You can write a different review.'
    };
  }
  const hourlyCount = memoryReviews.filter(
    review => review.ipHash === ipHash && new Date(review.createdAt).getTime() >= hourAgo.getTime()
  ).length;
  if (hourlyCount >= HOURLY_REVIEW_LIMIT) {
    return { ok: false, error: 'Too many reviews from this connection. Please try again later.' };
  }
  return { ok: true };
}

export async function createToolReview(input: {
  toolSlug: ToolReviewSlug;
  rating: number;
  name?: unknown;
  comment: unknown;
  language: ToolReviewLanguage;
  ipHash: string;
}): Promise<ToolReviewRecord> {
  const review: ToolReviewRecord = {
    id: `rev_${Date.now()}_${randomUUID().slice(0, 8)}`,
    toolSlug: input.toolSlug,
    rating: Math.max(1, Math.min(5, Math.round(input.rating))),
    name: normalizeReviewName(input.name),
    comment: normalizeReviewComment(input.comment),
    language: input.language === 'hi' ? 'hi' : 'en',
    status: 'visible',
    ipHash: input.ipHash,
    createdAt: new Date().toISOString()
  };

  memoryReviews.push(review);
  trimMemoryStore();

  if (isMongoConnected()) {
    try {
      await (ToolReviewModel as any).updateOne(
        { id: review.id },
        { $set: review },
        { upsert: true }
      );
    } catch (error) {
      console.error('[ToolReviews] Mongo write failed, queued for retry:', error);
      if (pendingWrites.length < MAX_PENDING_WRITES) pendingWrites.push(review);
    }
  } else if (pendingWrites.length < MAX_PENDING_WRITES) {
    pendingWrites.push(review);
  }

  invalidateSummaryCache();
  return review;
}

export function toPublicReview(review: ToolReviewRecord): PublicToolReview {
  return {
    id: review.id,
    name: review.name,
    rating: review.rating,
    comment: review.comment,
    language: review.language,
    createdAt: review.createdAt
  };
}
