import { useCallback, useEffect, useState } from 'react';

import { galleryApi } from '../../services/api';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import ImageUploadField from '../../components/common/ImageUploadField';
import Modal from '../../components/common/Modal';
import StatusToast from '../../components/common/StatusToast';
import {
    EmptyState,
    ErrorBanner,
    Field,
    PageHeader,
    Pagination,
    SkeletonGrid,
    StatusPill,
    inputClass,
    labelClass,
    selectClass,
    textareaClass,
} from '../../components/common/PageState';

const LIMIT = 12;

const EMPTY_FORM = {
    title: '',
    description: '',
    sort_order: '0',
    is_active: true,
};

export default function GalleryPage() {
    const [items, setItems] = useState([]);
    const [total, setTotal] = useState(0);
    const [page, setPage] = useState(1);

    const [search, setSearch] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [status, setStatus] = useState('all');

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

    useEffect(() => {
        const timer = window.setTimeout(() => {
            setDebouncedSearch(search.trim());
            setPage(1);
        }, 350);
        return () => window.clearTimeout(timer);
    }, [search]);

    const loadImages = useCallback(async () => {
        setLoading(true);
        setError('');

        try {
            const response = await galleryApi.adminList({
                search: debouncedSearch || undefined,
                active: status === 'all' ? undefined : status === 'active',
                page,
                limit: LIMIT,
            });

            const list = Array.isArray(response?.data)
                ? response.data
                : response?.data?.images ?? response?.images ?? [];
            setItems(list);
            setTotal(response?.pagination?.total ?? response?.data?.total ?? list.length);
        } catch (err) {
            setError(err?.message || 'We could not load your gallery.');
        } finally {
            setLoading(false);
        }
    }, [debouncedSearch, status, page]);

    useEffect(() => {
        loadImages();
    }, [loadImages]);

    function openCreate() {
        setEditing(null);
        setForm(EMPTY_FORM);
        setImageFile(null);
        setFormError('');
        setFormOpen(true);
    }

    function openEdit(image) {
        setEditing(image);
        setForm({
            title: image.title ?? '',
            description: image.description ?? '',
            sort_order: String(image.sort_order ?? 0),
            is_active: image.is_active !== false,
        });
        setImageFile(null);
        setFormError('');
        setFormOpen(true);
    }

    function handleSubmit(event) {
        event.preventDefault();

        if (!editing && !imageFile) {
            setFormError('Choose an image to upload.');
            return;
        }

        setFormError('');

        setPending({
            kind: editing ? 'update' : 'create',
            record: editing,
            payload: {
                title: form.title.trim(),
                description: form.description.trim(),
                sort_order: Number(form.sort_order) || 0,
                is_active: form.is_active,
            },
        });
    }

    async function handleConfirm() {
        if (!pending || submitting) return;

        setSubmitting(true);

        try {
            if (pending.kind === 'create') {
                await galleryApi.create({ ...pending.payload, image: imageFile });
                setToast({ type: 'success', message: 'Image uploaded to the gallery.' });
            } else {
                await galleryApi.update(pending.record.id, {
                    ...pending.payload,
                    ...(imageFile ? { image: imageFile } : {}),
                });
                setToast({ type: 'success', message: 'Gallery image updated.' });
            }

            setPending(null);
            setFormOpen(false);
            setEditing(null);
            setForm(EMPTY_FORM);
            setImageFile(null);
            await loadImages();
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
            await galleryApi.remove(pending.record.id);
            setToast({ type: 'success', message: 'Image hidden from the gallery.' });
            setPending(null);
            await loadImages();
        } catch (err) {
            setToast({ type: 'error', message: err?.message || 'Could not delete the image.' });
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <div>
            <PageHeader
                eyebrow="Website"
                title="Gallery"
                description="Photos shown in the public gallery."
                actions={
                    <button
                        type="button"
                        onClick={openCreate}
                        className="inline-flex h-11 items-center gap-2 rounded-xl bg-honey px-4 text-[13px] font-extrabold text-ink shadow-[0_2px_0_var(--color-honey-deep)] transition hover:brightness-[1.03] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-berry"
                    >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                            <path d="M12 5.5v13M5.5 12h13" />
                        </svg>
                        Upload image
                    </button>
                }
            />

            <div className="mb-4 flex flex-col gap-2 sm:flex-row">
                <input
                    type="search"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search gallery…"
                    aria-label="Search gallery"
                    className={inputClass}
                />

                <select
                    value={status}
                    onChange={(event) => {
                        setStatus(event.target.value);
                        setPage(1);
                    }}
                    aria-label="Filter by status"
                    className={`${selectClass} sm:w-44`}
                >
                    <option value="all">All images</option>
                    <option value="active">Active only</option>
                    <option value="inactive">Hidden only</option>
                </select>
            </div>

            <Pagination page={page} limit={LIMIT} total={total} onChange={setPage} />

            {error ? <ErrorBanner message={error} onRetry={loadImages} /> : null}

            {loading ? (
                <SkeletonGrid count={8} />
            ) : items.length === 0 ? (
                <EmptyState
                    title="No images yet"
                    description="Upload photos of your kulfi, falooda and the shop to fill the gallery."
                    action={
                        <button
                            type="button"
                            onClick={openCreate}
                            className="h-11 rounded-xl bg-honey px-4 text-[13px] font-extrabold text-ink shadow-[0_2px_0_var(--color-honey-deep)]"
                        >
                            Upload image
                        </button>
                    }
                />
            ) : (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    {items.map((image) => (
                        <article
                            key={image.id}
                            className="overflow-hidden rounded-2xl border border-line bg-white"
                        >
                            <div className="aspect-[4/3] bg-cream">
                                {image.image_url ? (
                                    <img
                                        src={image.image_url}
                                        alt={image.title || 'Gallery image'}
                                        className="h-full w-full object-cover"
                                    />
                                ) : null}
                            </div>

                            <div className="p-3.5">
                                <div className="flex items-start justify-between gap-2">
                                    <p className="min-w-0 truncate text-[13.5px] font-bold text-ink">
                                        {image.title || 'Untitled'}
                                    </p>
                                    <StatusPill tone={image.is_active ? 'success' : 'neutral'}>
                                        {image.is_active ? 'Active' : 'Hidden'}
                                    </StatusPill>
                                </div>

                                {image.description ? (
                                    <p className="mt-1 line-clamp-2 text-[12px] leading-relaxed text-ink-soft">
                                        {image.description}
                                    </p>
                                ) : null}

                                <p className="mt-1.5 text-[11.5px] text-ink-faint">
                                    Order {image.sort_order ?? 0}
                                </p>

                                <div className="mt-3 flex gap-2">
                                    <button
                                        type="button"
                                        onClick={() => openEdit(image)}
                                        className="h-10 flex-1 rounded-xl border border-line-strong bg-white text-[12.5px] font-bold text-ink transition hover:bg-blush-wash focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-berry"
                                    >
                                        Edit
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setPending({ kind: 'delete', record: image })}
                                        className="h-10 flex-1 rounded-xl border border-danger-line bg-white text-[12.5px] font-bold text-danger transition hover:bg-danger-bg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-berry"
                                    >
                                        Delete
                                    </button>
                                </div>
                            </div>
                        </article>
                    ))}
                </div>
            )}

            <Modal
                open={formOpen}
                onClose={() => setFormOpen(false)}
                title={editing ? 'Edit image' : 'Upload image'}
                description={editing ? 'Update the caption or replace the photo.' : 'Add a photo to the gallery.'}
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
                            form="gallery-form"
                            className="h-11 rounded-xl bg-honey px-4 text-[13px] font-extrabold text-ink shadow-[0_2px_0_var(--color-honey-deep)] transition hover:brightness-[1.03] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-berry"
                        >
                            {editing ? 'Save changes' : 'Upload'}
                        </button>
                    </div>
                }
            >
                <form id="gallery-form" onSubmit={handleSubmit} className="grid gap-4">
                    <div>
                        <ImageUploadField
                            id="gallery-image"
                            label={editing ? 'Replace image' : 'Image'}
                            hint={editing ? 'Leave empty to keep the current photo' : 'JPG, PNG or WebP · up to 5 MB'}
                            value={imageFile}
                            existingUrl={editing?.image_url ?? null}
                            onChange={setImageFile}
                        />
                        {formError ? (
                            <p className="mt-1.5 text-[12px] font-semibold text-danger" role="alert">
                                {formError}
                            </p>
                        ) : null}
                    </div>

                    <Field label="Title" htmlFor="gallery-title" hint="Optional">
                        <input
                            id="gallery-title"
                            value={form.title}
                            onChange={(event) =>
                                setForm((prev) => ({ ...prev, title: event.target.value }))
                            }
                            maxLength={150}
                            placeholder="Kesar Pista Kulfi"
                            className={inputClass}
                        />
                    </Field>

                    <Field label="Description" htmlFor="gallery-description" hint="Optional">
                        <textarea
                            id="gallery-description"
                            value={form.description}
                            onChange={(event) =>
                                setForm((prev) => ({ ...prev, description: event.target.value }))
                            }
                            maxLength={5000}
                            rows={3}
                            className={textareaClass}
                        />
                    </Field>

                    <div className="grid grid-cols-2 gap-3">
                        <Field label="Sort order" htmlFor="gallery-order">
                            <input
                                id="gallery-order"
                                type="number"
                                min="0"
                                value={form.sort_order}
                                onChange={(event) =>
                                    setForm((prev) => ({ ...prev, sort_order: event.target.value }))
                                }
                                className={inputClass}
                            />
                        </Field>

                        <div>
                            <span className={labelClass}>Status</span>
                            <label
                                htmlFor="gallery-active"
                                className="flex h-11 cursor-pointer items-center gap-2.5 rounded-xl border border-line-strong bg-white px-3"
                            >
                                <input
                                    id="gallery-active"
                                    type="checkbox"
                                    checked={form.is_active}
                                    onChange={(event) =>
                                        setForm((prev) => ({
                                            ...prev,
                                            is_active: event.target.checked,
                                        }))
                                    }
                                    className="h-4 w-4 accent-honey-deep"
                                />
                                <span className="text-[12.5px] font-semibold text-ink">Active</span>
                            </label>
                        </div>
                    </div>
                </form>
            </Modal>

            <ConfirmDialog
                open={Boolean(pending)}
                title={
                    pending?.kind === 'delete'
                        ? 'Delete image?'
                        : pending?.kind === 'update'
                            ? 'Save changes?'
                            : 'Upload image?'
                }
                message={
                    !pending
                        ? ''
                        : pending.kind === 'create'
                            ? 'Upload this image? It will appear in the public gallery.'
                            : pending.kind === 'update'
                                ? `Save changes to “${pending.record.title || 'this image'}”?`
                                : `Delete “${pending.record.title || 'this image'}”? It will be hidden from the gallery.`
                }
                confirmLabel={
                    pending?.kind === 'delete'
                        ? 'Delete image'
                        : pending?.kind === 'update'
                            ? 'Save changes'
                            : 'Upload'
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
