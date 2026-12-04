import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { reviewsApi } from '../../services/api';

/* Palette */
const CREAM = '#FFFBEB';
const BERRY = '#D9468F';
const MINT = '#E0F7FA';
const AQUA = '#0891B2';
const COCOA = '#2A1E1C';
const COCOA_SOFT = '#6B5A55';
const GOLD = '#FFC83D';
const HAIRLINE = '#EFE3D6';

const PAGE_SIZE = 100;
const MAX_PAGES = 5;

const NAME_MAX = 100;
const MESSAGE_MAX = 1000;

const PAGE_STYLES = `
.fp-rp-skeleton { animation: fp-rp-pulse 1.6s ease-in-out infinite; }
@keyframes fp-rp-pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.55; }
}
@keyframes fp-rp-spin { to { transform: rotate(360deg); } }
.fp-rp-spinner { animation: fp-rp-spin 0.7s linear infinite; }

@media (prefers-reduced-motion: no-preference) {
  .fp-rp-scroll { scroll-behavior: smooth; }
}
@media (prefers-reduced-motion: reduce) {
  .fp-rp-skeleton, .fp-rp-spinner { animation: none !important; }
  html { scroll-behavior: auto !important; }
}
`;

/* ---------------------------------------------------------------- helpers */

function extractList(response) {
  const payload = response?.data ?? response;
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  return [];
}

function toRating(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return 0;
  return Math.min(5, Math.max(0, number));
}

function formatDate(value) {
  if (typeof value !== 'string' || !value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

function Stars({ value = 0, className = 'h-4 w-4', label }) {
  const rounded = Math.round(toRating(value));

  return (
    <span
      className="inline-flex items-center gap-0.5"
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : 'true'}
    >
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = star <= rounded;
        return (
          <svg
            key={star}
            viewBox="0 0 24 24"
            className={className}
            fill={filled ? 'currentColor' : 'none'}
            stroke="currentColor"
            strokeWidth={filled ? 0 : 1.5}
            strokeLinejoin="round"
          >
            <path d="m12 3.6 2.6 5.3 5.8.85-4.2 4.1 1 5.8L12 16.9l-5.2 2.75 1-5.8-4.2-4.1 5.8-.85z" />
          </svg>
        );
      })}
    </span>
  );
}

/* -------------------------------------------------------------- component */

export default function ReviewsPage({ submitReview }) {
  const [status, setStatus] = useState('loading');
  const [reviews, setReviews] = useState([]);
  const [reloadKey, setReloadKey] = useState(0);

  const headingId = useId();
  const formRef = useRef(null);

  /* Every published review drives the summary and the visible review cards. */
  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setStatus('loading');
      try {
        const firstPage = await reviewsApi.list({ page: 1, limit: PAGE_SIZE });
        if (cancelled) return;

        let published = extractList(firstPage);
        const totalPages = Number(firstPage?.pagination?.totalPages) || 1;

        if (totalPages > 1) {
          const pages = [];
          for (let page = 2; page <= Math.min(totalPages, MAX_PAGES); page += 1) {
            pages.push(reviewsApi.list({ page, limit: PAGE_SIZE }));
          }
          const rest = await Promise.all(pages);
          if (cancelled) return;
          rest.forEach((response) => {
            published = published.concat(extractList(response));
          });
        }

        setReviews(published);
        setStatus('ready');
      } catch (error) {
        if (cancelled) return;
        console.error('Unable to load customer reviews', error);
        setStatus('error');
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const summary = useMemo(() => {
    const ratings = reviews
      .map((review) => toRating(review?.rating))
      .filter((rating) => rating >= 1 && rating <= 5);

    const buckets = [0, 0, 0, 0, 0]; // index 0 → 5 stars
    ratings.forEach((rating) => {
      buckets[5 - Math.round(rating)] += 1;
    });

    const total = ratings.length;
    const average = total ? ratings.reduce((sum, rating) => sum + rating, 0) / total : 0;

    return { total, average, buckets };
  }, [reviews]);

  const scrollToForm = useCallback(() => {
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    window.setTimeout(() => {
      const input = document.getElementById('rp-name');
      if (input) input.focus({ preventScroll: true });
    }, 450);
  }, []);

  const submit = useMemo(() => {
    if (typeof submitReview === 'function') return submitReview;
    if (typeof reviewsApi?.submit === 'function') return reviewsApi.submit;
    return null;
  }, [submitReview]);

  const handleReviewSubmitted = useCallback(() => {
    setReloadKey((key) => key + 1);
  }, []);

  return (
    <div className="w-full bg-white">
      <style>{PAGE_STYLES}</style>

      <div className="mx-auto max-w-6xl px-4 pb-20 pt-10 sm:px-6 sm:pt-14 lg:px-8">
        {/* 1 — Introduction */}
        <header className="mx-auto max-w-2xl text-center">
          <p
            className="flex items-center justify-center gap-2 text-[11px] font-semibold uppercase tracking-[0.24em]"
            style={{ color: BERRY }}
          >
            <span aria-hidden="true" style={{ color: GOLD }}>
              ★
            </span>
            Your Words Mean a Lot
            <span aria-hidden="true" style={{ color: GOLD }}>
              ★
            </span>
          </p>

          <h1
            id={headingId}
            className="mx-auto mt-4 max-w-xl font-serif text-[1.9rem] font-bold leading-[1.12] tracking-[-0.015em] [text-wrap:balance] sm:text-4xl lg:text-[2.7rem]"
            style={{ color: COCOA }}
          >
            Every Scoop Has a Story. What&rsquo;s Yours
            <span style={{ color: BERRY }}>?</span>
          </h1>

          <p
            className="mx-auto mt-4 max-w-xl text-[14.5px] leading-[1.7] sm:text-[15px]"
            style={{ color: COCOA_SOFT }}
          >
            Loved your experience at Frosty Pearl&rsquo;s? We&rsquo;d love to hear about it. Share
            your thoughts and help others discover their next favourite treat.
          </p>

          <button
            type="button"
            onClick={scrollToForm}
            className="mt-6 inline-flex min-h-[50px] items-center justify-center gap-2 rounded-full px-7 text-[15px] font-semibold text-white transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
            style={{ backgroundColor: BERRY }}
          >
            Write a Review
            <svg
              viewBox="0 0 24 24"
              aria-hidden="true"
              className="h-4 w-4"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12 5v14M5 12h14" />
            </svg>
          </button>
        </header>

        {/* 2 + 3 — Summary and submission */}
        <div className="mt-10 grid gap-6 sm:mt-12 lg:grid-cols-[minmax(0,0.86fr)_minmax(0,1.14fr)] lg:items-start lg:gap-8">
          {/* Rating summary */}
          <section
            aria-label="Customer rating summary"
            className="rounded-2xl border p-6 sm:p-7"
            style={{ backgroundColor: CREAM, borderColor: HAIRLINE }}
          >
            <p
              className="text-[10.5px] font-bold uppercase tracking-[0.22em]"
              style={{ color: COCOA_SOFT }}
            >
              Customer Rating
            </p>

            {status === 'loading' && (
              <div className="mt-5 space-y-3">
                <div className="fp-rp-skeleton h-12 w-32 rounded bg-[#EFE4D3]" />
                <div className="fp-rp-skeleton h-4 w-28 rounded bg-[#EFE4D3]" />
                <div className="fp-rp-skeleton h-3 w-40 rounded bg-[#F3EADC]" />
              </div>
            )}

            {status === 'error' && (
              <p className="mt-4 text-[14px] leading-relaxed" style={{ color: COCOA_SOFT }}>
                We couldn&rsquo;t load the reviews right now.
              </p>
            )}

            {status === 'ready' && summary.total === 0 && (
              <>
                <p className="mt-4 font-serif text-2xl font-bold" style={{ color: COCOA }}>
                  Be the first to rate us
                </p>
                <p className="mt-2 text-[14px] leading-relaxed" style={{ color: COCOA_SOFT }}>
                  No reviews yet — yours could be the first one here.
                </p>
              </>
            )}

            {status === 'ready' && summary.total > 0 && (
              <>
                <p className="mt-3 flex items-baseline gap-1.5">
                  <span className="font-serif text-[3.1rem] font-bold leading-none" style={{ color: COCOA }}>
                    {summary.average.toFixed(1)}
                  </span>
                  <span className="text-base font-medium" style={{ color: COCOA_SOFT }}>
                    / 5
                  </span>
                </p>

                <span className="mt-3 inline-block" style={{ color: GOLD }}>
                  <Stars
                    value={summary.average}
                    className="h-5 w-5"
                    label={`Average rating ${summary.average.toFixed(1)} out of 5`}
                  />
                </span>

                <p className="mt-3 text-[14px]" style={{ color: COCOA_SOFT }}>
                  Based on {summary.total} customer {summary.total === 1 ? 'review' : 'reviews'}
                </p>

                <ul className="mt-5 space-y-2">
                  {summary.buckets.map((count, index) => {
                    const stars = 5 - index;
                    const percent = summary.total ? Math.round((count / summary.total) * 100) : 0;
                    return (
                      <li key={stars} className="flex items-center gap-2.5">
                        <span
                          className="w-3 shrink-0 text-[11.5px] font-semibold"
                          style={{ color: COCOA_SOFT }}
                        >
                          {stars}
                        </span>
                        <span aria-hidden="true" style={{ color: GOLD }}>
                          <svg viewBox="0 0 24 24" className="h-3 w-3" fill="currentColor">
                            <path d="m12 3.6 2.6 5.3 5.8.85-4.2 4.1 1 5.8L12 16.9l-5.2 2.75 1-5.8-4.2-4.1 5.8-.85z" />
                          </svg>
                        </span>
                        <span
                          className="h-2 flex-1 overflow-hidden rounded-full"
                          style={{ backgroundColor: '#EFE4D3' }}
                          role="img"
                          aria-label={`${stars} star: ${count} ${count === 1 ? 'review' : 'reviews'}`}
                        >
                          <span
                            className="block h-full rounded-full"
                            style={{ width: `${percent}%`, backgroundColor: GOLD }}
                          />
                        </span>
                        <span
                          className="w-7 shrink-0 text-right text-[11.5px]"
                          style={{ color: COCOA_SOFT }}
                        >
                          {count}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </>
            )}

            {status === 'error' && (
              <button
                type="button"
                onClick={() => setReloadKey((key) => key + 1)}
                className="mt-5 inline-flex min-h-[42px] items-center justify-center rounded-full px-5 text-[13.5px] font-semibold text-white transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
                style={{ backgroundColor: BERRY }}
              >
                Retry
              </button>
            )}
          </section>

          {/* Submission */}
          <section
            ref={formRef}
            id="write-review"
            aria-labelledby="write-review-heading"
            className="scroll-mt-24 rounded-2xl border bg-white p-5 shadow-[0_18px_44px_-38px_rgba(42,30,28,0.7)] sm:p-7"
            style={{ borderColor: HAIRLINE }}
          >
            <ReviewForm submit={submit} onSubmitted={handleReviewSubmitted} />
          </section>
        </div>

        {/* 4 — Published reviews */}
        <section className="mt-14 sm:mt-16" aria-labelledby="kind-words-heading">
          <div className="text-center">
            <h2
              id="kind-words-heading"
              className="font-serif text-2xl font-bold sm:text-[1.7rem]"
              style={{ color: COCOA }}
            >
              A Few Kind Words
            </h2>
            <p className="mx-auto mt-2 max-w-lg text-[14px] leading-relaxed" style={{ color: COCOA_SOFT }}>
              Here&rsquo;s what customers have shared about their Frosty Pearl&rsquo;s experience.
            </p>
          </div>

          {status === 'loading' && (
            <ul className="mt-8 grid gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
              {Array.from({ length: 3 }).map((_, index) => (
                <li
                  key={index}
                  className="fp-rp-skeleton rounded-2xl border bg-white p-5 sm:p-6"
                  style={{ borderColor: HAIRLINE }}
                >
                  <div className="h-4 w-24 rounded bg-[#EFE4D3]" />
                  <div className="mt-4 h-3 w-full rounded bg-[#F3EADC]" />
                  <div className="mt-2 h-3 w-11/12 rounded bg-[#F3EADC]" />
                  <div className="mt-2 h-3 w-2/3 rounded bg-[#F3EADC]" />
                </li>
              ))}
            </ul>
          )}

          {status === 'error' && (
            <div
              className="mx-auto mt-8 max-w-md rounded-2xl border p-6 text-center"
              style={{ borderColor: HAIRLINE }}
            >
              <p className="text-[14.5px] leading-relaxed" style={{ color: COCOA_SOFT }}>
                Reviews are unavailable right now. You can still share your own experience above.
              </p>
            </div>
          )}

          {status === 'ready' && reviews.length === 0 && (
            <div
              className="mx-auto mt-8 max-w-md rounded-2xl border border-dashed p-7 text-center"
              style={{ borderColor: HAIRLINE }}
            >
              <span aria-hidden="true" className="inline-block" style={{ color: GOLD }}>
                <Stars value={0} className="h-5 w-5" />
              </span>
              <p className="mt-3 text-[14.5px] leading-relaxed" style={{ color: COCOA_SOFT }}>
                We&rsquo;re looking forward to hearing from you. Be the first to share your
                experience!
              </p>
            </div>
          )}

          {status === 'ready' && reviews.length > 0 && (
            <ul className="mt-8 grid gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
              {reviews.map((review, index) => (
                <ReviewCard key={review?.id ?? index} review={review} />
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------- cards */

function ReviewCard({ review }) {
  const name = typeof review?.customer_name === 'string' ? review.customer_name.trim() : '';
  const body = typeof review?.review_text === 'string' ? review.review_text.trim() : '';
  const rating = toRating(review?.rating);
  const date = formatDate(review?.created_at);

  return (
    <li
      className="flex h-full flex-col rounded-2xl border bg-white p-5 shadow-[0_12px_30px_-26px_rgba(42,30,28,0.55)] sm:p-6"
      style={{ borderColor: HAIRLINE }}
    >
      <div className="flex items-start justify-between gap-3">
        <span style={{ color: GOLD }}>
          <Stars value={rating} className="h-4 w-4" label={`${rating} out of 5 stars`} />
        </span>
        {date && (
          <time
            dateTime={review?.created_at}
            className="whitespace-nowrap text-[11px] font-semibold uppercase tracking-[0.1em]"
            style={{ color: COCOA_SOFT }}
          >
            {date}
          </time>
        )}
      </div>

      {body && (
        <p
          className="mt-3.5 flex-1 text-[14.5px] leading-[1.7] [overflow-wrap:anywhere] sm:text-[15px]"
          style={{ color: COCOA_SOFT }}
        >
          {body}
        </p>
      )}

      <div className="mt-5 flex items-center gap-2.5 border-t pt-4" style={{ borderColor: HAIRLINE }}>
        <span
          aria-hidden="true"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-serif text-[13px] font-bold"
          style={{ backgroundColor: MINT, color: AQUA }}
        >
          {name.charAt(0).toUpperCase() || '?'}
        </span>
        <p className="min-w-0 truncate text-[14px] font-semibold" style={{ color: COCOA }}>
          {name}
        </p>
      </div>
    </li>
  );
}

/* -------------------------------------------------------------------- form */

function ReviewForm({ submit, onSubmitted }) {
  const [name, setName] = useState('');
  const [rating, setRating] = useState(0);
  const [hovered, setHovered] = useState(0);
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDone, setIsDone] = useState(false);

  const validate = () => {
    const next = {};
    const trimmedName = name.trim();

    if (!trimmedName) next.name = 'Please enter your name.';
    else if (trimmedName.length > NAME_MAX)
      next.name = `Please keep your name under ${NAME_MAX} characters.`;

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      next.rating = 'Please choose a rating from 1 to 5 stars.';
    }

    return next;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (isSubmitting) return;

    const nextErrors = validate();
    setErrors(nextErrors);
    setSubmitError('');
    if (Object.keys(nextErrors).length > 0) return;

    if (!submit) {
      setSubmitError('Review submissions are not available right now. Please try again later.');
      return;
    }

    setIsSubmitting(true);
    try {
      await submit({ customer_name: name.trim(), rating, review_text: message.trim() });
      onSubmitted?.();
      setIsDone(true);
      setName('');
      setRating(0);
      setMessage('');
    } catch (error) {
      setSubmitError(
        error?.response?.data?.message ||
          error?.message ||
          'Something went wrong while sending your review. Please try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const shown = hovered || rating;

  if (isDone) {
    return (
      <div className="py-4 text-center">
        <span
          className="mx-auto flex h-14 w-14 items-center justify-center rounded-full text-white"
          style={{ backgroundColor: BERRY }}
        >
          <svg
            viewBox="0 0 24 24"
            aria-hidden="true"
            className="h-7 w-7"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M20 6 9 17l-5-5" />
          </svg>
        </span>
        <h2 className="mt-4 font-serif text-2xl font-bold" style={{ color: COCOA }}>
          Thank you!
        </h2>
        <p className="mx-auto mt-3 max-w-sm text-[14.5px] leading-relaxed" style={{ color: COCOA_SOFT }}>
          Thank you for sharing your experience! Your review has been submitted and will be visible
          once approved.
        </p>
        <button
          type="button"
          onClick={() => setIsDone(false)}
          className="mt-5 inline-flex min-h-[46px] items-center justify-center rounded-full border bg-white px-6 text-[14px] font-semibold transition-colors hover:bg-[#FFFBEB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9468F]"
          style={{ borderColor: HAIRLINE, color: COCOA }}
        >
          Write another review
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <h2 id="write-review-heading" className="font-serif text-2xl font-bold" style={{ color: COCOA }}>
        Tell Us How We Did!
      </h2>
      <p className="mt-1.5 text-[14px] leading-relaxed" style={{ color: COCOA_SOFT }}>
        Your feedback helps us serve you better. Take a moment to share your experience with Frosty
        Pearl&rsquo;s.
      </p>

      <div className="mt-5">
        <label htmlFor="rp-name" className="block text-[13px] font-semibold" style={{ color: COCOA }}>
          Your name <span style={{ color: BERRY }}>*</span>
        </label>
        <input
          id="rp-name"
          type="text"
          value={name}
          maxLength={NAME_MAX}
          onChange={(event) => {
            setName(event.target.value);
            if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
          }}
          placeholder="Enter your name"
          autoComplete="name"
          aria-invalid={errors.name ? 'true' : undefined}
          aria-describedby={errors.name ? 'rp-name-error' : undefined}
          className={`mt-1.5 block min-h-[50px] w-full rounded-lg border bg-white px-4 text-[15px] text-[#2A1E1C] focus:outline-none focus:ring-2 focus:ring-[#D9468F] ${
            errors.name ? 'border-[#B42318]' : 'border-[#E6D8C6]'
          }`}
        />
        {errors.name && (
          <p id="rp-name-error" className="mt-1.5 text-[13px] font-medium" style={{ color: '#B42318' }}>
            {errors.name}
          </p>
        )}
      </div>

      <fieldset className="mt-5">
        <legend className="text-[13px] font-semibold" style={{ color: COCOA }}>
          Your rating <span style={{ color: BERRY }}>*</span>
        </legend>

        <div className="mt-1.5 flex flex-wrap items-center gap-1" onMouseLeave={() => setHovered(0)}>
          {[1, 2, 3, 4, 5].map((value) => (
            <label
              key={value}
              className="cursor-pointer rounded-lg p-1 text-[#E0A112] transition-transform hover:scale-105 focus-within:ring-2 focus-within:ring-[#D9468F] sm:p-1.5"
            >
              <input
                type="radio"
                name="rp-rating"
                value={value}
                checked={rating === value}
                onChange={() => {
                  setRating(value);
                  if (errors.rating) setErrors((prev) => ({ ...prev, rating: undefined }));
                }}
                onMouseEnter={() => setHovered(value)}
                onFocus={() => setHovered(value)}
                onBlur={() => setHovered(0)}
                className="sr-only"
              />
              <span className="sr-only">
                {value} star{value > 1 ? 's' : ''}
              </span>
              <svg
                viewBox="0 0 24 24"
                aria-hidden="true"
                className="h-8 w-8 sm:h-8 sm:w-8"
                fill={value <= shown ? 'currentColor' : 'none'}
                stroke="currentColor"
                strokeWidth={value <= shown ? 0 : 1.5}
                strokeLinejoin="round"
              >
                <path d="m12 3.6 2.6 5.3 5.8.85-4.2 4.1 1 5.8L12 16.9l-5.2 2.75 1-5.8-4.2-4.1 5.8-.85z" />
              </svg>
            </label>
          ))}

          <span className="ml-1 text-[13px] font-medium" style={{ color: COCOA_SOFT }} aria-live="polite">
            {rating ? `${rating} of 5` : ''}
          </span>
        </div>

        {errors.rating && (
          <p className="mt-1.5 text-[13px] font-medium" style={{ color: '#B42318' }}>
            {errors.rating}
          </p>
        )}
      </fieldset>

      <div className="mt-5">
        <div className="flex items-baseline justify-between gap-3">
          <label htmlFor="rp-message" className="text-[13px] font-semibold" style={{ color: COCOA }}>
            Your experience <span className="font-normal" style={{ color: COCOA_SOFT }}>(optional)</span>
          </label>
          <span className="text-[11.5px]" style={{ color: COCOA_SOFT }}>
            {message.length}/{MESSAGE_MAX}
          </span>
        </div>
        <textarea
          id="rp-message"
          value={message}
          maxLength={MESSAGE_MAX}
          onChange={(event) => setMessage(event.target.value)}
          rows={4}
          placeholder="Tell us what you enjoyed..."
          className="mt-1.5 block w-full resize-y rounded-lg border border-[#E6D8C6] bg-white px-4 py-3 text-[15px] leading-relaxed text-[#2A1E1C] focus:outline-none focus:ring-2 focus:ring-[#D9468F]"
        />
      </div>

      {submitError && (
        <p
          role="alert"
          className="mt-4 rounded-lg px-4 py-3 text-[13.5px] font-medium"
          style={{ backgroundColor: '#FDECEA', color: '#B42318' }}
        >
          {submitError}
        </p>
      )}

      <button
        type="submit"
        disabled={isSubmitting}
        className="mt-5 inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-lg px-6 text-[15px] font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
        style={{ backgroundColor: BERRY }}
      >
        {isSubmitting && (
          <span className="fp-rp-spinner h-4 w-4 rounded-full border-2 border-white/40 border-t-white" />
        )}
        {isSubmitting ? 'Submitting…' : 'Submit Review'}
      </button>

      <p className="mt-3 text-[11.5px] leading-relaxed" style={{ color: COCOA_SOFT }}>
        Reviews appear on the site once our team has approved them.
      </p>
    </form>
  );
}
