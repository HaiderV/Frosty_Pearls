import { useCallback, useEffect, useMemo, useState } from 'react';

import { adminApi } from '../../services/api';
import { apiClient } from '../../services/apiClient';
import { useAuth } from '../../features/auth/AuthContext';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import Modal from '../../components/common/Modal';
import PasswordStrengthMeter, { validateStrongPassword } from '../../components/common/PasswordStrengthMeter';
import StatusToast from '../../components/common/StatusToast';
import {
    EmptyState,
    ErrorBanner,
    Field,
    PageHeader,
    SkeletonList,
    StatusPill,
    inputClass,
    selectClass,
} from '../../components/common/PageState';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const EMPTY_FORM = {
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
};

function formatDate(value) {
    if (!value) return '—';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '—';
    return date.toLocaleDateString(undefined, {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
    });
}

function EyeIcon({ open }) {
    if (open) {
        return (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M3 3l18 18" />
                <path d="M10.6 6.1A8.9 8.9 0 0 1 12 6c6 0 9.5 6 9.5 6a17 17 0 0 1-3.1 3.9M6.4 7.6A16.8 16.8 0 0 0 2.5 12S6 18 12 18a9.4 9.4 0 0 0 3.6-.7" />
                <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
            </svg>
        );
    }

    return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M2.5 12S6 5.8 12 5.8 21.5 12 21.5 12 18 18.2 12 18.2 2.5 12 2.5 12Z" />
            <circle cx="12" cy="12" r="2.9" />
        </svg>
    );
}

export default function AdminAccountsPage() {
    const { admin: currentAdmin } = useAuth();

    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const [search, setSearch] = useState('');
    const [status, setStatus] = useState('all');

    const [modalOpen, setModalOpen] = useState(false);
    const [form, setForm] = useState(EMPTY_FORM);
    const [fieldErrors, setFieldErrors] = useState({});
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    const [pending, setPending] = useState(null);
    const [submitting, setSubmitting] = useState(false);
    const [toast, setToast] = useState(null);

    const loadAccounts = useCallback(async () => {
        setLoading(true);
        setError('');

        try {
            const response = await adminApi.listAccounts();
            const list = Array.isArray(response?.data)
                ? response.data
                : Array.isArray(response?.accounts)
                    ? response.accounts
                    : [];

            setItems(list);
        } catch (err) {
            setError(err?.message || 'We could not load the admin accounts.');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadAccounts();
    }, [loadAccounts]);

    const activeCount = items.filter((account) => account.is_active).length;
    const isOwner = currentAdmin?.role === 'owner';

    const visibleAccounts = useMemo(() => {
        const term = search.trim().toLowerCase();

        return items
            .filter((account) => {
                if (!term) return true;
                return (
                    (account.name ?? '').toLowerCase().includes(term) ||
                    (account.email ?? '').toLowerCase().includes(term)
                );
            })
            .filter((account) => {
                if (status === 'all') return true;
                return status === 'active' ? account.is_active : !account.is_active;
            })
            .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    }, [items, search, status]);

    const hasFilters = Boolean(search.trim() || status !== 'all');

    function clearFilters() {
        setSearch('');
        setStatus('all');
    }

    /* ----------------------------- modal ----------------------------- */

    function openModal() {
        setForm(EMPTY_FORM);
        setFieldErrors({});
        setShowPassword(false);
        setShowConfirmPassword(false);
        setModalOpen(true);
    }

    function closeModal() {
        setModalOpen(false);
        setForm(EMPTY_FORM);
        setFieldErrors({});
        setShowPassword(false);
        setShowConfirmPassword(false);
    }

    function updateField(key, value) {
        setForm((prev) => ({ ...prev, [key]: value }));
        if (fieldErrors[key]) setFieldErrors((prev) => ({ ...prev, [key]: '' }));
    }

    function validate() {
        const errors = {};
        const name = form.name.trim();
        const email = form.email.trim();

        if (!name) errors.name = 'Enter the administrator’s full name.';
        else if (name.length < 2 || name.length > 100)
            errors.name = 'Name must be between 2 and 100 characters.';

        if (!email) errors.email = 'Enter an email address.';
        else if (!EMAIL_PATTERN.test(email)) errors.email = 'Enter a valid email address.';

        const passwordErr = validateStrongPassword(form.password);
        if (passwordErr) errors.password = passwordErr;

        if (!form.confirmPassword) errors.confirmPassword = 'Re-enter the password.';
        else if (form.confirmPassword !== form.password)
            errors.confirmPassword = 'Passwords don’t match.';

        return errors;
    }

    function handleSubmit(event) {
        event.preventDefault();

        const errors = validate();
        setFieldErrors(errors);

        if (Object.keys(errors).length > 0) return;

        setPending({ kind: 'create' });
    }

    /* ---------------------------- actions ---------------------------- */

    async function handleConfirm() {
        if (!pending || submitting) return;

        setSubmitting(true);

        if (pending.kind === 'create') {
            const name = form.name.trim();
            const email = form.email.trim();

            try {
                await adminApi.createAccount({ name, email, password: form.password });

                setPending(null);
                closeModal();
                setToast({ type: 'success', message: `${name} can now sign in to the admin panel.` });
                await loadAccounts();
            } catch (err) {
                // Keep the modal open with the non-sensitive fields intact.
                setPending(null);
                setToast({
                    type: 'error',
                    message:
                        err?.status === 409
                            ? 'An administrator with this email already exists.'
                            : err?.message || 'Could not create the account. Please try again.',
                });
            } finally {
                setSubmitting(false);
            }

            return;
        }

        const { account } = pending;

        if (pending.kind === 'delete') {
            try {
                await apiClient.delete(`/api/admin/accounts/${account.id}`);
                setPending(null);
                setToast({ type: 'success', message: `${account.name} was permanently deleted.` });
                await loadAccounts();
            } catch (err) {
                setPending(null);
                setToast({ type: 'error', message: err?.message || 'Could not delete this account.' });
            } finally {
                setSubmitting(false);
            }
            return;
        }

        const isActive = pending.kind === 'activate';

        try {
            await apiClient.patch(`/api/admin/accounts/${account.id}/status`, { isActive });

            setPending(null);
            setToast({
                type: 'success',
                message: isActive
                    ? `${account.name} can sign in again.`
                    : `${account.name} no longer has access.`,
            });
            await loadAccounts();
        } catch (err) {
            setToast({ type: 'error', message: err?.message || 'Could not update this account.' });
        } finally {
            setSubmitting(false);
        }
    }

    function dialogProps() {
        if (!pending) {
            return { title: '', message: '', confirmLabel: 'Confirm', tone: 'default' };
        }

        if (pending.kind === 'create') {
            return {
                title: 'Create this administrator?',
                message: (
                    <span>
                        <strong className="text-ink">{form.name.trim()}</strong> (
                        {form.email.trim()}) will get full access to the Frosty Pearls admin
                        panel, including products, gallery and other administrators.
                    </span>
                ),
                confirmLabel: 'Create administrator',
                tone: 'default',
            };
        }

        const { account } = pending;

        if (pending.kind === 'delete') {
            return {
                title: 'Delete administrator account?',
                message: (
                    <span>
                        <strong className="text-ink">{account.name}</strong> ({account.email}) will
                        be permanently deleted and will no longer be able to access the admin panel.
                        This action cannot be undone.
                    </span>
                ),
                confirmLabel: 'Delete permanently',
                tone: 'danger',
            };
        }

        if (pending.kind === 'activate') {
            return {
                title: 'Reactivate this account?',
                message: (
                    <span>
                        <strong className="text-ink">{account.name}</strong> ({account.email}) will
                        regain access to the admin panel and be able to sign in again.
                    </span>
                ),
                confirmLabel: 'Reactivate',
                tone: 'default',
            };
        }

        return {
            title: 'Deactivate this account?',
            message: (
                <span>
                    <strong className="text-ink">{account.name}</strong> ({account.email}) will lose
                    access to the admin panel immediately and any active sessions will be revoked.
                    Their account and history are kept — you can reactivate them later.
                </span>
            ),
            confirmLabel: 'Deactivate',
            tone: 'danger',
        };
    }

    const dialog = dialogProps();

    return (
        <div>
            <PageHeader
                eyebrow="Access control"
                title="Admin Accounts"
                description="Manage who has administrator access to the Frosty Pearls console."
                actions={
                    isOwner ? (
                        <button
                            type="button"
                            onClick={openModal}
                            className="inline-flex h-11 items-center gap-2 rounded-xl bg-honey px-4 text-[13px] font-extrabold text-ink shadow-[0_2px_0_var(--color-honey-deep)] transition hover:brightness-[1.03] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-berry"
                        >
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                                <path d="M12 5.5v13M5.5 12h13" />
                            </svg>
                            Add administrator
                        </button>
                    ) : null
                }
            />

            <div className="mb-4 flex flex-col gap-2 sm:flex-row">
                <input
                    type="search"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search by name or email…"
                    aria-label="Search administrators"
                    className={inputClass}
                />

                <select
                    value={status}
                    onChange={(event) => setStatus(event.target.value)}
                    aria-label="Filter by status"
                    className={`${selectClass} sm:w-44`}
                >
                    <option value="all">All accounts</option>
                    <option value="active">Active only</option>
                    <option value="inactive">Inactive only</option>
                </select>
            </div>

            {error ? <ErrorBanner message={error} onRetry={loadAccounts} /> : null}

            {loading ? (
                <SkeletonList count={4} />
            ) : visibleAccounts.length === 0 ? (
                hasFilters ? (
                    <EmptyState
                        title="No accounts match"
                        description="Try a different search term or clear the status filter."
                        action={
                            <button
                                type="button"
                                onClick={clearFilters}
                                className="h-11 rounded-xl bg-honey px-4 text-[13px] font-extrabold text-ink shadow-[0_2px_0_var(--color-honey-deep)]"
                            >
                                Clear filters
                            </button>
                        }
                    />
                ) : (
                    <EmptyState
                        title="No administrators yet"
                        description="Add an administrator to give someone access to the console."
                        action={
                            <button
                                type="button"
                                onClick={openModal}
                                className="h-11 rounded-xl bg-honey px-4 text-[13px] font-extrabold text-ink shadow-[0_2px_0_var(--color-honey-deep)]"
                            >
                                Add administrator
                            </button>
                        }
                    />
                )
            ) : (
                <ul className="grid gap-3">
                    {visibleAccounts.map((account) => {
                        const isCurrent = account.id === currentAdmin?.id;
                        const isLastActive = account.is_active && activeCount <= 1;
                        const blockDeactivate = isCurrent || isLastActive;

                        return (
                            <li
                                key={account.id}
                                className="rounded-2xl border border-line bg-white p-4"
                            >
                                <div className="flex items-start gap-3">
                                    <span
                                        aria-hidden="true"
                                        className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-honey-soft text-[15px] font-extrabold uppercase text-ink"
                                    >
                                        {(account.name ?? account.email ?? '?').charAt(0)}
                                    </span>

                                    <div className="min-w-0 flex-1">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <p className="truncate text-[14px] font-bold text-ink">
                                                {account.name || 'Unnamed admin'}
                                            </p>

                                            {account.role === 'owner' ? (
                                                <span className="inline-flex shrink-0 items-center rounded-full bg-honey px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.08em] text-ink">
                                                    Owner
                                                </span>
                                            ) : (
                                                <span className="inline-flex shrink-0 items-center rounded-full bg-cream-deep px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.08em] text-ink-soft">
                                                    Admin
                                                </span>
                                            )}

                                            {isCurrent ? (
                                                <span className="inline-flex shrink-0 items-center rounded-full border border-honey-deep bg-honey-soft px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.08em] text-ink">
                                                    You
                                                </span>
                                            ) : null}

                                            <StatusPill
                                                tone={account.is_active ? 'success' : 'neutral'}
                                            >
                                                {account.is_active ? 'Active' : 'Inactive'}
                                            </StatusPill>
                                        </div>

                                        <p className="mt-1 truncate text-[12.5px] text-ink-soft">
                                            {account.email}
                                        </p>

                                        <p className="mt-1 text-[11.5px] text-ink-faint">
                                            Added {formatDate(account.created_at)}
                                        </p>
                                    </div>
                                </div>

                                {isOwner && account.role !== 'owner' ? (
                                    <div className="mt-3 grid gap-2 sm:grid-cols-2">
                                        {account.is_active ? (
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setPending({ kind: 'deactivate', account })
                                                }
                                                disabled={blockDeactivate}
                                                title={
                                                    isCurrent
                                                        ? 'You cannot deactivate your own account.'
                                                        : isLastActive
                                                            ? 'At least one administrator must stay active.'
                                                            : undefined
                                                }
                                                className="h-11 w-full rounded-xl border border-line-strong bg-white text-[12.5px] font-bold text-ink transition hover:bg-blush-wash focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-berry disabled:cursor-not-allowed disabled:text-ink-faint disabled:hover:bg-white"
                                            >
                                                {isCurrent ? 'Current account' : 'Deactivate'}
                                            </button>
                                        ) : (
                                            <button
                                                type="button"
                                                onClick={() => setPending({ kind: 'activate', account })}
                                                className="h-11 w-full rounded-xl border border-honey-deep bg-honey-soft text-[12.5px] font-bold text-ink transition hover:brightness-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-berry"
                                            >
                                                Reactivate
                                            </button>
                                        )}

                                        <button
                                            type="button"
                                            onClick={() => setPending({ kind: 'delete', account })}
                                            disabled={blockDeactivate}
                                            title={
                                                isCurrent
                                                    ? 'You cannot delete your own account.'
                                                    : isLastActive
                                                        ? 'At least one administrator must stay active.'
                                                        : undefined
                                            }
                                            className="h-11 w-full rounded-xl border border-danger-line bg-white text-[12.5px] font-bold text-danger transition hover:bg-danger-bg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-berry disabled:cursor-not-allowed disabled:border-line-strong disabled:text-ink-faint disabled:hover:bg-white"
                                        >
                                            Delete
                                        </button>

                                        {account.is_active && isLastActive && !isCurrent ? (
                                            <p className="sm:col-span-2 text-[11.5px] text-ink-faint">
                                                At least one administrator must stay active.
                                            </p>
                                        ) : null}
                                    </div>
                                ) : null}
                            </li>
                        );
                    })}
                </ul>
            )}

            {/* Create administrator */}
            <Modal
                open={modalOpen}
                onClose={closeModal}
                title="Add administrator"
                description="They will be able to sign in to the admin console immediately."
                footer={
                    <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                        <button
                            type="button"
                            onClick={closeModal}
                            className="h-11 rounded-xl border border-line-strong bg-white px-4 text-[13px] font-bold text-ink transition hover:bg-blush-wash focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-berry"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            form="admin-account-form"
                            className="h-11 rounded-xl bg-honey px-4 text-[13px] font-extrabold text-ink shadow-[0_2px_0_var(--color-honey-deep)] transition hover:brightness-[1.03] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-berry"
                        >
                            Create account
                        </button>
                    </div>
                }
            >
                <form id="admin-account-form" onSubmit={handleSubmit} className="grid gap-4" noValidate>
                    <Field label="Full name" htmlFor="admin-name" error={fieldErrors.name}>
                        <input
                            id="admin-name"
                            value={form.name}
                            onChange={(event) => updateField('name', event.target.value)}
                            autoComplete="off"
                            maxLength={100}
                            placeholder="Riya Sharma"
                            className={inputClass}
                        />
                    </Field>

                    <Field label="Email address" htmlFor="admin-email" error={fieldErrors.email}>
                        <input
                            id="admin-email"
                            type="email"
                            inputMode="email"
                            autoCapitalize="none"
                            spellCheck={false}
                            autoComplete="off"
                            value={form.email}
                            onChange={(event) => updateField('email', event.target.value)}
                            placeholder="riya@frostypearls.com"
                            className={inputClass}
                        />
                    </Field>

                    <Field
                        label="Password"
                        htmlFor="admin-password"
                        error={fieldErrors.password}
                        hint="8+ chars with uppercase, lowercase, number & special character"
                    >
                        <div className="relative">
                            <input
                                id="admin-password"
                                type={showPassword ? 'text' : 'password'}
                                autoComplete="new-password"
                                value={form.password}
                                onChange={(event) => updateField('password', event.target.value)}
                                className={`${inputClass} pr-12`}
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword((value) => !value)}
                                aria-label={showPassword ? 'Hide password' : 'Show password'}
                                aria-pressed={showPassword}
                                className="absolute right-1 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-lg text-ink-faint transition hover:bg-blush-wash hover:text-berry focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-berry"
                            >
                                <EyeIcon open={showPassword} />
                            </button>
                        </div>
                        <PasswordStrengthMeter password={form.password} show={form.password.length > 0} />
                    </Field>

                    <Field
                        label="Confirm password"
                        htmlFor="admin-confirm-password"
                        error={fieldErrors.confirmPassword}
                    >
                        <div className="relative">
                            <input
                                id="admin-confirm-password"
                                type={showConfirmPassword ? 'text' : 'password'}
                                autoComplete="new-password"
                                value={form.confirmPassword}
                                onChange={(event) =>
                                    updateField('confirmPassword', event.target.value)
                                }
                                className={`${inputClass} pr-12`}
                            />
                            <button
                                type="button"
                                onClick={() => setShowConfirmPassword((value) => !value)}
                                aria-label={
                                    showConfirmPassword ? 'Hide password' : 'Show password'
                                }
                                aria-pressed={showConfirmPassword}
                                className="absolute right-1 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-lg text-ink-faint transition hover:bg-blush-wash hover:text-berry focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-berry"
                            >
                                <EyeIcon open={showConfirmPassword} />
                            </button>
                        </div>
                    </Field>
                </form>
            </Modal>

            <ConfirmDialog
                open={Boolean(pending)}
                title={dialog.title}
                message={dialog.message}
                confirmLabel={dialog.confirmLabel}
                tone={dialog.tone}
                isSubmitting={submitting}
                onCancel={() => setPending(null)}
                onConfirm={handleConfirm}
            />

            <StatusToast toast={toast} onDismiss={() => setToast(null)} />
        </div>
    );
}
