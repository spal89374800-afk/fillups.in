import { Router } from 'express';
import rateLimit, { ipKeyGenerator } from 'express-rate-limit';
import { resolveClientIp } from '../middleware/botShieldMiddleware.ts';
import {
  canSubmitReview,
  createToolReview,
  getAllToolReviewSummaries,
  getToolReviewSummary,
  getToolReviews,
  hashReviewIp,
  isToolReviewSlug,
  normalizeReviewComment,
  normalizeReviewName,
  toPublicReview
} from '../services/toolReviewService.ts';
import type { ToolReviewLanguage } from '../services/toolReviewService.ts';

export const toolReviewRouter = Router();

// A review form is free and anonymous, so the rate limit is per IP (hashed in
// storage). 6 submissions per hour is enough for genuine users.
const reviewSubmitLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 6,
  keyGenerator: (req: any) => ipKeyGenerator(resolveClientIp(req)),
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, error: 'Too many review submissions. Please try again later.' }
});

toolReviewRouter.get('/tool-reviews/summaries', async (_req, res) => {
  try {
    const summaries = await getAllToolReviewSummaries();
    res.setHeader('cache-control', 'public, max-age=30, s-maxage=60');
    res.json({ success: true, summaries });
  } catch (error) {
    console.error('[ToolReviews] Summary route failed:', error);
    res.status(500).json({ success: false, error: 'Could not load ratings.' });
  }
});

toolReviewRouter.get('/tool-reviews/:slug', async (req, res) => {
  const slug = String(req.params.slug || '').trim().toLowerCase();
  if (!isToolReviewSlug(slug)) {
    return res.status(404).json({ success: false, error: 'Unknown tool.' });
  }

  try {
    const limit = req.query.limit === undefined ? 6 : Number(req.query.limit);
    const offset = req.query.offset === undefined ? 0 : Number(req.query.offset);
    const data = await getToolReviews(slug, { limit, offset });
    res.setHeader('cache-control', 'public, max-age=30, s-maxage=60');
    res.json({ success: true, ...data });
  } catch (error) {
    console.error('[ToolReviews] List route failed:', error);
    res.status(500).json({ success: false, error: 'Could not load reviews.' });
  }
});

toolReviewRouter.post('/tool-reviews/:slug', reviewSubmitLimiter, async (req, res) => {
  const slug = String(req.params.slug || '').trim().toLowerCase();
  if (!isToolReviewSlug(slug)) {
    return res.status(404).json({ success: false, error: 'Unknown tool.' });
  }

  const body = (req.body && typeof req.body === 'object') ? req.body : {};

  // Honeypot: real users never see or fill this field.
  if (String(body.website || '').trim()) {
    return res.status(400).json({ success: false, error: 'Could not submit this review.' });
  }

  // Soft timing check: a real review takes at least a couple of seconds.
  const startedAt = Number(body.startedAt);
  if (Number.isFinite(startedAt) && startedAt > 0 && Date.now() - startedAt < 2000) {
    return res.status(400).json({ success: false, error: 'Please take a moment before submitting.' });
  }

  const rating = Math.round(Number(body.rating));
  if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
    return res.status(400).json({ success: false, error: 'Please choose a rating from 1 to 5 stars.' });
  }

  const comment = normalizeReviewComment(body.comment);
  if (comment.length < 3) {
    return res.status(400).json({ success: false, error: 'Please write at least 3 characters in your review.' });
  }

  const language: ToolReviewLanguage = String(body.language || '').toLowerCase() === 'hi' ? 'hi' : 'en';
  const ipHash = hashReviewIp(resolveClientIp(req));
  const spam = await canSubmitReview(slug, ipHash);
  if (!spam.ok) {
    return res.status(429).json({ success: false, error: spam.error });
  }

  try {
    const review = await createToolReview({
      toolSlug: slug,
      rating,
      name: normalizeReviewName(body.name),
      comment,
      language,
      ipHash
    });
    const summary = await getToolReviewSummary(slug);
    return res.status(201).json({
      success: true,
      review: toPublicReview(review),
      summary
    });
  } catch (error) {
    console.error('[ToolReviews] Submit route failed:', error);
    return res.status(500).json({ success: false, error: 'Could not save this review. Please try again.' });
  }
});
