import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';

import { useAuth } from '../../features/auth/AuthContext';
import { dashboardApi, healthApi } from '../../services/api';

/* ------------------------------------------------------------------ */
/*  Constants                                                          */
/* ------------------------------------------------------------------ */

const HEALTH_TIMEOUT_MS = 8000;
const STATS_TIMEOUT_MS = 15000;
const HEALTH_REFRESH_MS = 60000;
const DEGRADED_THRESHOLD_MS = 2000;

/* ------------------------------------------------------------------ */
/*  Inline icons                                                       */
/* ------------------------------------------------------------------ */

const stroke = {
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.7,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': 'true',
};

const ICONS = {
    box: (
        <svg width="18" height="18" viewBox="0 0 24 24" {...stroke}>
            <path d="M20.8 8.4 12 3.4 3.2 8.4v7.2L12 20.6l8.8-5V8.4Z" />
            <path d="M3.2 8.4 12 13.4l8.8-5" />
            <path d="M12 13.4v7.2" />
        </svg>
    ),
    tag: (
        <svg width="18" height="18" viewBox="0 0 24 24" {...stroke}>
            <path d="M20.4 13.1 13.1 20.4a2 2 0 0 1-2.8 0L3.6 13.7V4.6h9.1l7.7 7.7a2 2 0 0 1 0 2.8Z" />
            <circle cx="7.9" cy="8.4" r="1.4" />
        </svg>
    ),
    image: (
        <svg width="18" height="18" viewBox="0 0 24 24" {...stroke}>
            <rect x="3.2" y="4.6" width="17.6" height="14.8" rx="2.6" />
            <circle cx="8.7" cy="10" r="1.6" />
            <path d="m4 17.6 4.7-4.3a2 2 0 0 1 2.7 0l3.1 2.9" />
            <path d="m14.6 15.7 1.5-1.3a2 2 0 0 1 2.6 0l1.2 1.1" />
        </svg>
    ),
    star: (
        <svg width="18" height="18" viewBox="0 0 24 24" {...stroke}>
            <path d="m12 3.7 2.5 5 5.5.8-4 3.9.9 5.5-4.9-2.6-4.9 2.6.9-5.5-4-3.9 5.5-.8Z" />
        </svg>
    ),
    megaphone: (
        <svg width="18" height="18" viewBox="0 0 24 24" {...stroke}>
            <path d="M4 9.8v4.4a1.6 1.6 0 0 0 1.6 1.6h1.9l1 3.5a1 1 0 0 0 1 .7h1a1 1 0 0 0 .9-1.3l-.9-2.9" />
            <path d="M7.6 9.8 18.6 4.5v15L7.6 14.2Z" />
            <path d="M21 10.2v3.6" />
        </svg>
    ),
    refresh: (
        <svg width="17" height="17" viewBox="0 0 24 24" {...stroke}>
            <path d="M20 12a8 8 0 1 1-2.4-5.7" />
            <path d="M20.2 4.4v4.2h-4.2" />
        </svg>
    ),
    external: (
        <svg width="16" height="16" viewBox="0 0 24 24" {...stroke}>
            <path d="M14 4.5h5.5V10" />
            <path d="M19.5 4.5 11 13" />
            <path d="M18.5 14.5v3a2.5 2.5 0 0 1-2.5 2.5H6.5A2.5 2.5 0 0 1 4 17.5V8a2.5 2.5 0 0 1 2.5-2.5h3" />
        </svg>
    ),
    arrowRight: (
        <svg width="15" height="15" viewBox="0 0 24 24" {...stroke}>
            <path d="M5 12h13M13 6.5 18.5 12 13 17.5" />
        </svg>
    ),
    server: (
        <svg width="18" height="18" viewBox="0 0 24 24" {...stroke}>
            <rect x="3.4" y="4.2" width="17.2" height="6.4" rx="2" />
            <rect x="3.4" y="13.4" width="17.2" height="6.4" rx="2" />
            <path d="M7 7.4h.01M7 16.6h.01" />
        </svg>
    ),
    database: (
        <svg width="18" height="18" viewBox="0 0 24 24" {...stroke}>
            <ellipse cx="12" cy="6" rx="7.4" ry="2.8" />
            <path d="M4.6 6v12c0 1.55 3.31 2.8 7.4 2.8s7.4-1.25 7.4-2.8V6" />
            <path d="M4.6 12c0 1.55 3.31 2.8 7.4 2.8s7.4-1.25 7.4-2.8" />
        </svg>
    ),
    cloud: (
        <svg width="18" height="18" viewBox="0 0 24 24" {...stroke}>
            <path d="M7.5 18.5h9a4 4 0 0 0 .4-8 5.5 5.5 0 0 0-10.7-1.1A4.6 4.6 0 0 0 7.5 18.5Z" />
        </svg>
    ),
};

/* ------------------------------------------------------------------ */
/*  Static configuration                                               */
/* ------------------------------------------------------------------ */

const STAT_CARDS = [
    {
        key: 'products',
        label: 'Total Products',
        to: '/admin/products',
        icon: 'box',
        value: (c) => c.products?.total ?? 0,
        sub: (c) => `${c.products?.active ?? 0} active · ${c.products?.available ?? 0} available`,
    },
    {
        key: 'categories',
        label: 'Total Categories',
        to: '/admin/categories',
        icon: 'tag',
        value: (c) => c.categories?.total ?? 0,
        sub: (c) => `${c.categories?.active ?? 0} active`,
    },
    {
        key: 'gallery',
        label: 'Gallery Images',
        to: '/admin/gallery',
        icon: 'image',
        value: (c) => c.gallery_images?.total ?? 0,
        sub: (c) => `${c.gallery_images?.active ?? 0} active`,
    },
    {
        key: 'reviews',
        label: 'Total Reviews',
        to: '/admin/reviews',
        icon: 'star',
        value: (c) => c.reviews?.total ?? 0,
        sub: (c) => `${c.reviews?.published ?? 0} published`,
    },
    {
        key: 'announcements',
        label: 'Active Announcements',
        to: '/admin/announcements',
        icon: 'megaphone',
        value: (c) => c.announcements?.active ?? 0,
        sub: (c) => `${c.announcements?.live ?? 0} live now · ${c.announcements?.total ?? 0} total`,
        wide: true,
    },
];

const QUICK_ACTIONS = [
    { label: 'Add Product', to: '/admin/products', icon: 'box' },
    { label: 'Add Category', to: '/admin/categories', icon: 'tag' },
    { label: 'Add Announcement', to: '/admin/announcements', icon: 'megaphone' },
    { label: 'Upload Gallery Image', to: '/admin/gallery', icon: 'image' },
    { label: 'Manage Reviews', to: '/admin/reviews', icon: 'star' },
];

const RECENT_TABS = [
    { id: 'products', label: 'Products', to: '/admin/products' },
    { id: 'announcements', label: 'Announcements', to: '/admin/announcements' },
    { id: 'reviews', label: 'Reviews', to: '/admin/reviews' },
];

const STATUS_STYLES = {
    online: { chip: 'border-emerald-200 bg-emerald-50 text-emerald-700', dot: 'bg-emerald-500' },
    connected: { chip: 'border-emerald-200 bg-emerald-50 text-emerald-700', dot: 'bg-emerald-500' },
    degraded: { chip: 'border-amber-200 bg-amber-50 text-amber-800', dot: 'bg-amber-500' },
    offline: { chip: 'border-danger-line bg-danger-bg text-danger', dot: 'bg-danger' },
    disconnected: { chip: 'border-danger-line bg-danger-bg text-danger', dot: 'bg-danger' },
    unavailable: { chip: 'border-line-strong bg-stone-100 text-ink-soft', dot: 'bg-ink-faint' },
    checking: { chip: 'border-line-strong bg-stone-100 text-ink-soft', dot: 'bg-ink-faint animate-pulse' },
};

/* ------------------------------------------------------------------ */
/*  Helpers                                                            */
/* ------------------------------------------------------------------ */

/** Runs a promise and returns its settled shape plus how long it took. */
async function timeRequest(promise) {
    const startedAt = performance.now();

    try {
        const value = await promise;
        return { ok: true, value, ms: Math.round(performance.now() - startedAt) };
    } catch (error) {
        return { ok: false, error, ms: Math.round(performance.now() - startedAt) };
    }
}

function formatRelativeTime(value) {
    if (!value) return '—';

    const then = new Date(value).getTime();
    if (Number.isNaN(then)) return '—';

    const seconds = Math.round((Date.now() - then) / 1000);

    if (seconds < 45) return 'just now';
    if (seconds < 3600) return `${Math.round(seconds / 60)} min ago`;
    if (seconds < 86400) return `${Math.round(seconds / 3600)} hr ago`;
    if (seconds < 604800) return `${Math.round(seconds / 86400)} d ago`;

    return new Date(then).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
}

function announcementStatus(item) {
    if (!item?.is_active) return 'Inactive';

    const now = Date.now();
    const startsAt = item.start_at ? new Date(item.start_at).getTime() : null;
    const endsAt = item.expires_at ? new Date(item.expires_at).getTime() : null;

    if (startsAt && startsAt > now) return 'Scheduled';
    if (endsAt && endsAt < now) return 'Expired';

    return 'Live';
}

/** Maps a settled backend result to one of the four UI states. */
function classifyBackend(result) {
    if (!result?.ok) {
        const error = result?.error;

        if (error?.name === 'AbortError') {
            return { tone: 'unavailable', detail: 'Timed out after 8s' };
        }

        if (error?.status === 0) {
            return { tone: 'offline', detail: 'Network unreachable' };
        }

        return { tone: 'offline', detail: `HTTP ${error?.status ?? 'error'}` };
    }

    if (result.ms > DEGRADED_THRESHOLD_MS) {
        return { tone: 'degraded', detail: '200 OK · slow response' };
    }

    return { tone: 'online', detail: '200 OK' };
}

/** The database is only "connected" when its own endpoint succeeds. */
function classifyDatabase(result) {
    if (!result?.ok) {
        const error = result?.error;

        if (error?.name === 'AbortError') {
            return { tone: 'unavailable', detail: 'Timed out after 8s' };
        }

        if (error?.status === 503) {
            return { tone: 'disconnected', detail: 'HTTP 503 · connection failed' };
        }

        if (error?.status === 0) {
            return { tone: 'unavailable', detail: 'API unreachable' };
        }

        return { tone: 'disconnected', detail: `HTTP ${error?.status ?? 'error'}` };
    }

    return { tone: 'connected', detail: '200 OK' };
}

function classifyCloudinary(result) {
    if (!result?.ok) {
        const error = result?.error;

        if (error?.name === 'AbortError') {
            return { tone: 'unavailable', detail: 'Timed out after 8s' };
        }

        if (error?.status === 0) {
            return { tone: 'unavailable', detail: 'API unreachable' };
        }

        if (error?.status === 503) {
            return { tone: 'disconnected', detail: 'Cloudinary connection failed' };
        }

        return { tone: 'disconnected', detail: `HTTP ${error?.status ?? 'error'}` };
    }

    if (result.ms > DEGRADED_THRESHOLD_MS) {
        return { tone: 'degraded', detail: 'Connected · slow response' };
    }

    return { tone: 'connected', detail: 'Connected' };
}

/* ------------------------------------------------------------------ */
/*  Small presentational pieces                                        */
/* ------------------------------------------------------------------ */

function StatusChip({ tone, label }) {
    const styles = STATUS_STYLES[tone] ?? STATUS_STYLES.checking;

    return (
        <span
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10.5px] font-extrabold uppercase tracking-[0.07em] ${styles.chip}`}
        >
            <span className={`h-1.5 w-1.5 rounded-full ${styles.dot}`} aria-hidden="true" />
            {label}
        </span>
    );
}

function SectionHeading({ id, children }) {
    return (
        <div className="mb-3 flex items-center justify-between gap-3">
            <h2 id={id} className="text-[15px] font-bold tracking-[-0.01em] text-ink">
                {children}
            </h2>
        </div>
    );
}

function EmptyRow({ label }) {
    return (
        <div className="rounded-xl border border-dashed border-line-strong bg-cream/60 px-4 py-8 text-center">
            <p className="text-[13.5px] font-semibold text-ink-soft">No {label} yet</p>
            <p className="mt-1 text-[12.5px] text-ink-faint">
                Anything you add will show up here.
            </p>
        </div>
    );
}

/* ------------------------------------------------------------------ */
/*  Page                                                               */
/* ------------------------------------------------------------------ */

export default function DashboardPage() {
    const { admin } = useAuth();

    const [stats, setStats] = useState(null);
    const [statsStatus, setStatsStatus] = useState('loading');
    const [statsError, setStatsError] = useState('');

    const [health, setHealth] = useState({
        backend: { tone: 'checking', ms: null, detail: '', checkedAt: null, lastSuccessAt: null },
        database: { tone: 'checking', ms: null, detail: '', checkedAt: null, lastSuccessAt: null },
        cloudinary: { tone: 'checking', ms: null, detail: '', checkedAt: null, lastSuccessAt: null },
    });

    const [activeTab, setActiveTab] = useState('products');

    const statsRunRef = useRef(0);
    const healthRunRef = useRef(0);
    const statsAbortRef = useRef(null);
    const healthAbortRef = useRef(null);
    const tabRefs = useRef([]);

    const counts = stats?.counts ?? {};
    const recent = stats?.recent ?? {};

    /* ----------------------------- stats ----------------------------- */

    const loadStats = useCallback(async () => {
        const runId = ++statsRunRef.current;

        statsAbortRef.current?.abort();
        const controller = new AbortController();
        statsAbortRef.current = controller;

        const timer = window.setTimeout(() => controller.abort(), STATS_TIMEOUT_MS);

        setStatsStatus('loading');
        setStatsError('');

        try {
            const response = await dashboardApi.getStats({ signal: controller.signal });

            if (runId !== statsRunRef.current) return;

            setStats(response?.data ?? response ?? null);
            setStatsStatus('ready');
        } catch (error) {
            if (runId !== statsRunRef.current) return;

            const message =
                error?.name === 'AbortError'
                    ? 'Loading your statistics took too long.'
                    : error?.status === 0
                        ? 'Connection error. Please check your internet connection.'
                        : 'We could not load your store statistics.';

            setStatsError(message);
            setStatsStatus('error');
        } finally {
            window.clearTimeout(timer);
        }
    }, []);

    /* ---------------------------- health ----------------------------- */

    const runHealthChecks = useCallback(async () => {
        const runId = ++healthRunRef.current;

        healthAbortRef.current?.abort();
        const controller = new AbortController();
        healthAbortRef.current = controller;

        const timer = window.setTimeout(() => controller.abort(), HEALTH_TIMEOUT_MS);

        setHealth((previous) => ({
            backend: { ...previous.backend, tone: 'checking', detail: '' },
            database: { ...previous.database, tone: 'checking', detail: '' },
            cloudinary: { ...previous.cloudinary, tone: 'checking', detail: '' },
        }));

        const [backendResult, databaseResult, cloudinaryResult] = await Promise.allSettled([
            timeRequest(healthApi.check({ signal: controller.signal })),
            timeRequest(healthApi.checkDb({ signal: controller.signal })),
            timeRequest(healthApi.checkCloudinary({ signal: controller.signal })),
        ]);

        window.clearTimeout(timer);

        if (runId !== healthRunRef.current) return;

        const backendSettled = backendResult.status === 'fulfilled' ? backendResult.value : null;
        const databaseSettled =
            databaseResult.status === 'fulfilled' ? databaseResult.value : null;
        const cloudinarySettled =
            cloudinaryResult.status === 'fulfilled' ? cloudinaryResult.value : null;

        const backend = classifyBackend(backendSettled);
        const database = classifyDatabase(databaseSettled);
        const cloudinary = classifyCloudinary(cloudinarySettled);

        const checkedAt = new Date().toISOString();

        setHealth((previous) => ({
            backend: {
                tone: backend.tone,
                ms: backendSettled?.ms ?? null,
                detail: backend.detail,
                checkedAt,
                lastSuccessAt:
                    backend.tone === 'online' || backend.tone === 'degraded'
                        ? checkedAt
                        : previous.backend.lastSuccessAt,
            },
            database: {
                tone: database.tone,
                ms: databaseSettled?.ms ?? null,
                detail: database.detail,
                checkedAt,
                lastSuccessAt:
                    database.tone === 'connected' ? checkedAt : previous.database.lastSuccessAt,
            },
            cloudinary: {
                tone: cloudinary.tone,
                ms: cloudinarySettled?.ms ?? null,
                detail: cloudinary.detail,
                checkedAt,
                lastSuccessAt:
                    cloudinary.tone === 'connected' || cloudinary.tone === 'degraded'
                        ? checkedAt
                        : previous.cloudinary.lastSuccessAt,
            },
        }));
    }, []);

    /* ------------------------- lifecycle ----------------------------- */

    useEffect(() => {
        loadStats();
        runHealthChecks();
    }, [loadStats, runHealthChecks]);

    useEffect(() => {
        const intervalId = window.setInterval(() => {
            if (document.visibilityState === 'visible') runHealthChecks();
        }, HEALTH_REFRESH_MS);

        return () => window.clearInterval(intervalId);
    }, [runHealthChecks]);

    useEffect(
        () => () => {
            statsAbortRef.current?.abort();
            healthAbortRef.current?.abort();
        },
        [],
    );

    /* ------------------------------ tabs ----------------------------- */

    const handleTabKeyDown = (event) => {
        const index = RECENT_TABS.findIndex((tab) => tab.id === activeTab);
        let nextIndex = null;

        if (event.key === 'ArrowRight') nextIndex = (index + 1) % RECENT_TABS.length;
        else if (event.key === 'ArrowLeft')
            nextIndex = (index - 1 + RECENT_TABS.length) % RECENT_TABS.length;
        else if (event.key === 'Home') nextIndex = 0;
        else if (event.key === 'End') nextIndex = RECENT_TABS.length - 1;

        if (nextIndex === null) return;

        event.preventDefault();
        setActiveTab(RECENT_TABS[nextIndex].id);
        tabRefs.current[nextIndex]?.focus();
    };

    const activeTabMeta = RECENT_TABS.find((tab) => tab.id === activeTab) ?? RECENT_TABS[0];

    const isRefreshing = statsStatus === 'loading';
    const isCheckingHealth =
        health.backend.tone === 'checking' ||
        health.database.tone === 'checking' ||
        health.cloudinary.tone === 'checking';

    const lastCheckedLabel = useMemo(() => {
        const stamp =
            health.backend.checkedAt ?? health.database.checkedAt ?? health.cloudinary.checkedAt;
        return stamp ? formatRelativeTime(stamp) : 'never';
    }, [health.backend.checkedAt, health.database.checkedAt, health.cloudinary.checkedAt]);

    /* ----------------------------- render ---------------------------- */

    const renderRecentBody = () => {
        if (statsStatus === 'loading' && !stats) {
            return (
                <ul className="divide-y divide-line">
                    {[0, 1, 2].map((row) => (
                        <li key={row} className="flex items-center justify-between gap-3 px-4 py-3.5">
                            <div className="min-w-0 flex-1">
                                <div className="h-3 w-2/5 animate-pulse rounded bg-line" />
                                <div className="mt-2 h-2.5 w-1/4 animate-pulse rounded bg-line/70" />
                            </div>
                            <div className="h-5 w-16 animate-pulse rounded-full bg-line/70" />
                        </li>
                    ))}
                </ul>
            );
        }

        if (statsStatus === 'error' && !stats) {
            return (
                <div className="px-4 py-8 text-center">
                    <p className="text-[13.5px] font-semibold text-ink-soft">
                        Recent items could not be loaded.
                    </p>
                    <p className="mt-1 text-[12.5px] text-ink-faint">
                        Use Retry above to try again.
                    </p>
                </div>
            );
        }

        if (activeTab === 'products') {
            const items = recent.products ?? [];
            if (items.length === 0) return <EmptyRow label="products" />;

            return (
                <ul className="divide-y divide-line">
                    {items.map((item) => (
                        <li
                            key={item.id}
                            className="flex items-center justify-between gap-3 px-4 py-3.5"
                        >
                            <div className="min-w-0">
                                <p className="truncate text-[13.5px] font-semibold text-ink">
                                    {item.name}
                                </p>
                                <p className="mt-0.5 truncate text-[11.5px] text-ink-faint">
                                    {item.price_tag || item.price || 'No price'} ·{' '}
                                    {formatRelativeTime(item.created_at)}
                                </p>
                            </div>
                            <StatusChip
                                tone={item.is_active ? 'online' : 'unavailable'}
                                label={item.is_active ? 'Active' : 'Hidden'}
                            />
                        </li>
                    ))}
                </ul>
            );
        }

        if (activeTab === 'announcements') {
            const items = recent.announcements ?? [];
            if (items.length === 0) return <EmptyRow label="announcements" />;

            return (
                <ul className="divide-y divide-line">
                    {items.map((item) => {
                        const status = announcementStatus(item);
                        const tone =
                            status === 'Live'
                                ? 'online'
                                : status === 'Scheduled'
                                    ? 'degraded'
                                    : 'unavailable';

                        return (
                            <li
                                key={item.id}
                                className="flex items-center justify-between gap-3 px-4 py-3.5"
                            >
                                <div className="min-w-0">
                                    <p className="truncate text-[13.5px] font-semibold text-ink">
                                        {item.title}
                                    </p>
                                    <p className="mt-0.5 truncate text-[11.5px] text-ink-faint">
                                        {formatRelativeTime(item.created_at)}
                                    </p>
                                </div>
                                <StatusChip tone={tone} label={status} />
                            </li>
                        );
                    })}
                </ul>
            );
        }

        const items = recent.reviews ?? [];
        if (items.length === 0) return <EmptyRow label="reviews" />;

        return (
            <ul className="divide-y divide-line">
                {items.map((item) => (
                    <li key={item.id} className="flex items-center justify-between gap-3 px-4 py-3.5">
                        <div className="min-w-0">
                            <p className="truncate text-[13.5px] font-semibold text-ink">
                                {item.customer_name || 'Anonymous'}
                            </p>
                            <p className="mt-0.5 truncate text-[11.5px] text-ink-faint">
                                {item.rating ? `${item.rating}/5` : 'No rating'}
                                {item.source ? ` · ${item.source}` : ''} ·{' '}
                                {formatRelativeTime(item.created_at)}
                            </p>
                        </div>
                        <StatusChip
                            tone={item.is_published ? 'online' : 'unavailable'}
                            label={item.is_published ? 'Published' : 'Draft'}
                        />
                    </li>
                ))}
            </ul>
        );
    };

    return (
        <div className="flex flex-col gap-6 md:gap-7">
            {/* ============ 1. Welcome header ============ */}
            <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div className="min-w-0">
                    <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-berry">
                        Overview
                    </p>
                    <h1 className="mt-1.5 text-2xl font-bold leading-tight tracking-[-0.02em] text-ink md:text-[28px]">
                        Welcome back, {admin?.name || 'Admin'}
                    </h1>
                    <p className="mt-1 text-[13.5px] leading-relaxed text-ink-soft">
                        A quick overview of what&rsquo;s happening with Frosty Pearls.
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <button
                        type="button"
                        onClick={() => {
                            loadStats();
                            runHealthChecks();
                        }}
                        disabled={isRefreshing}
                        className="inline-flex h-11 items-center gap-2 rounded-xl border border-line-strong bg-white px-3.5 text-[13px] font-bold text-ink transition hover:border-berry/40 hover:bg-blush-wash hover:text-berry focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-berry disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        <span className={isRefreshing ? 'animate-spin' : ''}>{ICONS.refresh}</span>
                        Refresh
                    </button>

                    <a
                        href="/"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-11 items-center gap-2 rounded-xl bg-honey px-4 text-[13px] font-extrabold text-ink shadow-[0_2px_0_var(--color-honey-deep)] transition hover:brightness-[1.03] active:translate-y-[1px] active:shadow-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-berry"
                    >
                        Visit Website
                        {ICONS.external}
                    </a>
                </div>
            </header>

            {/* ============ 2. Statistics ============ */}
            <section aria-labelledby="stats-heading">
                <SectionHeading id="stats-heading">Store at a glance</SectionHeading>

                {statsStatus === 'error' ? (
                    <div
                        role="alert"
                        className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger-line bg-danger-bg px-4 py-3"
                    >
                        <p className="text-[13px] font-semibold text-danger">{statsError}</p>
                        <button
                            type="button"
                            onClick={loadStats}
                            className="h-9 shrink-0 rounded-lg border border-danger-line bg-white px-3 text-[12.5px] font-bold text-danger transition hover:bg-danger-bg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-berry"
                        >
                            Retry
                        </button>
                    </div>
                ) : null}

                <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">
                    {STAT_CARDS.map((card) => {
                        const wide = card.wide ? 'col-span-2 lg:col-span-1' : '';

                        if (statsStatus === 'loading' && !stats) {
                            return (
                                <div
                                    key={card.key}
                                    className={`rounded-2xl border border-line bg-white p-4 ${wide}`}
                                >
                                    <div className="h-9 w-9 animate-pulse rounded-xl bg-line" />
                                    <div className="mt-4 h-2.5 w-3/5 animate-pulse rounded bg-line" />
                                    <div className="mt-2 h-6 w-2/5 animate-pulse rounded bg-line" />
                                    <div className="mt-2 h-2.5 w-4/5 animate-pulse rounded bg-line/70" />
                                </div>
                            );
                        }

                        return (
                            <Link
                                key={card.key}
                                to={card.to}
                                className={`group flex flex-col rounded-2xl border border-line bg-white p-4 transition hover:border-line-strong hover:shadow-[0_6px_20px_-14px_rgba(31,41,55,0.45)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-berry ${wide}`}
                            >
                                <div className="flex items-start justify-between gap-2">
                                    <span className="grid h-9 w-9 place-items-center rounded-xl bg-honey-soft text-ink">
                                        {ICONS[card.icon]}
                                    </span>
                                    <span className="text-ink-faint opacity-0 transition group-hover:opacity-100">
                                        {ICONS.arrowRight}
                                    </span>
                                </div>

                                <p className="mt-3.5 text-[10.5px] font-extrabold uppercase tracking-[0.1em] text-ink-faint">
                                    {card.label}
                                </p>
                                <p className="mt-1 text-[26px] font-bold leading-none tabular-nums text-ink">
                                    {stats ? card.value(counts) : '—'}
                                </p>
                                <p className="mt-1.5 truncate text-[11.5px] text-ink-soft">
                                    {stats ? card.sub(counts) : '—'}
                                </p>
                            </Link>
                        );
                    })}
                </div>
            </section>

            {/* ============ 3. Quick actions ============ */}
            <section aria-labelledby="actions-heading">
                <SectionHeading id="actions-heading">Quick actions</SectionHeading>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                    {QUICK_ACTIONS.map((action, index) => (
                        <Link
                            key={action.label}
                            to={action.to}
                            className={`flex min-h-[74px] flex-col justify-between gap-2 rounded-xl border border-line bg-white p-3.5 transition hover:border-honey-deep hover:bg-honey-soft/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-berry ${index === QUICK_ACTIONS.length - 1 ? 'col-span-2 sm:col-span-1' : ''
                                }`}
                        >
                            <span className="grid h-8 w-8 place-items-center rounded-lg bg-blush text-berry">
                                {ICONS[action.icon]}
                            </span>
                            <span className="text-[12.5px] font-bold leading-tight text-ink">
                                {action.label}
                            </span>
                        </Link>
                    ))}
                </div>
            </section>

            {/* ============ 4. System health ============ */}
            <section aria-labelledby="health-heading">
                <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
                    <div>
                        <h2 id="health-heading" className="text-[15px] font-bold text-ink">
                            System health
                        </h2>
                        <p className="mt-0.5 text-[12px] text-ink-faint">
                            Last checked {lastCheckedLabel}
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={runHealthChecks}
                        disabled={isCheckingHealth}
                        className="inline-flex h-9 items-center gap-2 rounded-lg border border-line-strong bg-white px-3 text-[12.5px] font-bold text-ink transition hover:border-berry/40 hover:bg-blush-wash hover:text-berry focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-berry disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        <span className={isCheckingHealth ? 'animate-spin' : ''}>
                            {ICONS.refresh}
                        </span>
                        Refresh status
                    </button>
                </div>

                <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                    {/* Backend */}
                    <div className="rounded-2xl border border-line bg-white p-4">
                        <div className="flex items-start justify-between gap-3">
                            <div className="flex min-w-0 items-center gap-2.5">
                                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-cream text-ink">
                                    {ICONS.server}
                                </span>
                                <div className="min-w-0">
                                    <p className="truncate text-[13.5px] font-bold text-ink">
                                        Backend API
                                    </p>
                                    <p className="truncate text-[11.5px] text-ink-faint">
                                        GET /api/health
                                    </p>
                                </div>
                            </div>

                            <StatusChip
                                tone={health.backend.tone}
                                label={
                                    health.backend.tone === 'checking'
                                        ? 'Checking'
                                        : health.backend.tone === 'online'
                                            ? 'Online'
                                            : health.backend.tone === 'degraded'
                                                ? 'Degraded'
                                                : health.backend.tone === 'offline'
                                                    ? 'Offline'
                                                    : 'Unavailable'
                                }
                            />
                        </div>

                        <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-line pt-3">
                            <div>
                                <dt className="text-[10.5px] font-extrabold uppercase tracking-[0.09em] text-ink-faint">
                                    Response
                                </dt>
                                <dd className="mt-0.5 text-[13px] font-semibold tabular-nums text-ink">
                                    {health.backend.ms !== null ? `${health.backend.ms} ms` : '—'}
                                </dd>
                            </div>
                            <div>
                                <dt className="text-[10.5px] font-extrabold uppercase tracking-[0.09em] text-ink-faint">
                                    Last success
                                </dt>
                                <dd className="mt-0.5 text-[13px] font-semibold text-ink">
                                    {formatRelativeTime(health.backend.lastSuccessAt)}
                                </dd>
                            </div>
                        </dl>

                        {health.backend.detail ? (
                            <p className="mt-3 truncate text-[11.5px] text-ink-faint">
                                {health.backend.detail}
                            </p>
                        ) : null}
                    </div>

                    {/* Database */}
                    <div className="rounded-2xl border border-line bg-white p-4">
                        <div className="flex items-start justify-between gap-3">
                            <div className="flex min-w-0 items-center gap-2.5">
                                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-cream text-ink">
                                    {ICONS.database}
                                </span>
                                <div className="min-w-0">
                                    <p className="truncate text-[13.5px] font-bold text-ink">
                                        Database
                                    </p>
                                    <p className="truncate text-[11.5px] text-ink-faint">
                                        Neon PostgreSQL
                                    </p>
                                </div>
                            </div>

                            <StatusChip
                                tone={health.database.tone}
                                label={
                                    health.database.tone === 'checking'
                                        ? 'Checking'
                                        : health.database.tone === 'connected'
                                            ? 'Connected'
                                            : health.database.tone === 'disconnected'
                                                ? 'Disconnected'
                                                : 'Unavailable'
                                }
                            />
                        </div>

                        <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-line pt-3">
                            <div>
                                <dt className="text-[10.5px] font-extrabold uppercase tracking-[0.09em] text-ink-faint">
                                    Response
                                </dt>
                                <dd className="mt-0.5 text-[13px] font-semibold tabular-nums text-ink">
                                    {health.database.ms !== null ? `${health.database.ms} ms` : '—'}
                                </dd>
                            </div>
                            <div>
                                <dt className="text-[10.5px] font-extrabold uppercase tracking-[0.09em] text-ink-faint">
                                    Last success
                                </dt>
                                <dd className="mt-0.5 text-[13px] font-semibold text-ink">
                                    {formatRelativeTime(health.database.lastSuccessAt)}
                                </dd>
                            </div>
                        </dl>

                        {health.database.detail ? (
                            <p className="mt-3 truncate text-[11.5px] text-ink-faint">
                                {health.database.detail}
                            </p>
                        ) : null}
                    </div>

                    {/* Cloudinary */}
                    <div className="rounded-2xl border border-line bg-white p-4">
                        <div className="flex items-start justify-between gap-3">
                            <div className="flex min-w-0 items-center gap-2.5">
                                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-cream text-ink">
                                    {ICONS.cloud}
                                </span>
                                <div className="min-w-0">
                                    <p className="truncate text-[13.5px] font-bold text-ink">
                                        Cloudinary
                                    </p>
                                    <p className="truncate text-[11.5px] text-ink-faint">
                                        Media storage
                                    </p>
                                </div>
                            </div>

                            <StatusChip
                                tone={health.cloudinary.tone}
                                label={
                                    health.cloudinary.tone === 'checking'
                                        ? 'Checking'
                                        : health.cloudinary.tone === 'connected'
                                            ? 'Connected'
                                            : health.cloudinary.tone === 'degraded'
                                                ? 'Slow'
                                                : health.cloudinary.tone === 'disconnected'
                                                    ? 'Disconnected'
                                                    : 'Unavailable'
                                }
                            />
                        </div>

                        <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-line pt-3">
                            <div>
                                <dt className="text-[10.5px] font-extrabold uppercase tracking-[0.09em] text-ink-faint">
                                    Response
                                </dt>
                                <dd className="mt-0.5 text-[13px] font-semibold tabular-nums text-ink">
                                    {health.cloudinary.ms !== null ? `${health.cloudinary.ms} ms` : '—'}
                                </dd>
                            </div>
                            <div>
                                <dt className="text-[10.5px] font-extrabold uppercase tracking-[0.09em] text-ink-faint">
                                    Last success
                                </dt>
                                <dd className="mt-0.5 text-[13px] font-semibold text-ink">
                                    {formatRelativeTime(health.cloudinary.lastSuccessAt)}
                                </dd>
                            </div>
                        </dl>

                        {health.cloudinary.detail ? (
                            <p className="mt-3 truncate text-[11.5px] text-ink-faint">
                                {health.cloudinary.detail}
                            </p>
                        ) : null}
                    </div>
                </div>
            </section>

            {/* ============ 5. Recent content ============ */}
            <section aria-labelledby="recent-heading">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                    <h2 id="recent-heading" className="text-[15px] font-bold text-ink">
                        Recent updates
                    </h2>

                    <Link
                        to={activeTabMeta.to}
                        className="inline-flex items-center gap-1.5 rounded-lg px-1 text-[12.5px] font-bold text-berry transition hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-berry"
                    >
                        View all
                        {ICONS.arrowRight}
                    </Link>
                </div>

                <div className="overflow-hidden rounded-2xl border border-line bg-white">
                    <div
                        role="tablist"
                        aria-label="Recent content"
                        className="flex gap-1 overflow-x-auto border-b border-line bg-cream/60 px-2 py-2"
                    >
                        {RECENT_TABS.map((tab, index) => {
                            const isActive = tab.id === activeTab;

                            return (
                                <button
                                    key={tab.id}
                                    type="button"
                                    role="tab"
                                    id={`recent-tab-${tab.id}`}
                                    aria-selected={isActive}
                                    aria-controls="recent-panel"
                                    tabIndex={isActive ? 0 : -1}
                                    ref={(node) => {
                                        tabRefs.current[index] = node;
                                    }}
                                    onClick={() => setActiveTab(tab.id)}
                                    onKeyDown={handleTabKeyDown}
                                    className={`h-9 shrink-0 rounded-lg px-3 text-[12.5px] font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-berry ${isActive
                                            ? 'bg-honey-soft text-ink shadow-[inset_0_0_0_1px_var(--color-honey-deep)]'
                                            : 'text-ink-soft hover:bg-blush-wash hover:text-ink'
                                        }`}
                                >
                                    {tab.label}
                                </button>
                            );
                        })}
                    </div>

                    <div
                        role="tabpanel"
                        id="recent-panel"
                        aria-labelledby={`recent-tab-${activeTab}`}
                        tabIndex={0}
                        className="focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-berry"
                    >
                        {renderRecentBody()}
                    </div>
                </div>
            </section>
        </div>
    );
}
