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
  isReviewSubmissionTooFast,
  isToolReviewSlug,
  normalizeReviewComment,
  normalizeReviewName,
  toPublicReview
} from '../services/toolReviewService.ts';
import type { ToolReviewLanguage } from '../services/toolReviewService.ts';

export const toolReviewRouter = Router();

// A review form is free and anonymous, so the rate limit is per IP (hashed in
// storage). Mobile networks share one public IP between many people, so the
// limit is generous; exact duplicate comments are blocked separately.
const reviewSubmitLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 15,
  keyGenerator: (req: any) => ipKeyGenerator(resolveClientIp(req)),
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, error: 'Too many review submissions. Please try again later.' }
});

toolReviewRouter.get('/tool-reviews/summaries', async (_req, res) => {
  try {
    const summaries = await getAllToolReviewSummaries();
    // A newly submitted review must be visible immediately, so never serve a
    // stale cached copy of the ratings.
    res.setHeader('cache-control', 'no-store');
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
    res.setHeader('cache-control', 'no-store');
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

  // Honeypot: real users never see or fill these fields.
  if (String(body.website || '').trim() || String(body.contactWebsite || '').trim()) {
    return res.status(400).json({ success: false, error: 'Could not submit this review.' });
  }

  // Soft timing check based on elapsed time, not on the device clock. A phone
  // with a wrong clock must never be blocked from submitting a genuine review.
  if (isReviewSubmissionTooFast(body)) {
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
  const spam = await canSubmitReview(slug, ipHash, comment);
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
    // Confirm the review is readable right after saving. This catches a silent
    // persistence failure instead of showing a fake success message.
    const saved = await getToolReviews(slug, { limit: 20, offset: 0 });
    const visible = saved.reviews.some(item => item.id === review.id);
    if (!visible) {
      return res.status(503).json({
        success: false,
        error: 'Review could not be saved right now. Please try again in a moment.'
      });
    }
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
