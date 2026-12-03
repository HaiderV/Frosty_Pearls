import { useState } from 'react';

function ErrorIcon({ className = 'mt-[1px] shrink-0' }) {
    return (
        <svg width="14" height="14" viewBox="0 0 20 20" fill="none" aria-hidden="true" className={className}>
            <circle cx="10" cy="10" r="8.2" stroke="currentColor" strokeWidth="1.8" />
            <path d="M10 6v4.6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
    );
}

function EyeIcon() {
    return (
        <svg width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
                d="M2.5 12S6 5.8 12 5.8 21.5 12 21.5 12 18 18.2 12 18.2 2.5 12 2.5 12Z"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinejoin="round"
            />
            <circle cx="12" cy="12" r="2.9" stroke="currentColor" strokeWidth="1.7" />
        </svg>
    );
}

function EyeOffIcon() {
    return (
        <svg width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M3 3l18 18" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
            <path
                d="M10.6 6.1A8.9 8.9 0 0 1 12 6c6 0 9.5 6 9.5 6a17 17 0 0 1-3.1 3.9M6.4 7.6A16.8 16.8 0 0 0 2.5 12S6 18 12 18a9.4 9.4 0 0 0 3.6-.7"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
            />
            <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
        </svg>
    );
}

export function ArrowIcon() {
    return (
        <svg
            width="17"
            height="17"
            viewBox="0 0 20 20"
            fill="none"
            aria-hidden="true"
            className="transition-transform duration-200 group-hover:translate-x-[3px]"
        >
            <path
                d="M4 10h11M10.5 5.5 15 10l-4.5 4.5"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </svg>
    );
}

export function AuthHeading({ accent, title, description }) {
    return (
        <div className="mb-7">
            {accent ? (
                <p className="mb-2 text-xs font-semibold uppercase tracking-[0.12em] text-berry">
                    {accent}
                </p>
            ) : null}

            <h1 className="text-2xl font-bold leading-tight tracking-tight text-ink sm:text-[28px]">
                {title}
            </h1>

            {description ? (
                <p className="mt-2 text-sm leading-relaxed text-ink-soft">{description}</p>
            ) : null}
        </div>
    );
}

export function AuthAlert({ children }) {
    if (!children) return null;

    return (
        <div
            role="alert"
            className="mb-[18px] flex items-start gap-[9px] rounded-[14px] border-[1.5px] border-danger-line bg-danger-bg px-3.5 py-3 text-[13.5px] font-semibold leading-relaxed text-danger"
        >
            <ErrorIcon />
            <span>{children}</span>
        </div>
    );
}

/**
 * Labelled input with inline error text and an optional show/hide toggle.
 * `action` renders on the label row (used for the "Forgot password?" link).
 */
export function AuthField({
    id,
    label,
    error,
    action,
    inputRef,
    type = 'text',
    autoComplete,
    ...inputProps
}) {
    const [revealed, setRevealed] = useState(false);
    const isPassword = type === 'password';
    const errorId = `${id}-error`;

    const inputClasses = [
        'h-12 w-full rounded-xl border px-3.5 text-base font-normal text-ink',
        'placeholder:text-ink-faint/75 outline-none transition',
        'focus:bg-white focus:ring-4',
        error
            ? 'border-danger-line bg-danger-bg/50 focus:border-danger focus:ring-danger/15'
            : 'border-line-strong bg-[#fffdf9] focus:border-honey-deep focus:ring-honey/35',
        isPassword ? 'pr-12' : '',
    ]
        .filter(Boolean)
        .join(' ');

    return (
        <div className="grid gap-[7px]">
            <div className="flex items-baseline justify-between gap-3">
                <label htmlFor={id} className="text-[13px] font-bold text-ink">
                    {label}
                </label>
                {action}
            </div>

            <div className="relative">
                <input
                    {...inputProps}
                    id={id}
                    ref={inputRef}
                    type={isPassword && revealed ? 'text' : type}
                    autoComplete={autoComplete}
                    aria-invalid={error ? 'true' : undefined}
                    aria-describedby={error ? errorId : undefined}
                    className={inputClasses}
                />

                {isPassword ? (
                    <button
                        type="button"
                        onClick={() => setRevealed((value) => !value)}
                        aria-label={revealed ? 'Hide password' : 'Show password'}
                        aria-pressed={revealed}
                        className="absolute right-[5px] top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-xl text-ink-faint transition hover:bg-blush-wash hover:text-berry focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-berry"
                    >
                        {revealed ? <EyeIcon /> : <EyeOffIcon />}
                    </button>
                ) : null}
            </div>

            {error ? (
                <p
                    id={errorId}
                    className="flex items-start gap-[7px] text-[12.5px] font-semibold leading-snug text-danger"
                >
                    <ErrorIcon />
                    <span>{error}</span>
                </p>
            ) : null}
        </div>
    );
}

export function AuthButton({ loading, loadingLabel, children, className = '', disabled, ...props }) {
    return (
        <button
            {...props}
            disabled={loading || disabled}
            className={[
                'group inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl',
                'bg-honey text-[15px] font-semibold text-ink shadow-[0_2px_0_var(--color-honey-deep)]',
                'transition hover:bg-[#ffd262] active:translate-y-[1px] active:shadow-none',
                'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink',
                'disabled:translate-y-0 disabled:cursor-not-allowed disabled:bg-honey-soft disabled:text-ink/50 disabled:shadow-none',
                className,
            ].join(' ')}
        >
            {loading ? (
                <>
                    <span
                        aria-hidden="true"
                        className="h-4 w-4 animate-spin rounded-full border-2 border-ink/25 border-t-ink"
                    />
                    <span>{loadingLabel}</span>
                </>
            ) : (
                <>
                    {children}
                    <ArrowIcon />
                </>
            )}
        </button>
    );
}
