import assert from 'node:assert/strict';
import test from 'node:test';
import {
  canSubmitReview,
  createToolReview,
  getToolReviews,
  hashReviewIp,
  isReviewSubmissionTooFast,
  normalizeReviewComment,
  normalizeReviewName,
  summarizeReviews
} from '../services/toolReviewService.ts';

test('cleans review text and names', () => {
  assert.equal(
    normalizeReviewComment('<b>Very</b> useful https://spam.example tool'),
    'Very useful tool'
  );
  assert.equal(normalizeReviewName('<script>Ram</script>'), 'Ram');
  assert.equal(normalizeReviewComment('x'.repeat(700)).length, 600);
});

test('hashes the IP instead of storing it', () => {
  const hash = hashReviewIp('203.0.113.9');
  assert.equal(hash.length, 32);
  assert.equal(hash, hashReviewIp('203.0.113.9'));
  assert.notEqual(hash, hashReviewIp('203.0.113.10'));
  assert.equal(hash.includes('203.0.113.9'), false);
});

test('timing check works with elapsed time and tolerates a wrong phone clock', () => {
  const now = Date.now();
  assert.equal(isReviewSubmissionTooFast({ elapsedMs: 500 }, now), true);
  assert.equal(isReviewSubmissionTooFast({ elapsedMs: 5000 }, now), false);
  // Phone clock is 5 minutes ahead: startedAt is in the future.
  assert.equal(isReviewSubmissionTooFast({ startedAt: now + 5 * 60 * 1000 }, now), false);
  // Phone clock is behind by an hour: old startedAt must not block the review.
  assert.equal(isReviewSubmissionTooFast({ startedAt: now - 60 * 60 * 1000 }, now), false);
  // A genuinely instant submission is still caught.
  assert.equal(isReviewSubmissionTooFast({ startedAt: now - 500 }, now), true);
});

test('summarizes ratings', () => {
  const summary = summarizeReviews([
    { id: 'a', toolSlug: 'image-compress', rating: 5, name: '', comment: '', language: 'en', status: 'visible', ipHash: '', createdAt: new Date().toISOString() },
    { id: 'b', toolSlug: 'image-compress', rating: 3, name: '', comment: '', language: 'en', status: 'visible', ipHash: '', createdAt: new Date().toISOString() }
  ]);
  assert.equal(summary.count, 2);
  assert.equal(summary.average, 4);
  assert.equal(summary.distribution['5'], 1);
  assert.equal(summary.distribution['3'], 1);
});

test('saves a review once and only blocks an exact duplicate', async () => {
  const ipHash = 'test-ip-unique-review';
  const comment = 'Bahut accha tool hai, mobile par fast chala.';

  const first = await canSubmitReview('image-compress', ipHash, comment);
  assert.equal(first.ok, true);

  const saved = await createToolReview({
    toolSlug: 'image-compress',
    rating: 5,
    name: 'Tester',
    comment,
    language: 'hi',
    ipHash
  });
  assert.equal(saved.comment, comment);

  const listed = await getToolReviews('image-compress', { limit: 20, offset: 0 });
  assert.equal(listed.reviews.some(review => review.id === saved.id), true);
  assert.equal(listed.summary.count >= 1, true);

  const duplicate = await canSubmitReview('image-compress', ipHash, comment);
  assert.equal(duplicate.ok, false);

  const different = await canSubmitReview('image-compress', ipHash, 'Dusra review text');
  assert.equal(different.ok, true);
});
