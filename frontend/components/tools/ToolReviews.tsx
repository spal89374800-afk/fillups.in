import { useEffect, useMemo, useState } from 'react';
import { ChevronDown, Loader2, Star } from 'lucide-react';
import type { Language, ToolId } from './shared/types';
import {
  fetchToolReviews,
  submitToolReview,
  type ToolReview,
  type ToolReviewSummary
} from '../../services/toolReviewApi';
import { ErrorNote, Field, INPUT_CLASS, Panel, PRIMARY_BUTTON, SECONDARY_BUTTON, SuccessNote } from './shared/ToolUi';

type Props = {
  slug: ToolId;
  language: Language;
  onSummary?: (summary: ToolReviewSummary | null) => void;
};

const EMPTY_SUMMARY: ToolReviewSummary = {
  average: 0,
  count: 0,
  distribution: { '1': 0, '2': 0, '3': 0, '4': 0, '5': 0 }
};

const PAGE_SIZE = 6;

function formatReviewDate(iso: string, language: Language) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString(language === 'HI' ? 'hi-IN' : 'en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });
}

function Stars({ value, size = 'sm' }: { value: number; size?: 'sm' | 'lg' }) {
  const cls = size === 'lg' ? 'h-5 w-5' : 'h-3.5 w-3.5';
  return (
    <span className="inline-flex items-center gap-0.5" aria-hidden="true">
      {[1, 2, 3, 4, 5].map(star => {
        const filled = value >= star - 0.25;
        return (
          <Star
            key={star}
            className={`${cls} ${filled ? 'fill-amber-400 text-amber-400' : 'fill-transparent text-slate-600'}`}
          />
        );
      })}
    </span>
  );
}

function StarsInput({
  value,
  onChange,
  language
}: {
  value: number;
  onChange: (next: number) => void;
  language: Language;
}) {
  const tr = (en: string, hi: string) => (language === 'HI' ? hi : en);
  return (
    <div className="flex flex-wrap items-center gap-1.5" role="radiogroup" aria-label={tr('Rating', 'रेटिंग')}>
      {[1, 2, 3, 4, 5].map(star => {
        const active = star <= value;
        return (
          <button
            key={star}
            type="button"
            role="radio"
            aria-checked={active && star === value}
            onClick={() => onChange(star)}
            className={`inline-flex h-10 w-10 items-center justify-center rounded-xl border transition ${
              active
                ? 'border-amber-400/40 bg-amber-400/10 text-amber-300'
                : 'border-slate-700 bg-slate-950 text-slate-500 hover:border-slate-600 hover:text-amber-300'
            }`}
          >
            <Star className={`h-5 w-5 ${active ? 'fill-amber-400 text-amber-400' : ''}`} />
            <span className="sr-only">{star} {tr('stars', 'स्टार')}</span>
          </button>
        );
      })}
      <span className="ml-1 text-[11px] font-bold text-slate-400">
        {value > 0 ? `${value}/5` : tr('Select stars', 'स्टार चुनें')}
      </span>
    </div>
  );
}

export default function ToolReviews({ slug, language, onSummary }: Props) {
  const tr = (en: string, hi: string) => (language === 'HI' ? hi : en);
  const [summary, setSummary] = useState<ToolReviewSummary>(EMPTY_SUMMARY);
  const [reviews, setReviews] = useState<ToolReview[]>([]);
  const [total, setTotal] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [rating, setRating] = useState(5);
  const [name, setName] = useState('');
  const [comment, setComment] = useState('');
  const [website, setWebsite] = useState('');
  const [startedAt, setStartedAt] = useState(() => Date.now());

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    setSuccess('');
    setFormOpen(false);
    setStartedAt(Date.now());
    fetchToolReviews(slug, { limit: PAGE_SIZE, offset: 0 })
      .then(data => {
        if (!active) return;
        setSummary(data.summary);
        setReviews(data.reviews);
        setTotal(data.total);
        setHasMore(data.hasMore);
        onSummary?.(data.summary);
      })
      .catch(err => {
        if (!active) return;
        setError(err instanceof Error ? err.message : tr('Could not load reviews.', 'समीक्षा लोड नहीं हो सकीं।'));
        onSummary?.(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  const maxCount = useMemo(
    () => Math.max(1, ...Object.values(summary.distribution)),
    [summary.distribution]
  );

  const loadMore = async () => {
    if (loadingMore || !hasMore) return;
    setLoadingMore(true);
    try {
      const data = await fetchToolReviews(slug, { limit: PAGE_SIZE, offset: reviews.length });
      setReviews(prev => [...prev, ...data.reviews]);
      setSummary(data.summary);
      setTotal(data.total);
      setHasMore(data.hasMore);
      onSummary?.(data.summary);
    } catch (err) {
      setError(err instanceof Error ? err.message : tr('Could not load more reviews.', 'और समीक्षा लोड नहीं हो सकीं।'));
    } finally {
      setLoadingMore(false);
    }
  };

  const submit = async () => {
    const cleanComment = comment.trim();
    if (rating < 1 || rating > 5) {
      setError(tr('Please choose a rating.', 'कृपया रेटिंग चुनें।'));
      return;
    }
    if (cleanComment.length < 3) {
      setError(tr('Please write at least 3 characters.', 'कृपया कम से कम 3 अक्षर लिखें।'));
      return;
    }

    setSubmitting(true);
    setError('');
    setSuccess('');
    try {
      const result = await submitToolReview(slug, {
        rating,
        name: name.trim() || undefined,
        comment: cleanComment,
        language: language === 'HI' ? 'hi' : 'en',
        startedAt,
        elapsedMs: Math.max(0, Date.now() - startedAt),
        website
      });
      setSummary(result.summary);
      setTotal(result.summary.count);
      setReviews(prev => [result.review, ...prev.filter(item => item.id !== result.review.id)]);
      setComment('');
      setWebsite('');
      setFormOpen(false);
      setStartedAt(Date.now());
      setSuccess(tr('Thank you! Your review has been added.', 'धन्यवाद! आपकी समीक्षा जोड़ दी गई है।'));
      onSummary?.(result.summary);
      // Re-read from the server so the new review is confirmed as saved for
      // everyone, not just shown optimistically in this browser.
      try {
        const fresh = await fetchToolReviews(slug, {
          limit: Math.min(20, Math.max(PAGE_SIZE, reviews.length + 2)),
          offset: 0
        });
        setSummary(fresh.summary);
        setReviews(fresh.reviews);
        setTotal(fresh.total);
        setHasMore(fresh.hasMore);
        onSummary?.(fresh.summary);
      } catch {
        // The POST already succeeded; a refresh failure must not hide the
        // success message or the review that was just added.
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : tr('Could not submit review.', 'समीक्षा सबमिट नहीं हो सकी।'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="reviews" className="mt-8 scroll-mt-24 border-t border-slate-800/80 pt-8">
      <p className="text-[10px] font-black uppercase tracking-[0.18em] text-fuchsia-300">
        {tr('Ratings & reviews', 'रेटिंग और समीक्षा')}
      </p>
      <h2 className="mt-2 text-xl font-black text-white sm:text-2xl">
        {tr('How useful was this tool?', 'यह टूल कितना उपयोगी लगा?')}
      </h2>
      <p className="mt-2 max-w-3xl text-xs leading-relaxed text-slate-400 sm:text-sm">
        {tr(
          'Real reviews from people who used this tool. No fake ratings.',
          'उन लोगों की असली समीक्षा जिन्होंने यह टूल इस्तेमाल किया। कोई नकली रेटिंग नहीं।'
        )}
      </p>

      <div className="mt-4 grid gap-4 lg:grid-cols-[320px_minmax(0,1fr)]">
        <Panel className="h-fit">
          <div className="flex items-end gap-3">
            <div>
              <p className="text-4xl font-black leading-none text-white">
                {summary.count > 0 ? summary.average.toFixed(1) : '—'}
              </p>
              <div className="mt-2">
                <Stars value={summary.average} size="lg" />
              </div>
              <p className="mt-2 text-xs font-semibold text-slate-400">
                {summary.count > 0
                  ? tr(`${summary.count} review${summary.count === 1 ? '' : 's'}`, `${summary.count} समीक्षा`)
                  : tr('No reviews yet', 'अभी कोई समीक्षा नहीं')}
              </p>
            </div>
            <div className="ml-auto rounded-xl border border-fuchsia-500/20 bg-fuchsia-500/10 px-3 py-2 text-right">
              <p className="text-[10px] font-black uppercase tracking-wide text-fuchsia-200">
                {tr('Share your experience', 'अपना अनुभव बताएं')}
              </p>
              <p className="mt-1 text-[10px] text-slate-400">
                {tr('Takes 10 seconds', '10 सेकंड लगेंगे')}
              </p>
            </div>
          </div>

          <div className="space-y-1.5">
            {([5, 4, 3, 2, 1] as const).map(star => {
              const count = summary.distribution[String(star) as '1' | '2' | '3' | '4' | '5'];
              const width = `${Math.round((count / maxCount) * 100)}%`;
              return (
                <div key={star} className="flex items-center gap-2 text-[11px] text-slate-400">
                  <span className="w-6 font-bold text-slate-300">{star}★</span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-800">
                    <div className="h-full rounded-full bg-amber-400" style={{ width }} />
                  </div>
                  <span className="w-7 text-right font-semibold">{count}</span>
                </div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => {
              setFormOpen(value => !value);
              setStartedAt(Date.now());
              setError('');
            }}
            className={`${PRIMARY_BUTTON} w-full`}
          >
            <Star className="h-4 w-4" />
            {formOpen ? tr('Close form', 'फॉर्म बंद करें') : tr('Write a review', 'समीक्षा लिखें')}
          </button>
        </Panel>

        <div className="space-y-3">
          {formOpen && (
            <Panel>
              <div className="space-y-3">
                <div>
                  <p className="text-sm font-black text-white">{tr('Write a review', 'समीक्षा लिखें')}</p>
                  <p className="mt-0.5 text-[11px] text-slate-400">
                    {tr('Your review helps other people choose the right tool.', 'आपकी समीक्षा दूसरे लोगों को सही टूल चुनने में मदद करती है।')}
                  </p>
                </div>

                <Field label={tr('Your rating', 'आपकी रेटिंग')}>
                  <StarsInput value={rating} onChange={setRating} language={language} />
                </Field>

                <Field label={tr('Name (optional)', 'नाम (वैकल्पिक)')} hint={tr('Leave blank to post as Anonymous.', 'खाली छोड़ें तो Anonymous दिखेगा।')}>
                  <input
                    type="text"
                    value={name}
                    maxLength={40}
                    onChange={event => setName(event.target.value)}
                    placeholder={tr('Your name', 'आपका नाम')}
                    className={INPUT_CLASS}
                  />
                </Field>

                <Field label={tr('Review', 'समीक्षा')}>
                  <textarea
                    value={comment}
                    maxLength={600}
                    onChange={event => setComment(event.target.value)}
                    placeholder={tr('What worked well? What should improve?', 'क्या अच्छा लगा? क्या बेहतर हो सकता है?')}
                    rows={4}
                    className={`${INPUT_CLASS} min-h-[110px] resize-y`}
                  />
                  <span className="block text-right text-[10px] text-slate-500">{comment.trim().length}/600</span>
                </Field>

                <input
                  type="text"
                  name="company_website"
                  tabIndex={-1}
                  autoComplete="new-password"
                  value={website}
                  onChange={event => setWebsite(event.target.value)}
                  className="hidden"
                  aria-hidden="true"
                />

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => void submit()}
                    disabled={submitting}
                    className={PRIMARY_BUTTON}
                  >
                    {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Star className="h-4 w-4" />}
                    {submitting ? tr('Submitting…', 'सबमिट हो रहा है…') : tr('Submit review', 'समीक्षा सबमिट करें')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormOpen(false)}
                    className={SECONDARY_BUTTON}
                  >
                    {tr('Cancel', 'रद्द करें')}
                  </button>
                </div>
              </div>
            </Panel>
          )}

          {error && <ErrorNote>{error}</ErrorNote>}
          {success && <SuccessNote>{success}</SuccessNote>}

          <div className="space-y-2.5">
            {loading ? (
              <div className="flex min-h-28 items-center justify-center gap-2 rounded-2xl border border-slate-800 bg-slate-900/60 text-sm text-slate-400">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>{tr('Loading reviews…', 'समीक्षा लोड हो रही हैं…')}</span>
              </div>
            ) : reviews.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-700 bg-slate-900/40 p-5 text-center">
                <p className="text-sm font-bold text-white">{tr('No reviews yet', 'अभी कोई समीक्षा नहीं')}</p>
                <p className="mt-1 text-xs text-slate-400">
                  {tr('Be the first to review this tool.', 'इस टूल की पहली समीक्षा आप लिखें।')}
                </p>
              </div>
            ) : (
              reviews.map(review => (
                <article key={review.id} className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <Stars value={review.rating} />
                      <p className="mt-1 text-xs font-black text-white">
                        {review.name || tr('Anonymous', 'अनाम')}
                      </p>
                    </div>
                    <p className="text-[10px] font-semibold text-slate-500">
                      {formatReviewDate(review.createdAt, language)}
                    </p>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-slate-300 sm:text-sm">{review.comment}</p>
                </article>
              ))
            )}
          </div>

          {hasMore && !loading && (
            <button
              type="button"
              onClick={() => void loadMore()}
              disabled={loadingMore}
              className={`${SECONDARY_BUTTON} w-full`}
            >
              {loadingMore ? <Loader2 className="h-4 w-4 animate-spin" /> : <ChevronDown className="h-4 w-4" />}
              {loadingMore ? tr('Loading…', 'लोड हो रहा है…') : tr('Load more reviews', 'और समीक्षा देखें')}
            </button>
          )}

          {!loading && total > 0 && (
            <p className="text-center text-[10px] text-slate-500">
              {tr(`Showing ${reviews.length} of ${total} reviews`, `${total} में से ${reviews.length} समीक्षा दिख रही हैं`)}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
