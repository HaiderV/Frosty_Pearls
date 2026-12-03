import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { reviewsApi } from '../../services/api';

/** Public list page size (backend maximum). */
const PAGE_SIZE = 100;
/** Keep public pagination requests in small concurrent batches. */
const PAGE_BATCH_SIZE = 5;

const NAME_MAX = 100;
const MESSAGE_MAX = 1000;

/* Palette — scoped to this section so it bridges the peach band above and the
   deep teal footer below. */
const CREAM = '#FFF7EC';
const TEAL = '#0B6470';
const GOLD = '#FFC83D';
const GOLD_TEXT = '#FFD87F'; // gold tint that stays readable on teal
const GOLD_INK = '#E0A112'; // deeper gold for stars on white cards
const PEACH = '#F3D1B9';
const NAVY = '#263746';
const SLATE = '#58636C';
const HAIRLINE = '#EBDFCC';

const SECTION_STYLES = `
.fp-rev-reveal {
  opacity: 0;
  transform: translate3d(0, 16px, 0);
  transition: opacity 0.8s ease, transform 0.8s cubic-bezier(0.22, 0.61, 0.36, 1);
}
.fp-rev-reveal.is-in {
  opacity: 1;
  transform: translate3d(0, 0, 0);
}
.fp-rev-modal {
  animation: fp-rev-pop 0.24s cubic-bezier(0.22, 0.61, 0.36, 1) both;
}
.fp-rev-scroll {
  scrollbar-width: thin;
  scrollbar-color: #d8c8b3 transparent;
  overscroll-behavior: contain;
}
@keyframes fp-rev-pop {
  from { opacity: 0; transform: translate3d(0, 12px, 0) scale(0.985); }
  to   { opacity: 1; transform: translate3d(0, 0, 0) scale(1); }
}
@keyframes fp-rev-spin { to { transform: rotate(360deg); } }
.fp-rev-spinner { animation: fp-rev-spin 0.7s linear infinite; }

@media (prefers-reduced-motion: reduce) {
  .fp-rev-reveal {
    opacity: 1 !important;
    transform: none !important;
    transition: none !important;
  }
  .fp-rev-modal, .fp-rev-spinner, .fp-rev-skeleton { animation: none !important; }
}
`;

/** Accept the documented shape and tolerate a wrapped one. */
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

/** Read-only stars, shared by the summary and every card. */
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

function ReviewCard({ review }) {
  const name = typeof review?.customer_name === 'string' ? review.customer_name.trim() : '';
  const text = typeof review?.review_text === 'string' ? review.review_text.trim() : '';
  const rating = toRating(review?.rating);
  const date = formatDate(review?.created_at);

  return (
    <li className="flex min-w-0 flex-col rounded-xl border border-[#EFE4D3] bg-white p-5 shadow-[0_10px_26px_-20px_rgba(38,55,70,0.5)] sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <span style={{ color: GOLD_INK }}>
          <Stars value={rating} className="h-4 w-4" label={`${rating} out of 5 stars`} />
        </span>
        <div className="flex flex-wrap items-center justify-end gap-2">
          {review?.source === 'google' && (
            <span className="rounded-full bg-[#F3F4F6] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.1em] text-[#3C4043]">
              Google
            </span>
          )}
          {date && (
            <time
              dateTime={review?.created_at}
              className="whitespace-nowrap text-[11px] font-semibold uppercase tracking-[0.1em]"
              style={{ color: SLATE }}
            >
              {date}
            </time>
          )}
        </div>
      </div>

      {text && (
        <p
          className="mt-3.5 text-[14.5px] leading-[1.7] [overflow-wrap:anywhere] sm:text-[15px]"
          style={{ color: SLATE }}
        >
          {text}
        </p>
      )}

      <div
        className="mt-5 flex items-center gap-2.5 border-t pt-4"
        style={{ borderColor: HAIRLINE }}
      >
        <span
          aria-hidden="true"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-serif text-[13px] font-bold"
          style={{ backgroundColor: PEACH, color: TEAL }}
        >
          {name.charAt(0).toUpperCase() || '?'}
        </span>
        <p className="min-w-0 truncate text-[14px] font-semibold" style={{ color: NAVY }}>
          {name}
        </p>
      </div>
    </li>
  );
}

function SkeletonCard() {
  return (
    <li
      className="fp-rev-skeleton min-w-0 animate-pulse rounded-xl border bg-white p-5 sm:p-6"
      style={{ borderColor: HAIRLINE }}
    >
      <div className="flex items-center justify-between">
        <div className="h-3.5 w-24 rounded bg-[#EFE4D3]" />
        <div className="h-3 w-16 rounded bg-[#F3EADC]" />
      </div>
      <div className="mt-4 h-3 w-full rounded bg-[#F3EADC]" />
      <div className="mt-2 h-3 w-11/12 rounded bg-[#F3EADC]" />
      <div className="mt-2 h-3 w-2/3 rounded bg-[#F3EADC]" />
      <div className="mt-5 flex items-center gap-2.5 border-t pt-4" style={{ borderColor: HAIRLINE }}>
        <div className="h-8 w-8 rounded-full bg-[#EFE4D3]" />
        <div className="h-3 w-28 rounded bg-[#F3EADC]" />
      </div>
    </li>
  );
}

export default function ReviewsSection({ className = '', submitReview }) {
  const [status, setStatus] = useState('loading');
  const [summary, setSummary] = useState({ average: 0, count: 0, rated: 0 });
  const [reviews, setReviews] = useState([]);
  const [reloadKey, setReloadKey] = useState(0);
  const [isOpen, setIsOpen] = useState(false);

  const blockRef = useRef(null);
  const dialogRef = useRef(null);
  const nameRef = useRef(null);
  const ctaRef = useRef(null);
  const headingId = useId();
  const dialogTitleId = useId();

  // Scroll reveal.
  useEffect(() => {
    const node = blockRef.current;
    if (!node) return undefined;

    const rect = node.getBoundingClientRect();
    const startsInView = rect.top < window.innerHeight && rect.bottom > 0;
    if (startsInView || typeof IntersectionObserver === 'undefined') {
      node.classList.add('is-in');
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-in');
            observer.disconnect();
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -6% 0px' }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  // Every published review contributes to the summary and public list.
  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const firstPage = await reviewsApi.list({ page: 1, limit: PAGE_SIZE });
        if (cancelled) return;

        let published = extractList(firstPage);
        const total = Number(firstPage?.pagination?.total);
        const totalPages = Math.min(
          Number(firstPage?.pagination?.totalPages) || 1,
          1000
        );

        for (let firstBatchPage = 2; firstBatchPage <= totalPages; firstBatchPage += PAGE_BATCH_SIZE) {
          const batchEnd = Math.min(firstBatchPage + PAGE_BATCH_SIZE - 1, totalPages);
          const pages = Array.from(
            { length: batchEnd - firstBatchPage + 1 },
            (_, index) => firstBatchPage + index
          );
          const rest = await Promise.all(
            pages.map((page) => reviewsApi.list({ page, limit: PAGE_SIZE }))
          );
          if (cancelled) return;
          rest.forEach((response) => {
            published = published.concat(extractList(response));
          });
        }

        const ratings = published
          .map((review) => toRating(review?.rating))
          .filter((rating) => rating >= 1 && rating <= 5);

        const average = ratings.length
          ? ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length
          : 0;

        setSummary({
          average,
          count: Number.isFinite(total) ? total : published.length,
          rated: ratings.length,
        });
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

  const openDialog = useCallback(() => setIsOpen(true), []);
  const closeDialog = useCallback(() => {
    setIsOpen(false);
    window.requestAnimationFrame(() => ctaRef.current?.focus());
  }, []);

  // Escape to close + lock background scrolling while open.
  useEffect(() => {
    if (!isOpen) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (event) => {
      if (event.key === 'Escape') closeDialog();
    };
    document.addEventListener('keydown', onKeyDown);

    const focusTimer = window.setTimeout(() => nameRef.current?.focus(), 30);

    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
      window.clearTimeout(focusTimer);
    };
  }, [isOpen, closeDialog]);

  const submit = useMemo(() => {
    if (typeof submitReview === 'function') return submitReview;
    if (typeof reviewsApi?.submit === 'function') return reviewsApi.submit;
    return null;
  }, [submitReview]);

  const averageLabel = summary.count > 0 && summary.rated > 0 ? summary.average.toFixed(1) : null;

  return (
    <section className={`w-full ${className}`.trim()} aria-labelledby={headingId}>
      <style>{SECTION_STYLES}</style>

      <div
        className="w-full px-4 py-14 sm:px-6 sm:py-16 lg:px-8 lg:py-20"
        style={{ backgroundColor: CREAM }}
      >
        <div ref={blockRef} className="fp-rev-reveal mx-auto max-w-6xl">
          {/* Introduction */}
          <div className="mx-auto max-w-2xl text-center">
            <p
              className="flex items-center justify-center gap-3 text-[11px] font-semibold uppercase tracking-[0.24em]"
              style={{ color: TEAL }}
            >
              <span aria-hidden="true" className="h-px w-8" style={{ backgroundColor: GOLD }} />
              What Our Customers Say
              <span aria-hidden="true" className="h-px w-8" style={{ backgroundColor: GOLD }} />
            </p>

            <h2
              id={headingId}
              className="mt-5 font-serif text-[2rem] font-bold leading-[1.12] tracking-[-0.015em] [text-wrap:balance] sm:text-4xl lg:text-[2.75rem]"
              style={{ color: NAVY }}
            >
              A Little Love in Every Scoop
              <span style={{ color: TEAL }}>.</span>
            </h2>

            <p
              className="mx-auto mt-4 max-w-xl text-[15px] leading-[1.75] sm:text-base"
              style={{ color: SLATE }}
            >
              Every visit, every treat and every happy moment means a lot to us. Here&rsquo;s what
              our customers have to say about their experience at Frosty Pearl&rsquo;s.
            </p>
          </div>

          <div className="mt-10 grid gap-6 lg:mt-12 lg:grid-cols-[minmax(0,0.78fr)_minmax(0,1.22fr)] lg:gap-8">
            {/* Rating summary */}
            <div
              className="self-start rounded-2xl p-6 sm:p-7"
              style={{ backgroundColor: TEAL }}
            >
              <p
                className="text-[10.5px] font-bold uppercase tracking-[0.22em]"
                style={{ color: GOLD_TEXT }}
              >
                Customer Rating
              </p>

              {status === 'loading' && (
                <div className="mt-5 space-y-3">
                  <div className="fp-rev-skeleton h-14 w-36 animate-pulse rounded bg-white/15" />
                  <div className="fp-rev-skeleton h-4 w-28 animate-pulse rounded bg-white/15" />
                  <div className="fp-rev-skeleton h-3 w-44 animate-pulse rounded bg-white/10" />
                </div>
              )}

              {status === 'error' && (
                <p className="mt-4 text-[14.5px] leading-relaxed text-white/85">
                  We couldn&rsquo;t load reviews right now. Please try again in a moment.
                </p>
              )}

              {status === 'ready' && (
                <>
                  {averageLabel ? (
                    <>
                      <p className="mt-4 flex items-baseline gap-1.5">
                        <span className="font-serif text-[3.4rem] font-bold leading-none text-white">
                          {averageLabel}
                        </span>
                        <span className="text-base font-medium text-white/55">/ 5</span>
                      </p>

                      <span className="mt-3 inline-block" style={{ color: GOLD }}>
                        <Stars
                          value={summary.average}
                          className="h-5 w-5"
                          label={`Average rating ${averageLabel} out of 5`}
                        />
                      </span>

                      <p className="mt-3 text-[14px] leading-relaxed text-white/80">
                        Based on {summary.count} customer{' '}
                        {summary.count === 1 ? 'review' : 'reviews'}
                      </p>
                    </>
                  ) : (
                    <>
                      <p className="mt-4 font-serif text-2xl font-bold text-white">
                        Be the first to rate us
                      </p>
                      <p className="mt-2 text-[14px] leading-relaxed text-white/75">
                        No reviews yet — your words could be the first one here.
                      </p>
                    </>
                  )}
                </>
              )}

              <div className="mt-6 border-t border-white/15 pt-5">
                <button
                  ref={ctaRef}
                  type="button"
                  onClick={openDialog}
                  className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg bg-[#FFC83D] px-6 text-[15px] font-bold text-[#263746] transition-colors hover:bg-[#FFD35C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B6470]"
                >
                  Give a Review
                  <svg
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                    className="h-4 w-4"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M12 5v14M5 12h14" />
                  </svg>
                </button>
              </div>
            </div>

            {/* All published reviews */}
            <div>
              {status === 'loading' && (
                <ul className="fp-rev-scroll grid max-h-[65vh] grid-cols-1 gap-4 overflow-y-auto overflow-x-hidden pr-2 md:grid-cols-2 md:gap-5">
                  <SkeletonCard />
                  <SkeletonCard />
                  <SkeletonCard />
                  <SkeletonCard />
                </ul>
              )}

              {status === 'error' && (
                <div
                  className="flex h-full min-h-[220px] items-center justify-center rounded-xl border border-dashed bg-white/70 p-8 text-center"
                  style={{ borderColor: HAIRLINE }}
                >
                  <p className="max-w-sm text-[14.5px] leading-relaxed" style={{ color: SLATE }}>
                    Reviews are unavailable right now. You can still share your own experience.
                  </p>
                </div>
              )}

              {status === 'ready' && reviews.length > 0 && (
                <>
                  <div className="fp-rev-scroll max-h-[65vh] overflow-y-auto overflow-x-hidden pr-2">
                    <ul className="space-y-4 md:hidden" aria-label="Published customer reviews">
                      {reviews.map((review, index) => (
                        <ReviewCard key={review?.id ?? index} review={review} />
                      ))}
                    </ul>

                    <div className="hidden grid-cols-2 items-start gap-4 md:grid md:gap-5">
                      <ul className="space-y-4" aria-label="Published customer reviews">
                        {reviews.filter((_, index) => index % 2 === 0).map((review, index) => (
                          <ReviewCard key={review?.id ?? `left-${index}`} review={review} />
                        ))}
                      </ul>
                      <ul className="space-y-4 md:pt-8" aria-label="Published customer reviews">
                        {reviews.filter((_, index) => index % 2 === 1).map((review, index) => (
                          <ReviewCard key={review?.id ?? `right-${index}`} review={review} />
                        ))}
                      </ul>
                    </div>
                  </div>

                  <p className="mt-3 text-[12px] font-medium" style={{ color: SLATE }}>
                    Showing all {reviews.length} published{' '}
                    {reviews.length === 1 ? 'review' : 'reviews'}
                  </p>
                </>
              )}

              {status === 'ready' && reviews.length === 0 && (
                <div
                  className="flex h-full min-h-[220px] flex-col items-center justify-center rounded-xl border border-dashed bg-white/70 p-8 text-center"
                  style={{ borderColor: HAIRLINE }}
                >
                  <span style={{ color: GOLD_INK }}>
                    <Stars value={0} className="h-5 w-5" />
                  </span>
                  <p className="mt-4 max-w-sm text-[14.5px] leading-relaxed" style={{ color: SLATE }}>
                    We&rsquo;re looking forward to hearing from you. Be the first to share your
                    experience!
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {isOpen && (
        <ReviewDialog
          dialogRef={dialogRef}
          titleId={dialogTitleId}
          nameRef={nameRef}
          submit={submit}
          onSubmitted={() => setReloadKey((key) => key + 1)}
          onClose={closeDialog}
        />
      )}
    </section>
  );
}

/** Popup form. Kept in the same file so the section stays self-contained. */
function ReviewDialog({ dialogRef, titleId, nameRef, submit, onSubmitted, onClose }) {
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
      await submit({
        customer_name: name.trim(),
        rating,
        review_text: message.trim(),
      });
      onSubmitted();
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

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center overflow-y-auto bg-[#263746]/60 p-4 backdrop-blur-sm sm:items-center"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="fp-rev-modal relative my-auto w-full max-w-lg rounded-2xl border shadow-[0_40px_80px_-40px_rgba(38,55,70,0.65)]"
        style={{ backgroundColor: CREAM, borderColor: HAIRLINE }}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close review form"
          className="absolute right-3 top-3 inline-flex h-11 w-11 items-center justify-center rounded-full text-[#58636C] transition-colors hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B6470]"
        >
          <svg
            viewBox="0 0 24 24"
            aria-hidden="true"
            className="h-5 w-5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
          >
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>

        {isDone ? (
          <div className="p-7 text-center sm:p-9">
            <span
              className="mx-auto flex h-14 w-14 items-center justify-center rounded-full text-white"
              style={{ backgroundColor: TEAL }}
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
            <h3 className="mt-5 font-serif text-2xl font-bold" style={{ color: NAVY }}>
              Thank you!
            </h3>
            <p
              className="mx-auto mt-3 max-w-sm text-[15px] leading-relaxed"
              style={{ color: SLATE }}
            >
              Thank you for sharing your experience! Your review is now published on the website.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-6 inline-flex min-h-[48px] items-center justify-center rounded-lg bg-[#0B6470] px-6 text-[15px] font-semibold text-white transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B6470] focus-visible:ring-offset-2"
            >
              Close
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="p-6 sm:p-8">
            <h3
              id={titleId}
              className="pr-12 font-serif text-2xl font-bold leading-tight"
              style={{ color: NAVY }}
            >
              Give a Review
            </h3>
            <p className="mt-1.5 text-[14px] leading-relaxed" style={{ color: SLATE }}>
              Tell us how your visit felt. Your review will be published immediately after submission.
            </p>

            <div className="mt-6">
              <label
                htmlFor="review-name"
                className="block text-[13px] font-semibold"
                style={{ color: NAVY }}
              >
                Your name <span style={{ color: TEAL }}>*</span>
              </label>
              <input
                id="review-name"
                ref={nameRef}
                type="text"
                value={name}
                maxLength={NAME_MAX}
                onChange={(event) => {
                  setName(event.target.value);
                  if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
                }}
                placeholder="Enter your name"
                aria-invalid={errors.name ? 'true' : undefined}
                aria-describedby={errors.name ? 'review-name-error' : undefined}
                className={`mt-2 block min-h-[48px] w-full rounded-lg border bg-white px-4 text-[15px] text-[#263746] focus:outline-none focus:ring-2 focus:ring-[#0B6470] ${
                  errors.name ? 'border-[#B42318]' : 'border-[#E6D8C6]'
                }`}
              />
              {errors.name && (
                <p id="review-name-error" className="mt-1.5 text-[13px] font-medium" style={{ color: '#B42318' }}>
                  {errors.name}
                </p>
              )}
            </div>

            <fieldset className="mt-5">
              <legend className="text-[13px] font-semibold" style={{ color: NAVY }}>
                Your rating <span style={{ color: TEAL }}>*</span>
              </legend>

              <div className="mt-2 flex items-center gap-1" onMouseLeave={() => setHovered(0)}>
                {[1, 2, 3, 4, 5].map((value) => (
                  <label
                    key={value}
                    className="cursor-pointer rounded-lg p-1.5 text-[#E0A112] transition-transform hover:scale-105 focus-within:ring-2 focus-within:ring-[#0B6470]"
                  >
                    <input
                      type="radio"
                      name="rating"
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
                      className="h-8 w-8"
                      fill={value <= shown ? 'currentColor' : 'none'}
                      stroke="currentColor"
                      strokeWidth={value <= shown ? 0 : 1.5}
                      strokeLinejoin="round"
                    >
                      <path d="m12 3.6 2.6 5.3 5.8.85-4.2 4.1 1 5.8L12 16.9l-5.2 2.75 1-5.8-4.2-4.1 5.8-.85z" />
                    </svg>
                  </label>
                ))}
              </div>

              {errors.rating && (
                <p className="mt-1.5 text-[13px] font-medium" style={{ color: '#B42318' }}>
                  {errors.rating}
                </p>
              )}
            </fieldset>

            <div className="mt-5">
              <div className="flex items-baseline justify-between gap-3">
                <label htmlFor="review-message" className="text-[13px] font-semibold" style={{ color: NAVY }}>
                  Your review{' '}
                  <span className="font-normal" style={{ color: SLATE }}>
                    (optional)
                  </span>
                </label>
                <span className="text-[12px]" style={{ color: SLATE }}>
                  {message.length}/{MESSAGE_MAX}
                </span>
              </div>
              <textarea
                id="review-message"
                value={message}
                maxLength={MESSAGE_MAX}
                onChange={(event) => setMessage(event.target.value)}
                rows={4}
                placeholder="Share your experience with us..."
                className="mt-2 block w-full resize-y rounded-lg border border-[#E6D8C6] bg-white px-4 py-3 text-[15px] leading-relaxed text-[#263746] focus:outline-none focus:ring-2 focus:ring-[#0B6470]"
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

            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={onClose}
                disabled={isSubmitting}
                className="inline-flex min-h-[48px] items-center justify-center rounded-lg border border-[#E6D8C6] bg-white px-6 text-[15px] font-semibold text-[#263746] transition-colors hover:bg-[#FBF1E4] disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B6470]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg bg-[#0B6470] px-6 text-[15px] font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B6470] focus-visible:ring-offset-2"
              >
                {isSubmitting && (
                  <span className="fp-rev-spinner h-4 w-4 rounded-full border-2 border-white/40 border-t-white" />
                )}
                {isSubmitting ? 'Submitting…' : 'Submit Review'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
