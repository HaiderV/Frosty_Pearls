import { useEffect } from 'react';

const TONES = {
    success: {
        wrap: 'border-emerald-200 bg-emerald-50 text-emerald-800',
        dot: 'bg-emerald-500',
    },
    error: {
        wrap: 'border-danger-line bg-danger-bg text-danger',
        dot: 'bg-danger',
    },
};

export default function StatusToast({ toast, onDismiss }) {
    useEffect(() => {
        if (!toast) return undefined;
        const timer = window.setTimeout(onDismiss, 4200);
        return () => window.clearTimeout(timer);
    }, [toast, onDismiss]);

    const tone = TONES[toast?.type] ?? TONES.success;

    return (
        <div
            aria-live="polite"
            aria-atomic="true"
            className="pointer-events-none fixed inset-x-0 bottom-4 z-[60] flex justify-center px-4 sm:inset-x-auto sm:right-6 sm:justify-end"
        >
            {toast ? (
                <div
                    className={`pointer-events-auto flex w-full max-w-sm items-start gap-2.5 rounded-xl border px-3.5 py-3 text-[13px] font-semibold shadow-lg ${tone.wrap}`}
                >
                    <span className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${tone.dot}`} aria-hidden="true" />
                    <p className="min-w-0 flex-1 leading-relaxed">{toast.message}</p>
                    <button
                        type="button"
                        onClick={onDismiss}
                        aria-label="Dismiss notification"
                        className="shrink-0 rounded-md p-1 transition hover:bg-black/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current"
                    >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
                            <path d="M6 6l12 12M18 6 6 18" />
                        </svg>
                    </button>
                </div>
            ) : null}
        </div>
    );
}
