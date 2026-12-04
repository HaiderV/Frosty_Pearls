export const inputClass =
    'h-11 w-full rounded-xl border border-line-strong bg-white px-3 text-[13.5px] font-medium text-ink outline-none transition placeholder:font-normal placeholder:text-ink-faint focus:border-honey-deep focus:ring-4 focus:ring-honey/30';

export const selectClass = `${inputClass} pr-10 admin-select`;

export const textareaClass =
    'min-h-[96px] w-full rounded-xl border border-line-strong bg-white px-3 py-2.5 text-[13.5px] font-medium text-ink outline-none transition placeholder:font-normal placeholder:text-ink-faint focus:border-honey-deep focus:ring-4 focus:ring-honey/30';

export const labelClass = 'mb-1.5 block text-[12.5px] font-bold text-ink';

export function Field({ label, htmlFor, hint, error, children }) {
    return (
        <div>
            {label ? (
                <label htmlFor={htmlFor} className={labelClass}>
                    {label}
                </label>
            ) : null}
            {children}
            {error ? (
                <p className="mt-1 text-[12px] font-semibold text-danger" role="alert">
                    {error}
                </p>
            ) : hint ? (
                <p className="mt-1 text-[11.5px] text-ink-faint">{hint}</p>
            ) : null}
        </div>
    );
}

export function PageHeader({ eyebrow, title, description, actions }) {
    return (
        <header className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="min-w-0">
                {eyebrow ? (
                    <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-berry">
                        {eyebrow}
                    </p>
                ) : null}
                <h1 className="mt-1 text-xl font-bold leading-tight tracking-[-0.02em] text-ink md:text-2xl">
                    {title}
                </h1>
                {description ? (
                    <p className="mt-1 text-[13px] leading-relaxed text-ink-soft">{description}</p>
                ) : null}
            </div>
            {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
        </header>
    );
}

export function ErrorBanner({ message, onRetry }) {
    return (
        <div
            role="alert"
            className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger-line bg-danger-bg px-4 py-3"
        >
            <p className="text-[13px] font-semibold text-danger">{message}</p>
            {onRetry ? (
                <button
                    type="button"
                    onClick={onRetry}
                    className="h-9 shrink-0 rounded-lg border border-danger-line bg-white px-3 text-[12.5px] font-bold text-danger transition hover:bg-danger-bg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-berry"
                >
                    Retry
                </button>
            ) : null}
        </div>
    );
}

export function SkeletonList({ count = 4 }) {
    return (
        <ul className="grid gap-3">
            {Array.from({ length: count }).map((_, index) => (
                <li
                    key={index}
                    className="flex items-center gap-3 rounded-2xl border border-line bg-white p-3.5"
                >
                    <div className="h-14 w-14 shrink-0 animate-pulse rounded-xl bg-line" />
                    <div className="min-w-0 flex-1">
                        <div className="h-3 w-2/5 animate-pulse rounded bg-line" />
                        <div className="mt-2 h-2.5 w-3/5 animate-pulse rounded bg-line/70" />
                    </div>
                    <div className="h-8 w-16 animate-pulse rounded-lg bg-line/70" />
                </li>
            ))}
        </ul>
    );
}

export function SkeletonGrid({ count = 8 }) {
    return (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: count }).map((_, index) => (
                <div key={index} className="overflow-hidden rounded-2xl border border-line bg-white">
                    <div className="aspect-[4/3] animate-pulse bg-line" />
                    <div className="p-3.5">
                        <div className="h-3 w-3/5 animate-pulse rounded bg-line" />
                        <div className="mt-2 h-2.5 w-2/5 animate-pulse rounded bg-line/70" />
                    </div>
                </div>
            ))}
        </div>
    );
}

export function EmptyState({ title, description, action }) {
    return (
        <div className="rounded-2xl border border-dashed border-line-strong bg-white px-5 py-12 text-center">
            <p className="text-[14px] font-bold text-ink">{title}</p>
            {description ? (
                <p className="mx-auto mt-1.5 max-w-sm text-[13px] leading-relaxed text-ink-soft">
                    {description}
                </p>
            ) : null}
            {action ? <div className="mt-4 flex justify-center">{action}</div> : null}
        </div>
    );
}

export function Pagination({ page, limit, total, onChange }) {
    if (!total || total <= limit) return null;

    const from = (page - 1) * limit + 1;
    const to = Math.min(page * limit, total);
    const hasPrev = page > 1;
    const hasNext = to < total;

    return (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-[12.5px] font-semibold text-ink-soft">
                Showing {from}–{to} of {total}
            </p>

            <div className="flex items-center gap-2">
                <button
                    type="button"
                    onClick={() => onChange(page - 1)}
                    disabled={!hasPrev}
                    className="h-10 rounded-xl border border-line-strong bg-white px-3 text-[12.5px] font-bold text-ink transition hover:bg-blush-wash focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-berry disabled:cursor-not-allowed disabled:opacity-50"
                >
                    Previous
                </button>
                <button
                    type="button"
                    onClick={() => onChange(page + 1)}
                    disabled={!hasNext}
                    className="h-10 rounded-xl border border-line-strong bg-white px-3 text-[12.5px] font-bold text-ink transition hover:bg-blush-wash focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-berry disabled:cursor-not-allowed disabled:opacity-50"
                >
                    Next
                </button>
            </div>
        </div>
    );
}

export function StatusPill({ tone = 'neutral', children }) {
    const tones = {
        success: 'border-emerald-200 bg-emerald-50 text-emerald-700',
        danger: 'border-danger-line bg-danger-bg text-danger',
        warning: 'border-amber-200 bg-amber-50 text-amber-800',
        neutral: 'border-line-strong bg-stone-100 text-ink-soft',
    };

    return (
        <span
            className={`inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-[10.5px] font-extrabold uppercase tracking-[0.07em] ${tones[tone] ?? tones.neutral}`}
        >
            {children}
        </span>
    );
}
