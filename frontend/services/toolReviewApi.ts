import { fetchWithRetry, parseJsonResponse } from './apiClient';

export type ToolReviewSummary = {
  average: number;
  count: number;
  distribution: Record<'1' | '2' | '3' | '4' | '5', number>;
};

export type ToolReview = {
  id: string;
  name: string;
  rating: number;
  comment: string;
  language: 'en' | 'hi';
  createdAt: string;
};

export type ToolReviewListResponse = {
  success: boolean;
  summary: ToolReviewSummary;
  reviews: ToolReview[];
  total: number;
  hasMore: boolean;
};

export type ToolReviewSummariesResponse = {
  success: boolean;
  summaries: Record<string, ToolReviewSummary>;
};

export async function fetchToolReviewSummaries(): Promise<Record<string, ToolReviewSummary>> {
  const response = await fetchWithRetry('/api/tool-reviews/summaries', { cache: 'no-store' });
  const data = await parseJsonResponse(response) as ToolReviewSummariesResponse & { error?: string };
  if (!response.ok || !data.success || !data.summaries) {
    throw new Error(data.error || 'Could not load ratings.');
  }
  return data.summaries;
}

export async function fetchToolReviews(
  slug: string,
  options: { limit?: number; offset?: number } = {}
): Promise<ToolReviewListResponse> {
  const limit = Math.max(1, Math.min(20, Math.floor(options.limit ?? 6)));
  const offset = Math.max(0, Math.floor(options.offset ?? 0));
  const response = await fetchWithRetry(
    `/api/tool-reviews/${encodeURIComponent(slug)}?limit=${limit}&offset=${offset}`,
    { cache: 'no-store' }
  );
  const data = await parseJsonResponse(response) as ToolReviewListResponse & { error?: string };
  if (!response.ok || !data.success || !data.summary) {
    throw new Error(data.error || 'Could not load reviews.');
  }
  return data;
}

export async function submitToolReview(
  slug: string,
  payload: {
    rating: number;
    name?: string;
    comment: string;
    language: 'en' | 'hi';
    startedAt: number;
    // Client-measured time spent on the form. Unlike a timestamp, this cannot
    // be broken by a phone whose clock is wrong.
    elapsedMs: number;
    website?: string;
    contactWebsite?: string;
  }
): Promise<{ review: ToolReview; summary: ToolReviewSummary }> {
  const response = await fetchWithRetry(`/api/tool-reviews/${encodeURIComponent(slug)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  const data = await parseJsonResponse(response) as {
    success?: boolean;
    error?: string;
    review?: ToolReview;
    summary?: ToolReviewSummary;
  };
  if (!response.ok || !data.success || !data.review || !data.summary) {
    throw new Error(data.error || 'Could not submit this review.');
  }
  return { review: data.review, summary: data.summary };
}
