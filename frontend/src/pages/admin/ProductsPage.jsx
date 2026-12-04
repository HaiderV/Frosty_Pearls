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
    category_id: '',
    description: '',
    price: '',
    price_label: '',
    price_tag: '',
    tags: '',
    is_available: true,
    is_active: true,
    is_featured: false,
};

export default function ProductsPage() {
    const [items, setItems] = useState([]);
    const [total, setTotal] = useState(0);
    const [page, setPage] = useState(1);

    const [categories, setCategories] = useState([]);
    const [search, setSearch] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [categorySlug, setCategorySlug] = useState('');
    const [status, setStatus] = useState('all');
    const [availability, setAvailability] = useState('all');

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [busyId, setBusyId] = useState(null);

    const [formOpen, setFormOpen] = useState(false);
    const [editing, setEditing] = useState(null);
    const [form, setForm] = useState(EMPTY_FORM);
    const [imageFile, setImageFile] = useState(null);
    const [fieldErrors, setFieldErrors] = useState({});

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
        try {
            const response = await categoriesApi.adminList({ page: 1, limit: 100 });
            const list = Array.isArray(response?.data)
                ? response.data
                : response?.data?.categories ?? response?.categories ?? [];
            setCategories(list);
        } catch {
            setCategories([]);
        }
    }, []);

    const loadProducts = useCallback(async () => {
        setLoading(true);
        setError('');

        try {
            const response = await productsApi.adminList({
                search: debouncedSearch || undefined,
                category: categorySlug || undefined,
                active: status === 'all' ? undefined : status === 'active',
                available: availability === 'all' ? undefined : availability === 'available',
                page,
                limit: LIMIT,
            });

            const list = Array.isArray(response?.data)
                ? response.data
                : response?.data?.products ?? response?.products ?? [];
            const sorted = [...list].sort(
                (a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0),
            );
            setItems(sorted);
            setTotal(response?.pagination?.total ?? response?.data?.total ?? list.length);
        } catch (err) {
            setError(err?.message || 'We could not load your products.');
        } finally {
            setLoading(false);
        }
    }, [debouncedSearch, categorySlug, status, availability, page]);

    useEffect(() => {
        loadCategories();
    }, [loadCategories]);

    useEffect(() => {
        loadProducts();
    }, [loadProducts]);

    const activeCategories = useMemo(
        () => categories.filter((category) => category.is_active !== false),
        [categories],
    );

    function openCreate() {
        setEditing(null);
        setForm({ ...EMPTY_FORM, category_id: activeCategories[0]?.id ?? '' });
        setImageFile(null);
        setFieldErrors({});
        setFormOpen(true);
    }

    function openEdit(product) {
        setEditing(product);
        setForm({
            name: product.name ?? '',
            category_id: product.category_id ?? product.category?.id ?? '',
            description: product.description ?? '',
            price: product.price != null ? String(product.price) : '',
            price_label: product.price_label ?? '',
            price_tag: product.price_tag ?? '',
            tags: Array.isArray(product.tags) ? product.tags.join(', ') : '',
            is_available: product.is_available !== false,
            is_active: product.is_active !== false,
            is_featured: product.is_featured === true,
        });
        setImageFile(null);
        setFieldErrors({});
        setFormOpen(true);
    }

    function handleSubmit(event) {
        event.preventDefault();

        const name = form.name.trim();
        const nextErrors = {};

        if (!name) {
            nextErrors.name = 'Enter a product name.';
        }

        if (!form.category_id) {
            nextErrors.category_id = 'Choose a category for this product.';
        }

        if (form.price !== '' && Number(form.price) < 0) {
            nextErrors.price = 'Price cannot be negative.';
        }

        if (Object.keys(nextErrors).length > 0) {
            setFieldErrors(nextErrors);
            return;
        }

        setFieldErrors({});

        const payload = {
            name,
            category_id: form.category_id,
            description: form.description.trim(),
            price: form.price === '' ? undefined : Number(form.price),
            price_label: form.price_label.trim(),
            price_tag: form.price_tag.trim(),
            tags: form.tags
                .split(',')
                .map((tag) => tag.trim())
                .filter(Boolean),
            is_available: form.is_available,
            is_active: form.is_active,
            is_featured: form.is_featured,
        };

        Object.keys(payload).forEach((key) => {
            if (payload[key] === undefined) delete payload[key];
        });

        setPending({ kind: editing ? 'update' : 'create', record: editing, payload });
    }

    async function handleConfirm() {
        if (!pending || submitting) return;

        setSubmitting(true);

        try {
            if (pending.kind === 'create') {
                await productsApi.create({
                    ...pending.payload,
                    ...(imageFile ? { image: imageFile } : {}),
                });
                setToast({ type: 'success', message: `“${pending.payload.name}” was created.` });
            } else {
                await productsApi.update(pending.record.id, {
                    ...pending.payload,
                    ...(imageFile ? { image: imageFile } : {}),
                });
                setToast({ type: 'success', message: `“${pending.payload.name}” was updated.` });
            }

            setPending(null);
            setFormOpen(false);
            setEditing(null);
            setForm(EMPTY_FORM);
            setImageFile(null);
            await loadProducts();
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
            await productsApi.remove(pending.record.id);
            setToast({ type: 'success', message: `“${pending.record.name}” was permanently deleted.` });
            setPending(null);
            await loadProducts();
        } catch (err) {
            setToast({ type: 'error', message: err?.message || 'Could not delete the product.' });
        } finally {
            setSubmitting(false);
        }
    }

    async function toggleFlag(product, field) {
        if (busyId) return;

        const next = !product[field];
        const request =
            field === 'is_available'
                ? productsApi.setAvailability(product.id, next)
                : productsApi.setFeatured(product.id, next);

        setBusyId(product.id);
        setItems((prev) =>
            prev.map((item) => (item.id === product.id ? { ...item, [field]: next } : item)),
        );

        try {
            await request;
            setToast({
                type: 'success',
                message: `${product.name} marked ${next ? '' : 'not '}${field === 'is_available' ? 'available' : 'featured'
                    }.`,
            });
        } catch (err) {
            setItems((prev) =>
                prev.map((item) => (item.id === product.id ? { ...item, [field]: !next } : item)),
            );
            setToast({ type: 'error', message: err?.message || 'Could not update the product.' });
        } finally {
            setBusyId(null);
        }
    }

    return (
        <div>
            <PageHeader
                eyebrow="Catalogue"
                title="Products"
                description="Everything on your menu — flavours, prices and availability."
                actions={
                    <button
                        type="button"
                        onClick={openCreate}
                        disabled={activeCategories.length === 0}
                        className="inline-flex h-11 items-center gap-2 rounded-xl bg-honey px-4 text-[13px] font-extrabold text-ink shadow-[0_2px_0_var(--color-honey-deep)] transition hover:brightness-[1.03] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-berry disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                            <path d="M12 5.5v13M5.5 12h13" />
                        </svg>
                        New product
                    </button>
                }
            />

            {activeCategories.length === 0 ? (
                <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-[13px] font-semibold text-amber-800">
                    Create an active category first — every product must belong to one.
                </div>
            ) : null}

            <div className="mb-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                <input
                    type="search"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search products…"
                    aria-label="Search products"
                    className={inputClass}
                />

                <select
                    value={categorySlug}
                    onChange={(event) => {
                        setCategorySlug(event.target.value);
                        setPage(1);
                    }}
                    aria-label="Filter by category"
                    className={selectClass}
                >
                    <option value="">All categories</option>
                    {categories.map((category) => (
                        <option key={category.id} value={category.slug}>
                            {category.name}
                        </option>
                    ))}
                </select>

                <select
                    value={status}
                    onChange={(event) => {
                        setStatus(event.target.value);
                        setPage(1);
                    }}
                    aria-label="Filter by status"
                    className={selectClass}
                >
                    <option value="all">All statuses</option>
                    <option value="active">Active only</option>
                    <option value="inactive">Inactive only</option>
                </select>

                <select
                    value={availability}
                    onChange={(event) => {
                        setAvailability(event.target.value);
                        setPage(1);
                    }}
                    aria-label="Filter by availability"
                    className={selectClass}
                >
                    <option value="all">All availability</option>
                    <option value="available">Available only</option>
                    <option value="unavailable">Unavailable only</option>
                </select>
            </div>

            <div className="mb-3">
                <Pagination page={page} limit={LIMIT} total={total} onChange={setPage} />
            </div>

            {error ? <ErrorBanner message={error} onRetry={loadProducts} /> : null}

            {loading ? (
                <SkeletonList count={4} />
            ) : items.length === 0 ? (
                <EmptyState
                    title="No products match"
                    description="Adjust the filters, or add a new product to the menu."
                    action={
                        <button
                            type="button"
                            onClick={openCreate}
                            disabled={activeCategories.length === 0}
                            className="h-11 rounded-xl bg-honey px-4 text-[13px] font-extrabold text-ink shadow-[0_2px_0_var(--color-honey-deep)] disabled:opacity-60"
                        >
                            New product
                        </button>
                    }
                />
            ) : (
                <ul className="grid gap-3">
                    {items.map((product) => (
                        <li key={product.id} className="rounded-2xl border border-line bg-white p-3.5">
                            <div className="flex items-start gap-3">
                                <div className="grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-xl bg-cream text-ink-faint">
                                    {product.image_url ? (
                                        <img
                                            src={product.image_url}
                                            alt=""
                                            className="h-full w-full object-cover"
                                        />
                                    ) : (
                                        <span className="text-[15px] font-extrabold uppercase">
                                            {product.name?.charAt(0) ?? '?'}
                                        </span>
                                    )}
                                </div>

                                <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <p className="truncate text-[14px] font-bold text-ink">
                                            {product.name}
                                        </p>
                                        <StatusPill tone={product.is_active ? 'success' : 'neutral'}>
                                            {product.is_active ? 'Active' : 'Inactive'}
                                        </StatusPill>
                                        {product.is_featured ? (
                                            <StatusPill tone="warning">Featured</StatusPill>
                                        ) : null}
                                    </div>

                                    <p className="mt-1 text-[12.5px] text-ink-soft">
                                        {product.category_name ?? product.category?.name ?? 'Uncategorised'}
                                        {product.price != null
                                            ? ` · ₹${product.price}`
                                            : product.price_tag
                                                ? ` · ${product.price_tag}`
                                                : ''}
                                    </p>

                                    {Array.isArray(product.tags) && product.tags.length > 0 ? (
                                        <p className="mt-1 truncate text-[11.5px] text-ink-faint">
                                            {product.tags.join(' · ')}
                                        </p>
                                    ) : null}
                                </div>
                            </div>

                            <div className="mt-3 grid grid-cols-2 gap-2">
                                <button
                                    type="button"
                                    onClick={() => toggleFlag(product, 'is_available')}
                                    disabled={busyId === product.id}
                                    aria-pressed={product.is_available}
                                    className={`h-10 rounded-xl border text-[12px] font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-berry disabled:opacity-60 ${product.is_available
                                            ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                            : 'border-line-strong bg-white text-ink-soft'
                                        }`}
                                >
                                    {product.is_available ? 'Available' : 'Unavailable'}
                                </button>

                                <button
                                    type="button"
                                    onClick={() => toggleFlag(product, 'is_featured')}
                                    disabled={busyId === product.id}
                                    aria-pressed={product.is_featured}
                                    className={`h-10 rounded-xl border text-[12px] font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-berry disabled:opacity-60 ${product.is_featured
                                            ? 'border-honey-deep bg-honey-soft text-ink'
                                            : 'border-line-strong bg-white text-ink-soft'
                                        }`}
                                >
                                    {product.is_featured ? 'Featured' : 'Not featured'}
                                </button>
                            </div>

                            <div className="mt-2 flex gap-2">
                                <button
                                    type="button"
                                    onClick={() => openEdit(product)}
                                    className="h-10 flex-1 rounded-xl border border-line-strong bg-white text-[12.5px] font-bold text-ink transition hover:bg-blush-wash focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-berry"
                                >
                                    Edit
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setPending({ kind: 'delete', record: product })}
                                    className="h-10 flex-1 rounded-xl border border-danger-line bg-white text-[12.5px] font-bold text-danger transition hover:bg-danger-bg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-berry"
                                >
                                    Delete
                                </button>
                            </div>
                        </li>
                    ))}
                </ul>
            )}

            <Modal
                open={formOpen}
                onClose={() => setFormOpen(false)}
                title={editing ? 'Edit product' : 'New product'}
                description={editing ? 'Update this item on the menu.' : 'Add an item to the menu.'}
                size="lg"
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
                            form="product-form"
                            className="h-11 rounded-xl bg-honey px-4 text-[13px] font-extrabold text-ink shadow-[0_2px_0_var(--color-honey-deep)] transition hover:brightness-[1.03] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-berry"
                        >
                            {editing ? 'Save changes' : 'Create product'}
                        </button>
                    </div>
                }
            >
                <form id="product-form" onSubmit={handleSubmit} className="grid gap-4">
                    <Field label="Name" htmlFor="product-name" error={fieldErrors.name}>
                        <input
                            id="product-name"
                            value={form.name}
                            onChange={(event) => {
                                setForm((prev) => ({ ...prev, name: event.target.value }));
                                if (fieldErrors.name) {
                                    setFieldErrors((prev) => ({ ...prev, name: '' }));
                                }
                            }}
                            maxLength={150}
                            placeholder="Malai Kulfi"
                            className={inputClass}
                        />
                    </Field>

                    <Field label="Category" htmlFor="product-category" error={fieldErrors.category_id}>
                        <select
                            id="product-category"
                            value={form.category_id}
                            onChange={(event) => {
                                setForm((prev) => ({ ...prev, category_id: event.target.value }));
                                if (fieldErrors.category_id) {
                                    setFieldErrors((prev) => ({ ...prev, category_id: '' }));
                                }
                            }}
                            className={selectClass}
                        >
                            <option value="">Choose a category…</option>
                            {activeCategories.map((category) => (
                                <option key={category.id} value={category.id}>
                                    {category.name}
                                </option>
                            ))}
                        </select>
                    </Field>

                    <Field label="Description" htmlFor="product-description" hint="Optional">
                        <textarea
                            id="product-description"
                            value={form.description}
                            onChange={(event) =>
                                setForm((prev) => ({ ...prev, description: event.target.value }))
                            }
                            maxLength={5000}
                            rows={3}
                            className={textareaClass}
                        />
                    </Field>

                    <Field label="Price" htmlFor="product-price" error={fieldErrors.price}>
                        <input
                            id="product-price"
                            type="number"
                            min="0"
                            step="0.01"
                            value={form.price}
                            onChange={(event) => {
                                setForm((prev) => ({ ...prev, price: event.target.value }));
                                if (fieldErrors.price) {
                                    setFieldErrors((prev) => ({ ...prev, price: '' }));
                                }
                            }}
                            placeholder="120"
                            className={inputClass}
                        />
                    </Field>

                    <div className="grid grid-cols-2 gap-3">
                        <Field label="Price label" htmlFor="product-price-label" hint="e.g. per scoop">
                            <input
                                id="product-price-label"
                                value={form.price_label}
                                onChange={(event) =>
                                    setForm((prev) => ({ ...prev, price_label: event.target.value }))
                                }
                                maxLength={100}
                                className={inputClass}
                            />
                        </Field>

                        <Field label="Price tag" htmlFor="product-price-tag" hint="e.g. Bestseller">
                            <input
                                id="product-price-tag"
                                value={form.price_tag}
                                onChange={(event) =>
                                    setForm((prev) => ({ ...prev, price_tag: event.target.value }))
                                }
                                maxLength={100}
                                className={inputClass}
                            />
                        </Field>
                    </div>

                    <Field label="Tags" htmlFor="product-tags" hint="Separate with commas">
                        <input
                            id="product-tags"
                            value={form.tags}
                            onChange={(event) =>
                                setForm((prev) => ({ ...prev, tags: event.target.value }))
                            }
                            placeholder="classic, pistachio, cold"
                            className={inputClass}
                        />
                    </Field>

                    <div>
                        <span className={labelClass}>Visibility</span>
                        <div className="grid gap-2 sm:grid-cols-3">
                            {[
                                { key: 'is_active', label: 'Active' },
                                { key: 'is_available', label: 'Available' },
                                { key: 'is_featured', label: 'Featured' },
                            ].map((toggle) => (
                                <label
                                    key={toggle.key}
                                    htmlFor={`product-${toggle.key}`}
                                    className="flex h-11 cursor-pointer items-center gap-2.5 rounded-xl border border-line-strong bg-white px-3"
                                >
                                    <input
                                        id={`product-${toggle.key}`}
                                        type="checkbox"
                                        checked={form[toggle.key]}
                                        onChange={(event) =>
                                            setForm((prev) => ({
                                                ...prev,
                                                [toggle.key]: event.target.checked,
                                            }))
                                        }
                                        className="h-4 w-4 accent-honey-deep"
                                    />
                                    <span className="text-[12.5px] font-semibold text-ink">
                                        {toggle.label}
                                    </span>
                                </label>
                            ))}
                        </div>
                    </div>

                    <ImageUploadField
                        id="product-image"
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
                        ? 'Delete product?'
                        : pending?.kind === 'update'
                            ? 'Save changes?'
                            : 'Create product?'
                }
                message={
                    !pending
                        ? ''
                        : pending.kind === 'create'
                            ? `Create this product? “${pending.payload.name}” will be added to the website menu.`
                            : pending.kind === 'update'
                                ? `Save changes? You are about to update “${pending.payload.name}”.`
                                : `Delete “${pending.record.name}”? It will be permanently removed from the website menu.`
                }
                confirmLabel={
                    pending?.kind === 'delete'
                        ? 'Delete product'
                        : pending?.kind === 'update'
                            ? 'Save changes'
                            : 'Create product'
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
