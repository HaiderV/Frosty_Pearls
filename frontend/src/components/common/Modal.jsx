import { useEffect, useId, useRef } from 'react';

export default function Modal({
    open,
    onClose,
    title,
    description,
    children,
    footer,
    size = 'md',
    hideScrollbar = false,
}) {
    const panelRef = useRef(null);
    const onCloseRef = useRef(onClose);
    const titleId = useId();

    useEffect(() => {
        onCloseRef.current = onClose;
    });

    useEffect(() => {
        if (!open) return undefined;

        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';

        const handleKeyDown = (event) => {
            if (event.key === 'Escape') onCloseRef.current?.();
        };
        document.addEventListener('keydown', handleKeyDown);

        const focusTimer = window.setTimeout(() => {
            const firstField = panelRef.current?.querySelector(
                'input, select, textarea, button:not([data-close])',
            );
            firstField?.focus();
        }, 60);

        return () => {
            window.clearTimeout(focusTimer);
            document.removeEventListener('keydown', handleKeyDown);
            document.body.style.overflow = previousOverflow;
        };
    }, [open]);

    if (!open) return null;

    const widths = { sm: 'sm:max-w-sm', md: 'sm:max-w-lg', lg: 'sm:max-w-2xl' };

    return (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
            <div
                className="absolute inset-0 bg-ink/45 backdrop-blur-[2px]"
                onClick={onClose}
                aria-hidden="true"
            />

            <div
                ref={panelRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby={titleId}
                className={`relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-3xl border border-line bg-white shadow-2xl sm:rounded-2xl ${widths[size] ?? widths.md}`}
            >
                <div className="flex items-start justify-between gap-3 border-b border-line px-4 py-3.5 sm:px-5">
                    <div className="min-w-0">
                        <h2 id={titleId} className="text-[15px] font-bold text-ink">
                            {title}
                        </h2>
                        {description ? (
                            <p className="mt-0.5 text-[12.5px] leading-relaxed text-ink-faint">
                                {description}
                            </p>
                        ) : null}
                    </div>

                    <button
                        type="button"
                        data-close
                        onClick={onClose}
                        aria-label="Close dialog"
                        className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-ink-soft transition hover:bg-blush-wash hover:text-berry focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-berry"
                    >
                        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                            <path d="M6 6l12 12M18 6 6 18" />
                        </svg>
                    </button>
                </div>

                <div
                    className={`min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-5${hideScrollbar ? ' fp-scrollbar-hidden' : ''}`}
                >
                    {children}
                </div>

                {footer ? (
                    <div className="border-t border-line bg-cream/50 px-4 py-3 sm:px-5">{footer}</div>
                ) : null}
            </div>
        </div>
    );
}
