import { useCallback, useEffect, useMemo, useState } from 'react';

import { categoriesApi, productsApi } from '../../services/api';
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
    SkeletonList,
    StatusPill,
    inputClass,
    labelClass,
    selectClass,
    textareaClass,
} from '../../components/common/PageState';

const LIMIT = 12;

const EMPTY_FORM = {
    name: '',
    description: '',
    parent_category_id: '',
    is_active: true,
};

export default function CategoriesPage() {
    const [items, setItems] = useState([]);
    const [total, setTotal] = useState(0);
    const [page, setPage] = useState(1);

    const [search, setSearch] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [status, setStatus] = useState('all');

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [productCounts, setProductCounts] = useState({});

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

    const loadCategories = useCallback(async () => {
        setLoading(true);
        setError('');

        try {
            const response = await categoriesApi.adminList({
                search: debouncedSearch || undefined,
                active: status === 'all' ? undefined : status === 'active',
                page,
                limit: LIMIT,
            });

            const list = Array.isArray(response?.data)
                ? response.data
                : response?.data?.categories ?? response?.categories ?? [];
            const sorted = [...list].sort(
                (a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0),
            );
            setItems(sorted);
            setTotal(response?.pagination?.total ?? response?.data?.total ?? list.length);
        } catch (err) {
            setError(err?.message || 'We could not load your categories.');
        } finally {
            setLoading(false);
        }
    }, [debouncedSearch, status, page]);

    const loadProductCounts = useCallback(async () => {
        try {
            const response = await productsApi.adminList({ page: 1, limit: 100 });
            const list = Array.isArray(response?.data)
                ? response.data
                : response?.data?.products ?? response?.products ?? [];

            const map = {};
            list.forEach((product) => {
                const id = product?.category_id ?? product?.category?.id ?? null;
                if (!id) return;
                map[id] = (map[id] ?? 0) + 1;
            });

            setProductCounts(map);
        } catch {
            setProductCounts({});
        }
    }, []);

    useEffect(() => {
        loadCategories();
    }, [loadCategories]);

    useEffect(() => {
        loadProductCounts();
    }, [loadProductCounts]);

    const parentOptions = useMemo(
        () => items.filter((item) => item.id !== editing?.id),
        [items, editing],
    );

    function openCreate() {
        setEditing(null);
        setForm(EMPTY_FORM);
        setImageFile(null);
        setFormError('');
        setFormOpen(true);
    }

    function openEdit(category) {
        setEditing(category);
        setForm({
            name: category.name ?? '',
            description: category.description ?? '',
            parent_category_id: category.parent_category_id ?? '',
            is_active: category.is_active !== false,
        });
        setImageFile(null);
        setFormError('');
        setFormOpen(true);
    }

    function handleSubmit(event) {
        event.preventDefault();

        const name = form.name.trim();

        if (!name) {
            setFormError('Enter a category name.');
            return;
        }

        if (name.length > 100) {
            setFormError('Category name must be 100 characters or fewer.');
            return;
        }

        setFormError('');

        setPending({
            kind: editing ? 'update' : 'create',
            record: editing,
            payload: {
                name,
                description: form.description.trim(),
                parent_category_id: form.parent_category_id || '',
                is_active: form.is_active,
            },
        });
    }

    function askDelete(category) {
        setPending({ kind: 'delete', record: category });
    }

    async function handleConfirm() {
        if (!pending || submitting) return;

        setSubmitting(true);

        try {
            if (pending.kind === 'create') {
                await categoriesApi.create({
                    ...pending.payload,
                    ...(imageFile ? { image: imageFile } : {}),
                });
                setToast({ type: 'success', message: `“${pending.payload.name}” was created.` });
            } else if (pending.kind === 'update') {
                await categoriesApi.update(pending.record.id, {
                    ...pending.payload,
                    ...(imageFile ? { image: imageFile } : {}),
                });
                setToast({ type: 'success', message: `“${pending.payload.name}” was updated.` });
            } else {
                await categoriesApi.remove(pending.record.id);
                setToast({ type: 'success', message: `“${pending.record.name}” was permanently deleted.` });
            }

            setPending(null);
            setFormOpen(false);
            setEditing(null);
            setForm(EMPTY_FORM);
            setImageFile(null);

            await Promise.all([loadCategories(), loadProductCounts()]);
        } catch (err) {
            const message =
                err?.status === 409
                    ? err.message ||
                    'This category is still linked to products or sub-categories. Reassign them first.'
                    : err?.message || 'Something went wrong. Please try again.';

            setToast({ type: 'error', message });
        } finally {
            setSubmitting(false);
        }
    }

    function buildConfirmMessage() {
        if (!pending) return '';

        if (pending.kind === 'create') {
            return `Create this category? “${pending.payload.name}” will appear in the admin and on the website menu.`;
        }

        if (pending.kind === 'update') {
            return `Save changes? You are about to update “${pending.payload.name}”.`;
        }

        const assigned = productCounts[pending.record.id] ?? 0;

        if (assigned > 0) {
            return `“${pending.record.name}” still has ${assigned} product${assigned === 1 ? '' : 's'} assigned to it. The backend will not let you delete a category while products are still assigned — move those products to another category first.`;
        }

        return `Delete “${pending.record.name}”? It will be deactivated and hidden from the website. This can be reversed later.`;
    }

    const confirmTone = pending?.kind === 'delete' ? 'danger' : 'default';
    const confirmLabel =
        pending?.kind === 'delete'
            ? 'Delete category'
            : pending?.kind === 'update'
                ? 'Save changes'
                : 'Create category';

    const blockedDelete = pending?.kind === 'delete' && (productCounts[pending.record.id] ?? 0) > 0;

    return (
        <div>
            <PageHeader
                eyebrow="Catalogue"
                title="Categories"
                description="Group your menu into sections customers browse on the website."
                actions={
                    <button
                        type="button"
                        onClick={openCreate}
                        className="inline-flex h-11 items-center gap-2 rounded-xl bg-honey px-4 text-[13px] font-extrabold text-ink shadow-[0_2px_0_var(--color-honey-deep)] transition hover:brightness-[1.03] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-berry"
                    >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                            <path d="M12 5.5v13M5.5 12h13" />
                        </svg>
                        New category
                    </button>
                }
            />

            <div className="mb-4 flex flex-col gap-2 sm:flex-row">
                <input
                    type="search"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search categories…"
                    aria-label="Search categories"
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
                    <option value="all">All statuses</option>
                    <option value="active">Active only</option>
                    <option value="inactive">Inactive only</option>
                </select>
            </div>

            <Pagination page={page} limit={LIMIT} total={total} onChange={setPage} />

            {error ? <ErrorBanner message={error} onRetry={loadCategories} /> : null}

            {loading ? (
                <SkeletonList count={4} />
            ) : items.length === 0 ? (
                <EmptyState
                    title={debouncedSearch || status !== 'all' ? 'No categories match' : 'No categories yet'}
                    description={
                        debouncedSearch || status !== 'all'
                            ? 'Try a different search or clear the status filter.'
                            : 'Categories keep your menu tidy. Create your first one to get started.'
                    }
                    action={
                        <button
                            type="button"
                            onClick={openCreate}
                            className="h-11 rounded-xl bg-honey px-4 text-[13px] font-extrabold text-ink shadow-[0_2px_0_var(--color-honey-deep)]"
                        >
                            New category
                        </button>
                    }
                />
            ) : (
                <ul className="grid gap-3">
                    {items.map((category) => {
                        const assigned = productCounts[category.id] ?? 0;

                        return (
                            <li
                                key={category.id}
                                className="rounded-2xl border border-line bg-white p-3.5"
                            >
                                <div className="flex items-start gap-3">
                                    <div className="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-xl bg-cream text-ink-faint">
                                        {category.image_url ? (
                                            <img
                                                src={category.image_url}
                                                alt=""
                                                className="h-full w-full object-cover"
                                            />
                                        ) : (
                                            <span className="text-[15px] font-extrabold uppercase">
                                                {category.name?.charAt(0) ?? '?'}
                                            </span>
                                        )}
                                    </div>

                                    <div className="min-w-0 flex-1">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <p className="truncate text-[14px] font-bold text-ink">
                                                {category.name}
                                            </p>
                                            <StatusPill tone={category.is_active ? 'success' : 'neutral'}>
                                                {category.is_active ? 'Active' : 'Inactive'}
                                            </StatusPill>
                                            {category.parent_category_id ? (
                                                <StatusPill tone="warning">Sub-category</StatusPill>
                                            ) : null}
                                        </div>

                                        {category.description ? (
                                            <p className="mt-1 line-clamp-2 text-[12.5px] leading-relaxed text-ink-soft">
                                                {category.description}
                                            </p>
                                        ) : null}

                                        <p className="mt-1.5 text-[11.5px] text-ink-faint">
                                            {assigned} product{assigned === 1 ? '' : 's'}
                                        </p>
                                    </div>
                                </div>

                                <div className="mt-3 flex gap-2">
                                    <button
                                        type="button"
                                        onClick={() => openEdit(category)}
                                        className="h-10 flex-1 rounded-xl border border-line-strong bg-white text-[12.5px] font-bold text-ink transition hover:bg-blush-wash focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-berry"
                                    >
                                        Edit
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => askDelete(category)}
                                        className="h-10 flex-1 rounded-xl border border-danger-line bg-white text-[12.5px] font-bold text-danger transition hover:bg-danger-bg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-berry"
                                    >
                                        Delete
                                    </button>
                                </div>
                            </li>
                        );
                    })}
                </ul>
            )}

            <Modal
                open={formOpen}
                onClose={() => setFormOpen(false)}
                title={editing ? 'Edit category' : 'New category'}
                description={
                    editing ? 'Update how this section appears on the menu.' : 'Add a new menu section.'
                }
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
                            form="category-form"
                            className="h-11 rounded-xl bg-honey px-4 text-[13px] font-extrabold text-ink shadow-[0_2px_0_var(--color-honey-deep)] transition hover:brightness-[1.03] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-berry"
                        >
                            {editing ? 'Save changes' : 'Create category'}
                        </button>
                    </div>
                }
            >
                <form id="category-form" onSubmit={handleSubmit} className="grid gap-4">
                    <Field label="Name" htmlFor="category-name" error={formError}>
                        <input
                            id="category-name"
                            value={form.name}
                            onChange={(event) =>
                                setForm((prev) => ({ ...prev, name: event.target.value }))
                            }
                            maxLength={100}
                            placeholder="Kulfi"
                            className={inputClass}
                        />
                    </Field>

                    <Field label="Description" htmlFor="category-description" hint="Optional">
                        <textarea
                            id="category-description"
                            value={form.description}
                            onChange={(event) =>
                                setForm((prev) => ({ ...prev, description: event.target.value }))
                            }
                            maxLength={5000}
                            rows={3}
                            placeholder="Slow-churned kulfi in classic flavours."
                            className={textareaClass}
                        />
                    </Field>

                    <Field label="Parent category" htmlFor="category-parent" hint="Leave empty for a top-level section">
                        <select
                            id="category-parent"
                            value={form.parent_category_id}
                            onChange={(event) =>
                                setForm((prev) => ({
                                    ...prev,
                                    parent_category_id: event.target.value,
                                }))
                            }
                            className={selectClass}
                        >
                            <option value="">No parent (top level)</option>
                            {parentOptions.map((option) => (
                                <option key={option.id} value={option.id}>
                                    {option.name}
                                </option>
                            ))}
                        </select>
                    </Field>

                    <div>
                        <span className={labelClass}>Status</span>
                        <label
                            htmlFor="category-active"
                            className="flex h-11 cursor-pointer items-center gap-2.5 rounded-xl border border-line-strong bg-white px-3"
                        >
                            <input
                                id="category-active"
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

                    <ImageUploadField
                        id="category-image"
                        value={imageFile}
                        existingUrl={editing?.image_url ?? null}
                        onChange={setImageFile}
                    />
                </form>
            </Modal>

            <ConfirmDialog
                open={Boolean(pending)}
                title={
                    pending?.kind === 'delete'
                        ? 'Delete category?'
                        : pending?.kind === 'update'
                            ? 'Save changes?'
                            : 'Create category?'
                }
                message={buildConfirmMessage()}
                confirmLabel={blockedDelete ? 'Delete anyway' : confirmLabel}
                tone={confirmTone}
                isSubmitting={submitting}
                onCancel={() => setPending(null)}
                onConfirm={handleConfirm}
            />

            <StatusToast toast={toast} onDismiss={() => setToast(null)} />
        </div>
    );
}
