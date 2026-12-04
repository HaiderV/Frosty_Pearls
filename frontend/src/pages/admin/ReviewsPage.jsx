import { useCallback, useEffect, useMemo, useState } from 'react';

import { dashboardApi, reviewsApi } from '../../services/api';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import StatusToast from '../../components/common/StatusToast';
import {
    EmptyState,
    ErrorBanner,
    PageHeader,
    Pagination,
    SkeletonList,
    StatusPill,
    inputClass,
    selectClass,
} from '../../components/common/PageState';

const LIMIT = 10;
const EXCERPT_LENGTH = 220;
const AVERAGE_SAMPLE_LIMIT = 100;

/* ------------------------------------------------------------------ */
/*  Helpers                                                            */
/* ------------------------------------------------------------------ */

function extractList(response) {
    if (Array.isArray(response?.data)) return response.data;
    if (Array.isArray(response?.data?.reviews)) return response.data.reviews;
    if (Array.isArray(response?.reviews)) return response.reviews;
    return [];
}

function extractTotal(response, fallback) {
    return response?.pagination?.total ?? response?.data?.total ?? fallback;
}

function formatDate(value) {
    if (!value) return '—';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '—';
    return date.toLocaleDateString(undefined, {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
    });
}

function StarRow({ rating }) {
    const value = Math.max(0, Math.min(5, Math.round(Number(rating) || 0)));

    return (
        <span
            className="inline-flex items-center gap-0.5"
            role="img"
            aria-label={`${value} out of 5 stars`}
        >
            {[1, 2, 3, 4, 5].map((step) => (
                <svg
                    key={step}
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                    fill={step <= value ? 'currentColor' : 'none'}
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinejoin="round"
                    className={step <= value ? 'text-honey-deep' : 'text-line-strong'}
                >
                    <path d="m12 3.7 2.5 5 5.5.8-4 3.9.9 5.5-4.9-2.6-4.9 2.6.9-5.5-4-3.9 5.5-.8Z" />
                </svg>
            ))}
        </span>
    );
}

function DeleteMessage({ review }) {
    const excerpt =
        review.review_text && review.review_text.length > 120
            ? `${review.review_text.slice(0, 120).trim()}…`
            : review.review_text || 'No review text.';

    return (
        <div className="mt-3 rounded-xl border border-line bg-cream/60 p-3">
            <p className="text-[13px] font-bold text-ink">{review.customer_name || 'Anonymous'}</p>
            <p className="mt-0.5 text-[11.5px] font-semibold text-ink-faint">
                {review.rating ? `${review.rating}/5` : 'No rating'} ·{' '}
                {formatDate(review.created_at)}
            </p>
            <p className="mt-1.5 text-[12.5px] italic leading-relaxed text-ink-soft">
                “{excerpt}”
            </p>
            <p className="mt-2 text-[11.5px] font-semibold text-danger">
                This permanently deletes the review and cannot be undone.
            </p>
        </div>
    );
}

/* ------------------------------------------------------------------ */
/*  Page                                                               */
/* ------------------------------------------------------------------ */

export default function ReviewsPage() {
    const [items, setItems] = useState([]);
    const [total, setTotal] = useState(0);
    const [page, setPage] = useState(1);

    const [search, setSearch] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [visibility, setVisibility] = useState('all');
    const [rating, setRating] = useState('all');
    const [source, setSource] = useState('all');
    const [sort, setSort] = useState('newest');

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const [summary, setSummary] = useState(null);
    const [summaryLoading, setSummaryLoading] = useState(true);

    const [expanded, setExpanded] = useState({});
    const [pending, setPending] = useState(null);
    const [submitting, setSubmitting] = useState(false);
    const [toast, setToast] = useState(null);

    useEffect(() => {
        const timer = window.setTimeout(() => {
            setDebouncedSearch(search.trim());
            setPage(1);
        }, 350);
        return () => window.clearTimeout(timer);
    }, [search]);

    /* ----------------------------- data ------------------------------ */

    const loadReviews = useCallback(async () => {
        setLoading(true);
        setError('');

        try {
            const response = await reviewsApi.adminList({
                search: debouncedSearch || undefined,
                published: visibility === 'all' ? undefined : visibility === 'published',
                rating: rating === 'all' ? undefined : Number(rating),
                source: source === 'all' ? undefined : source,
                page,
                limit: LIMIT,
            });

            const list = extractList(response);
            setItems(list);
            setTotal(extractTotal(response, list.length));
        } catch (err) {
            setError(err?.message || 'We could not load the reviews.');
        } finally {
            setLoading(false);
        }
    }, [debouncedSearch, visibility, rating, source, page]);

    const loadSummary = useCallback(async () => {
        setSummaryLoading(true);

        try {
            const response = await dashboardApi.getStats();
            const counts =
                response?.data?.counts?.reviews ?? response?.counts?.reviews ?? null;

            const totalCount = counts?.total ?? 0;
            const publishedCount = counts?.published ?? 0;

            let average = null;

            // Only compute an average when every published review is retrievable.
            if (totalCount > 0 && totalCount <= AVERAGE_SAMPLE_LIMIT) {
                const publishedResponse = await reviewsApi.adminList({
                    published: true,
                    page: 1,
                    limit: AVERAGE_SAMPLE_LIMIT,
                });

                const rated = extractList(publishedResponse).filter(
                    (review) => Number(review.rating) >= 1 && Number(review.rating) <= 5,
                );

                if (rated.length > 0) {
                    const sum = rated.reduce((acc, review) => acc + Number(review.rating), 0);
                    average = sum / rated.length;
                }
            }

            setSummary({
                total: totalCount,
                published: publishedCount,
                hidden: Math.max(0, totalCount - publishedCount),
                average,
            });
        } catch {
            setSummary(null);
        } finally {
            setSummaryLoading(false);
        }
    }, []);

    useEffect(() => {
        loadReviews();
    }, [loadReviews]);

    useEffect(() => {
        loadSummary();
    }, [loadSummary]);

    /* ---------------------------- derived ---------------------------- */

    const sortedItems = useMemo(() => {
        const copy = [...items];
        copy.sort((a, b) => {
            const left = new Date(a.created_at).getTime() || 0;
            const right = new Date(b.created_at).getTime() || 0;
            return sort === 'oldest' ? left - right : right - left;
        });
        return copy;
    }, [items, sort]);

    const hasFilters = Boolean(
        search.trim() || visibility !== 'all' || rating !== 'all' || source !== 'all',
    );

    function clearFilters() {
        setSearch('');
        setVisibility('all');
        setRating('all');
        setSource('all');
        setPage(1);
    }

    /* ---------------------------- actions ---------------------------- */

    function askModerate(review, action) {
        setPending({ review, action });
    }

    async function handleConfirm() {
        if (!pending || submitting) return;

        setSubmitting(true);

        try {
            if (pending.action === 'delete') {
                await reviewsApi.remove(pending.review.id);
                setToast({ type: 'success', message: 'Review deleted.' });
            } else {
                const shouldPublish = pending.action === 'publish';
                await reviewsApi.update(pending.review.id, { is_published: shouldPublish });
                setToast({
                    type: 'success',
                    message: shouldPublish
                        ? 'Review published to the website.'
                        : 'Review hidden from the website.',
                });
            }

            setPending(null);

            // If the last item on a later page was removed, step back one page.
            if (page > 1 && items.length === 1) {
                setPage(page - 1);
            } else {
                await loadReviews();
            }

            await loadSummary();
        } catch (err) {
            setToast({ type: 'error', message: err?.message || 'Something went wrong.' });
        } finally {
            setSubmitting(false);
        }
    }

    function dialogProps() {
        if (!pending) {
            return { title: '', message: '', confirmLabel: 'Confirm', tone: 'default' };
        }

        if (pending.action === 'hide') {
            return {
                title: 'Hide this review?',
                message:
                    'This review will no longer be visible to visitors on the public website. It will remain available in the admin panel.',
                confirmLabel: 'Hide review',
                tone: 'default',
            };
        }

        if (pending.action === 'publish') {
            return {
                title: 'Publish this review?',
                message: 'This review will become visible on the public website.',
                confirmLabel: 'Publish review',
                tone: 'default',
            };
        }

        return {
            title: 'Delete this review?',
            message: <DeleteMessage review={pending.review} />,
            confirmLabel: 'Delete review',
            tone: 'danger',
        };
    }

    function emptyProps() {
        const clearAction = hasFilters ? (
            <button
                type="button"
                onClick={clearFilters}
                className="h-11 rounded-xl bg-honey px-4 text-[13px] font-extrabold text-ink shadow-[0_2px_0_var(--color-honey-deep)]"
            >
                Clear filters
            </button>
        ) : null;

        if (debouncedSearch || rating !== 'all' || source !== 'all') {
            return {
                title: 'No reviews match',
                description: 'Try a different search, rating or source.',
                action: clearAction,
            };
        }

        if (visibility === 'published') {
            return {
                title: 'No published reviews',
                description: 'Reviews you publish will appear here and on the website.',
                action: clearAction,
            };
        }

        if (visibility === 'hidden') {
            return {
                title: 'No hidden reviews to moderate',
                description: 'Every review is currently visible on the website.',
                action: clearAction,
            };
        }

        return {
            title: 'No customer reviews yet',
            description: 'Reviews left by customers will show up here for moderation.',
            action: null,
        };
    }

    const dialog = dialogProps();
    const empty = emptyProps();

    const summaryCards = [
        {
            key: 'total',
            label: 'Total reviews',
            value: summary ? summary.total : null,
            sub: 'All time',
        },
        {
            key: 'published',
            label: 'Published',
            value: summary ? summary.published : null,
            sub: 'Visible on the website',
        },
        {
            key: 'hidden',
            label: 'Hidden',
            value: summary ? summary.hidden : null,
            sub: 'Waiting in the admin',
        },
        {
            key: 'average',
            label: 'Average rating',
            value: summary ? summary.average : null,
            sub: summary?.average ? 'Across published reviews' : 'Not enough data',
            isAverage: true,
        },
    ];

    return (
        <div>
            <PageHeader
                eyebrow="Feedback"
                title="Reviews"
                description="Moderate customer feedback and choose what appears on the website."
            />

            {/* Summary */}
            <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
                {summaryCards.map((card) => (
                    <div key={card.key} className="rounded-2xl border border-line bg-white p-4">
                        <p className="text-[10.5px] font-extrabold uppercase tracking-[0.1em] text-ink-faint">
                            {card.label}
                        </p>

                        {summaryLoading ? (
                            <div className="mt-2 h-6 w-12 animate-pulse rounded bg-line" />
                        ) : (
                            <p className="mt-1.5 text-[24px] font-bold leading-none tabular-nums text-ink">
                                {card.isAverage
                                    ? card.value != null
                                        ? card.value.toFixed(1)
                                        : '—'
                                    : card.value ?? '—'}
                            </p>
                        )}

                        <p className="mt-1.5 truncate text-[11.5px] text-ink-soft">{card.sub}</p>
                    </div>
                ))}
            </div>

            {/* Filters */}
            <div className="mb-4 flex flex-col gap-2">
                <div className="flex flex-col gap-2 sm:flex-row">
                    <input
                        type="search"
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder="Search by name or review text…"
                        aria-label="Search reviews"
                        className={inputClass}
                    />

                    {hasFilters ? (
                        <button
                            type="button"
                            onClick={clearFilters}
                            className="h-11 shrink-0 rounded-xl border border-line-strong bg-white px-3.5 text-[12.5px] font-bold text-ink transition hover:bg-blush-wash focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-berry"
                        >
                            Clear filters
                        </button>
                    ) : null}
                </div>

                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    <select
                        value={visibility}
                        onChange={(event) => {
                            setVisibility(event.target.value);
                            setPage(1);
                        }}
                        aria-label="Filter by visibility"
                        className={selectClass}
                    >
                        <option value="all">All reviews</option>
                        <option value="published">Published</option>
                        <option value="hidden">Hidden</option>
                    </select>

                    <select
                        value={rating}
                        onChange={(event) => {
                            setRating(event.target.value);
                            setPage(1);
                        }}
                        aria-label="Filter by rating"
                        className={selectClass}
                    >
                        <option value="all">All ratings</option>
                        <option value="5">5 stars</option>
                        <option value="4">4 stars</option>
                        <option value="3">3 stars</option>
                        <option value="2">2 stars</option>
                        <option value="1">1 star</option>
                    </select>

                    <select
                        value={source}
                        onChange={(event) => {
                            setSource(event.target.value);
                            setPage(1);
                        }}
                        aria-label="Filter by source"
                        className={selectClass}
                    >
                        <option value="all">All sources</option>
                        <option value="google">Google</option>
                        <option value="manual">Manual</option>
                    </select>

                    <select
                        value={sort}
                        onChange={(event) => setSort(event.target.value)}
                        aria-label="Sort reviews"
                        className={selectClass}
                    >
                        <option value="newest">Newest first</option>
                        <option value="oldest">Oldest first</option>
                    </select>
                </div>
            </div>

            <Pagination page={page} limit={LIMIT} total={total} onChange={setPage} />

            {error ? <ErrorBanner message={error} onRetry={loadReviews} /> : null}

            {/* List */}
            {loading ? (
                <SkeletonList count={4} />
            ) : sortedItems.length === 0 ? (
                <EmptyState
                    title={empty.title}
                    description={empty.description}
                    action={empty.action}
                />
            ) : (
                <ul className="grid gap-3">
                    {sortedItems.map((review) => {
                        const text = review.review_text ?? '';
                        const isLong = text.length > EXCERPT_LENGTH;
                        const isOpen = Boolean(expanded[review.id]);
                        const shownText = isLong && !isOpen
                            ? `${text.slice(0, EXCERPT_LENGTH).trim()}…`
                            : text;

                        return (
                            <li
                                key={review.id}
                                className="rounded-2xl border border-line bg-white p-4"
                            >
                                <div className="flex flex-wrap items-start justify-between gap-2">
                                    <div className="min-w-0">
                                        <p className="truncate text-[14px] font-bold text-ink">
                                            {review.customer_name || 'Anonymous'}
                                        </p>
                                        <p className="mt-0.5 text-[11.5px] text-ink-faint">
                                            {formatDate(review.created_at)}
                                        </p>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-1.5">
                                        {review.source ? (
                                            <StatusPill
                                                tone={review.source === 'google' ? 'warning' : 'neutral'}
                                            >
                                                {review.source === 'google' ? 'Google' : 'Manual'}
                                            </StatusPill>
                                        ) : null}
                                        <StatusPill
                                            tone={review.is_published ? 'success' : 'neutral'}
                                        >
                                            {review.is_published ? 'Published' : 'Hidden'}
                                        </StatusPill>
                                    </div>
                                </div>

                                <div className="mt-2.5 flex items-center gap-2">
                                    <StarRow rating={review.rating} />
                                    <span className="text-[12px] font-bold tabular-nums text-ink-soft">
                                        {review.rating ? `${review.rating}/5` : 'No rating'}
                                    </span>
                                </div>

                                {text ? (
                                    <div className="mt-2">
                                        <p className="whitespace-pre-line text-[13.5px] leading-relaxed text-ink-soft">
                                            {shownText}
                                        </p>

                                        {isLong ? (
                                            <button
                                                type="button"
                                                aria-expanded={isOpen}
                                                onClick={() =>
                                                    setExpanded((prev) => ({
                                                        ...prev,
                                                        [review.id]: !prev[review.id],
                                                    }))
                                                }
                                                className="mt-1 rounded-md text-[12.5px] font-bold text-berry transition hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-berry"
                                            >
                                                {isOpen ? 'Show less' : 'Show more'}
                                            </button>
                                        ) : null}
                                    </div>
                                ) : (
                                    <p className="mt-2 text-[12.5px] italic text-ink-faint">
                                        No review text.
                                    </p>
                                )}

                                <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                                    <button
                                        type="button"
                                        onClick={() =>
                                            askModerate(
                                                review,
                                                review.is_published ? 'hide' : 'publish',
                                            )
                                        }
                                        className={`h-11 flex-1 rounded-xl border text-[12.5px] font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-berry ${review.is_published
                                                ? 'border-line-strong bg-white text-ink hover:bg-blush-wash'
                                                : 'border-honey-deep bg-honey-soft text-ink hover:brightness-[0.98]'
                                            }`}
                                    >
                                        {review.is_published ? 'Hide' : 'Publish'}
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => askModerate(review, 'delete')}
                                        className="h-11 flex-1 rounded-xl border border-danger-line bg-white text-[12.5px] font-bold text-danger transition hover:bg-danger-bg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-berry"
                                    >
                                        Delete
                                    </button>
                                </div>
                            </li>
                        );
                    })}
                </ul>
            )}

            <ConfirmDialog
                open={Boolean(pending)}
                title={dialog.title}
                message={dialog.message}
                confirmLabel={dialog.confirmLabel}
                tone={dialog.tone}
                isSubmitting={submitting}
                onCancel={() => setPending(null)}
                onConfirm={handleConfirm}
            />

            <StatusToast toast={toast} onDismiss={() => setToast(null)} />
        </div>
    );
}
