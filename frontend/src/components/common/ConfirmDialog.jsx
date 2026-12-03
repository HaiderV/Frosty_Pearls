import Modal from './Modal';

export default function ConfirmDialog({
    open,
    title,
    message,
    confirmLabel = 'Confirm',
    cancelLabel = 'Cancel',
    tone = 'default',
    isSubmitting = false,
    onConfirm,
    onCancel,
    children,
}) {
    const confirmClasses =
        tone === 'danger'
            ? 'bg-danger text-white hover:brightness-110 shadow-[0_2px_0_rgba(0,0,0,0.15)]'
            : 'bg-honey text-ink hover:brightness-[1.03] shadow-[0_2px_0_var(--color-honey-deep)]';

    return (
        <Modal
            open={open}
            onClose={isSubmitting ? () => { } : onCancel}
            title={title}
            size="sm"
            footer={
                <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                    <button
                        type="button"
                        onClick={onCancel}
                        disabled={isSubmitting}
                        className="h-11 rounded-xl border border-line-strong bg-white px-4 text-[13px] font-bold text-ink transition hover:bg-blush-wash focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-berry disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        {cancelLabel}
                    </button>

                    <button
                        type="button"
                        onClick={onConfirm}
                        disabled={isSubmitting}
                        className={`inline-flex h-11 items-center justify-center gap-2 rounded-xl px-4 text-[13px] font-extrabold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-berry disabled:cursor-not-allowed disabled:opacity-70 ${confirmClasses}`}
                    >
                        {isSubmitting ? (
                            <span
                                aria-hidden="true"
                                className="h-4 w-4 animate-spin rounded-full border-2 border-current/30 border-t-current"
                            />
                        ) : null}
                        {isSubmitting ? 'Working…' : confirmLabel}
                    </button>
                </div>
            }
        >
            <p className="text-[13.5px] leading-relaxed text-ink-soft">{message}</p>
            {children}
        </Modal>
    );
}
