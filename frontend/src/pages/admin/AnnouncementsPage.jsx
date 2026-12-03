import { useCallback, useEffect, useState } from 'react';

import { announcementsApi } from '../../services/api';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import ImageUploadField from '../../components/common/ImageUploadField';
import Modal from '../../components/common/Modal';
import StatusToast from '../../components/common/StatusToast';
import {
    EmptyState,
    ErrorBanner,
    Field,
    PageHeader,
    SkeletonList,
    StatusPill,
    inputClass,
    textareaClass,
} from '../../components/common/PageState';
import {
    getDateInputValue,
    getDateOneYearAhead,
    getInclusiveEndDateInputValue,
    toBusinessMidnightIso,
    toInclusiveEndBoundaryIso,
} from '../../utils/announcementDates';

const EMPTY_FORM = {
    title: '',
    message: '',
    cta_label: '',
    cta_url: '',
    start_at: '',
    expires_at: '',
    sort_order: '0',
};

export default function AnnouncementsPage() {
    const today = getDateInputValue(new Date());
    const latestAllowedDate = getDateOneYearAhead(today);
    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const [formOpen, setFormOpen] = useState(false);
    const [editing, setEditing] = useState(null);
    const [form, setForm] = useState(EMPTY_FORM);
    const [imageFile, setImageFile] = useState(null);
    const [formError, setFormError] = useState('');

    const [pending, setPending] = useState(null);
    const [submitting, setSubmitting] = useState(false);
    const [toast, setToast] = useState(null);

    const loadAnnouncements = useCallback(async () => {
        setLoading(true);
        setError('');

        try {
            const response = await announcementsApi.adminList({ page: 1, limit: 50 });
            const list = Array.isArray(response?.data)
                ? response.data
                : response?.data?.announcements ?? response?.announcements ?? [];
            setItems(list);
        } catch (err) {
            setError(err?.message || 'We could not load your announcements.');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadAnnouncements();
    }, [loadAnnouncements]);

    const activeAnnouncement = items.find((item) => item.is_active === true) ?? null;
    const pastAnnouncements = items.filter((item) => item.id !== activeAnnouncement?.id);

    function openCreate() {
        if (activeAnnouncement) {
            setToast({
                type: 'error',
                message: 'Only one announcement can be live at a time. Edit or delete the current one first.',
            });
            return;
        }

        setEditing(null);
        setForm(EMPTY_FORM);
        setImageFile(null);
        setFormError('');
        setFormOpen(true);
    }

    function openEdit(announcement) {
        setEditing(announcement);
        setForm({
            title: announcement.title ?? '',
            message: announcement.message ?? '',
            cta_label: announcement.cta_label ?? '',
            cta_url: announcement.cta_url ?? '',
            start_at: getDateInputValue(announcement.start_at),
            expires_at: getInclusiveEndDateInputValue(announcement.expires_at),
            sort_order: String(announcement.sort_order ?? 0),
        });
        setImageFile(null);
        setFormError('');
        setFormOpen(true);
    }

    function handleSubmit(event) {
        event.preventDefault();

        const title = form.title.trim();
        const message = form.message.trim();

        if (!title) {
            setFormError('Enter a title.');
            return;
        }

        if (!message) {
            setFormError('Enter the announcement message.');
            return;
        }

        if (form.cta_url && !/^(https?:\/\/|\/)/i.test(form.cta_url.trim())) {
            setFormError('The button link must start with http(s):// or /.');
            return;
        }

        if (
            (form.start_at && (form.start_at < today || form.start_at > latestAllowedDate)) ||
            (form.expires_at && (form.expires_at < today || form.expires_at > latestAllowedDate))
        ) {
            setFormError('Choose dates from today through one year from today.');
            return;
        }

        if (form.start_at && form.expires_at && form.expires_at < form.start_at) {
            setFormError('The end date must be after the start date.');
            return;
        }

        setFormError('');

        setPending({
            kind: editing ? 'update' : 'create',
            record: editing,
            payload: {
                title,
                message,
                cta_label: form.cta_label.trim(),
                cta_url: form.cta_url.trim(),
                is_active: true,
                start_at: form.start_at ? toBusinessMidnightIso(form.start_at) : undefined,
                expires_at: form.expires_at
                    ? toInclusiveEndBoundaryIso(form.expires_at)
                    : undefined,
                sort_order: Number(form.sort_order) || 0,
            },
        });
    }

    async function handleConfirm() {
        if (!pending || submitting) return;

        setSubmitting(true);

        try {
            const payload = {
                ...pending.payload,
                ...(imageFile ? { image: imageFile } : {}),
            };

            if (pending.kind === 'create') {
                await announcementsApi.create(payload);
                setToast({ type: 'success', message: 'Announcement is now live.' });
            } else {
                await announcementsApi.update(pending.record.id, payload);
                setToast({ type: 'success', message: 'Announcement updated.' });
            }

            setPending(null);
            setFormOpen(false);
            setEditing(null);
            setForm(EMPTY_FORM);
            setImageFile(null);
            await loadAnnouncements();
        } catch (err) {
            setToast({ type: 'error', message: err?.message || 'Something went wrong.' });
        } finally {
            setSubmitting(false);
        }
    }

    async function handleDeleteConfirm() {
        if (!pending || submitting) return;

        setSubmitting(true);

        try {
            await announcementsApi.remove(pending.record.id);
            setToast({ type: 'success', message: 'Announcement removed from the website.' });
            setPending(null);
            await loadAnnouncements();
        } catch (err) {
            setToast({ type: 'error', message: err?.message || 'Could not delete the announcement.' });
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <div>
            <PageHeader
                eyebrow="Homepage"
                title="Announcement"
                description="One live banner appears below the hero on the website."
                actions={
                    <button
                        type="button"
                        onClick={openCreate}
                        disabled={Boolean(activeAnnouncement)}
                        className="inline-flex h-11 items-center gap-2 rounded-xl bg-honey px-4 text-[13px] font-extrabold text-ink shadow-[0_2px_0_var(--color-honey-deep)] transition hover:brightness-[1.03] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-berry disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                            <path d="M12 5.5v13M5.5 12h13" />
                        </svg>
                        New announcement
                    </button>
                }
            />

            {activeAnnouncement ? (
                <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-[12.5px] font-semibold leading-relaxed text-amber-800">
                    One announcement is live. Edit or delete it before creating another.
                </div>
            ) : null}

            {error ? <ErrorBanner message={error} onRetry={loadAnnouncements} /> : null}

            {loading ? (
                <SkeletonList count={2} />
            ) : activeAnnouncement ? (
                <article className="rounded-2xl border border-line bg-white p-4">
                    <div className="flex flex-wrap items-center gap-2">
                        <StatusPill tone="success">Live</StatusPill>
                        <p className="text-[11.5px] text-ink-faint">
                            {activeAnnouncement.start_at
                                ? `Starts ${getDateInputValue(activeAnnouncement.start_at)}`
                                : 'No start date'}
                            {activeAnnouncement.expires_at
                                ? ` · ends ${getInclusiveEndDateInputValue(activeAnnouncement.expires_at)}`
                                : ' · no end date'}
                        </p>
                    </div>

                    <h2 className="mt-2.5 text-[16px] font-bold leading-snug text-ink">
                        {activeAnnouncement.title}
                    </h2>

                    <p className="mt-1.5 whitespace-pre-line text-[13.5px] leading-relaxed text-ink-soft">
                        {activeAnnouncement.message}
                    </p>

                    {activeAnnouncement.cta_label ? (
                        <p className="mt-2.5 text-[12.5px] font-bold text-berry">
                            Button: {activeAnnouncement.cta_label}
                            {activeAnnouncement.cta_url ? ` → ${activeAnnouncement.cta_url}` : ''}
                        </p>
                    ) : null}

                    <div className="mt-4 flex gap-2">
                        <button
                            type="button"
                            onClick={() => openEdit(activeAnnouncement)}
                            className="h-11 flex-1 rounded-xl border border-line-strong bg-white text-[13px] font-bold text-ink transition hover:bg-blush-wash focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-berry"
                        >
                            Edit
                        </button>
                        <button
                            type="button"
                            onClick={() => setPending({ kind: 'delete', record: activeAnnouncement })}
                            className="h-11 flex-1 rounded-xl border border-danger-line bg-white text-[13px] font-bold text-danger transition hover:bg-danger-bg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-berry"
                        >
                            Delete
                        </button>
                    </div>
                </article>
            ) : (
                <EmptyState
                    title="No live announcement"
                    description="Create one to show a short message below the hero on your website."
                    action={
                        <button
                            type="button"
                            onClick={openCreate}
                            className="h-11 rounded-xl bg-honey px-4 text-[13px] font-extrabold text-ink shadow-[0_2px_0_var(--color-honey-deep)]"
                        >
                            Create announcement
                        </button>
                    }
                />
            )}

            {pastAnnouncements.length > 0 ? (
                <section className="mt-6">
                    <h2 className="mb-2 text-[13px] font-bold uppercase tracking-[0.1em] text-ink-faint">
                        Earlier announcements
                    </h2>
                    <ul className="grid gap-2">
                        {pastAnnouncements.map((item) => (
                            <li
                                key={item.id}
                                className="flex items-center justify-between gap-3 rounded-xl border border-line bg-white/60 px-3.5 py-2.5"
                            >
                                <p className="min-w-0 truncate text-[12.5px] font-semibold text-ink-soft">
                                    {item.title}
                                </p>
                                <StatusPill tone="neutral">Inactive</StatusPill>
                            </li>
                        ))}
                    </ul>
                </section>
            ) : null}

            <Modal
                open={formOpen}
                onClose={() => setFormOpen(false)}
                title={editing ? 'Edit announcement' : 'New announcement'}
                description="This appears as a banner below the hero on the website."
                hideScrollbar
                footer={
                    <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                        <button
                            type="button"
                            onClick={() => setFormOpen(false)}
                            className="h-11 rounded-xl border border-line-strong bg-white px-4 text-[13px] font-bold text-ink transition hover:bg-blush-wash focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-berry"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            form="announcement-form"
                            className="h-11 rounded-xl bg-honey px-4 text-[13px] font-extrabold text-ink shadow-[0_2px_0_var(--color-honey-deep)] transition hover:brightness-[1.03] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-berry"
                        >
                            {editing ? 'Save changes' : 'Publish announcement'}
                        </button>
                    </div>
                }
            >
                <form id="announcement-form" onSubmit={handleSubmit} className="grid gap-4">
                    <Field label="Title" htmlFor="announcement-title" error={formError}>
                        <input
                            id="announcement-title"
                            value={form.title}
                            onChange={(event) =>
                                setForm((prev) => ({ ...prev, title: event.target.value }))
                            }
                            maxLength={150}
                            placeholder="Mango season is here"
                            className={inputClass}
                        />
                    </Field>

                    <ImageUploadField
                        id="announcement-image"
                        label="Announcement image (optional)"
                        hint={
                            editing
                                ? 'Choose a new image to replace the current one; leave empty to keep it'
                                : 'JPG, PNG or WebP · up to 5 MB'
                        }
                        value={imageFile}
                        existingUrl={editing?.image_url ?? null}
                        onChange={setImageFile}
                        disabled={submitting}
                    />

                    <Field label="Message" htmlFor="announcement-message">
                        <textarea
                            id="announcement-message"
                            value={form.message}
                            onChange={(event) =>
                                setForm((prev) => ({ ...prev, message: event.target.value }))
                            }
                            maxLength={5000}
                            rows={4}
                            placeholder="Fresh Alphonso kulfi, available this week only."
                            className={textareaClass}
                        />
                    </Field>

                    <div className="grid grid-cols-2 gap-3">
                        <Field label="Button label" htmlFor="announcement-cta-label" hint="Optional">
                            <input
                                id="announcement-cta-label"
                                value={form.cta_label}
                                onChange={(event) =>
                                    setForm((prev) => ({ ...prev, cta_label: event.target.value }))
                                }
                                maxLength={100}
                                placeholder="See the menu"
                                className={inputClass}
                            />
                        </Field>

                        <Field label="Button link" htmlFor="announcement-cta-url" hint="https:// or /">
                            <input
                                id="announcement-cta-url"
                                value={form.cta_url}
                                onChange={(event) =>
                                    setForm((prev) => ({ ...prev, cta_url: event.target.value }))
                                }
                                placeholder="/menu"
                                className={inputClass}
                            />
                        </Field>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <Field label="Starts on" htmlFor="announcement-start" hint="Optional">
                            <input
                                id="announcement-start"
                                type="date"
                                value={form.start_at}
                                min={today}
                                max={latestAllowedDate}
                                onChange={(event) =>
                                    setForm((prev) => ({ ...prev, start_at: event.target.value }))
                                }
                                className={inputClass}
                            />
                        </Field>

                        <Field label="Ends on" htmlFor="announcement-end" hint="Optional">
                            <input
                                id="announcement-end"
                                type="date"
                                value={form.expires_at}
                                min={form.start_at || today}
                                max={latestAllowedDate}
                                onChange={(event) =>
                                    setForm((prev) => ({ ...prev, expires_at: event.target.value }))
                                }
                                className={inputClass}
                            />
                        </Field>
                    </div>
                </form>
            </Modal>

            <ConfirmDialog
                open={Boolean(pending)}
                title={pending?.kind === 'delete' ? 'Delete announcement?' : 'Publish announcement?'}
                message={
                    !pending
                        ? ''
                        : pending.kind === 'create'
                            ? `Publish this announcement? “${pending.payload.title}” will go live on the website immediately.`
                            : pending.kind === 'update'
                                ? 'Save changes? The live banner will update right away.'
                                : `Delete “${pending.record.title}”? It will be removed from the website.`
                }
                confirmLabel={
                    pending?.kind === 'delete'
                        ? 'Delete announcement'
                        : pending?.kind === 'update'
                            ? 'Save changes'
                            : 'Publish'
                }
                tone={pending?.kind === 'delete' ? 'danger' : 'default'}
                isSubmitting={submitting}
                onCancel={() => setPending(null)}
                onConfirm={pending?.kind === 'delete' ? handleDeleteConfirm : handleConfirm}
            />

            <StatusToast toast={toast} onDismiss={() => setToast(null)} />
        </div>
    );
}
