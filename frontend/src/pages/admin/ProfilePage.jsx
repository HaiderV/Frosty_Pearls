import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { adminApi } from '../../services/api';
import { apiClient } from '../../services/apiClient';
import { useAuth } from '../../features/auth/AuthContext';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import PasswordStrengthMeter, { validateStrongPassword } from '../../components/common/PasswordStrengthMeter';
import StatusToast from '../../components/common/StatusToast';
import {
    ErrorBanner,
    Field,
    PageHeader,
    StatusPill,
    inputClass,
} from '../../components/common/PageState';

const EMPTY_FORM = {
    currentPassword: '',
    newPassword: '',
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

function formatRole(role) {
    if (!role) return 'Administrator';
    return role.charAt(0).toUpperCase() + role.slice(1);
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

function PasswordField({ id, label, hint, value, onChange, error, autoComplete, children }) {
    const [revealed, setRevealed] = useState(false);

    return (
        <Field label={label} htmlFor={id} hint={hint} error={error}>
            <div className="relative">
                <input
                    id={id}
                    type={revealed ? 'text' : 'password'}
                    autoComplete={autoComplete}
                    value={value}
                    onChange={onChange}
                    className={`${inputClass} pr-12`}
                />

                <button
                    type="button"
                    onClick={() => setRevealed((current) => !current)}
                    aria-label={revealed ? 'Hide password' : 'Show password'}
                    aria-pressed={revealed}
                    className="absolute right-1 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-lg text-ink-faint transition hover:bg-blush-wash hover:text-berry focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-berry"
                >
                    <EyeIcon open={revealed} />
                </button>
            </div>
            {children}
        </Field>
    );
}

export default function ProfilePage() {
    const { admin, refreshSession, logout } = useAuth();
    const navigate = useNavigate();

    const [profile, setProfile] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const [form, setForm] = useState(EMPTY_FORM);
    const [fieldErrors, setFieldErrors] = useState({});

    const [confirmOpen, setConfirmOpen] = useState(false);
    const [deleteOpen, setDeleteOpen] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [toast, setToast] = useState(null);

    const loadProfile = useCallback(async () => {
        setLoading(true);
        setError('');

        try {
            const response = await adminApi.getMe();
            const data = response?.data ?? response;
            setProfile(data ?? admin ?? null);
        } catch (err) {
            setError(err?.message || 'We could not load your profile.');
        } finally {
            setLoading(false);
        }
    }, [admin]);

    useEffect(() => {
        loadProfile();
    }, [loadProfile]);

    function updateField(key, value) {
        setForm((prev) => ({ ...prev, [key]: value }));
        if (fieldErrors[key]) setFieldErrors((prev) => ({ ...prev, [key]: '' }));
    }

    function validate() {
        const errors = {};

        if (!form.currentPassword) {
            errors.currentPassword = 'Enter your current password.';
        }

        const strengthError = validateStrongPassword(form.newPassword);
        if (strengthError) {
            errors.newPassword = strengthError;
        } else if (form.newPassword === form.currentPassword) {
            errors.newPassword = 'Your new password must be different from the current one.';
        }

        if (!form.confirmPassword) {
            errors.confirmPassword = 'Re-enter the new password.';
        } else if (form.confirmPassword !== form.newPassword) {
            errors.confirmPassword = 'Passwords don’t match.';
        }

        return errors;
    }

    function handleSubmit(event) {
        event.preventDefault();

        const errors = validate();
        setFieldErrors(errors);

        if (Object.keys(errors).length > 0) return;

        setConfirmOpen(true);
    }

    async function handleConfirm() {
        if (submitting) return;

        setSubmitting(true);

        try {
            await apiClient.post('/api/auth/change-password', {
                currentPassword: form.currentPassword,
                newPassword: form.newPassword,
                revokeOtherSessions: true,
            });

            // Better Auth issues a fresh cookie for this browser; re-verify it.
            await refreshSession();

            setConfirmOpen(false);
            setForm(EMPTY_FORM);
            setFieldErrors({});
            setToast({ type: 'success', message: 'Your password has been updated.' });
        } catch (err) {
            setConfirmOpen(false);

            if (err?.status === 400 || err?.status === 401) {
                setFieldErrors({
                    currentPassword: 'That password doesn’t match our records.',
                });
                setToast({ type: 'error', message: 'Your current password is incorrect.' });
            } else {
                setToast({
                    type: 'error',
                    message: err?.message || 'Could not update your password. Please try again.',
                });
            }
        } finally {
            setSubmitting(false);
        }
    }

    async function handleDeactivateAccount() {
        if (deleting) return;

        setDeleting(true);

        try {
            await apiClient.post('/api/admin/me/deactivate');
            await logout();
            navigate('/admin/login', { replace: true });
        } catch (err) {
            setDeleteOpen(false);
            setToast({
                type: 'error',
                message: err?.message || 'Could not deactivate your account.',
            });
        } finally {
            setDeleting(false);
        }
    }

    const initial = (profile?.name || profile?.email || 'A').charAt(0).toUpperCase();

    return (
        <div>
            <PageHeader
                eyebrow="Account"
                title="Profile"
                description="View your administrator account details and manage your password."
            />

            {/* ---------------- Profile information ---------------- */}
            <section aria-labelledby="profile-details-title" className="mb-4">
                <div className="rounded-2xl border border-line bg-white p-4 sm:p-5">
                    <h2 id="profile-details-title" className="sr-only">
                        Profile information
                    </h2>

                    {loading ? (
                        <div>
                            <div className="flex items-center gap-3">
                                <div className="h-12 w-12 animate-pulse rounded-full bg-line" />
                                <div className="flex-1">
                                    <div className="h-3 w-1/3 animate-pulse rounded bg-line" />
                                    <div className="mt-2 h-2.5 w-1/2 animate-pulse rounded bg-line/70" />
                                </div>
                            </div>
                            <div className="mt-4 grid gap-3 sm:grid-cols-2">
                                {[0, 1, 2, 3].map((row) => (
                                    <div key={row} className="h-16 animate-pulse rounded-xl bg-line/60" />
                                ))}
                            </div>
                        </div>
                    ) : error ? (
                        <ErrorBanner message={error} onRetry={loadProfile} />
                    ) : (
                        <>
                            <div className="flex items-center gap-3">
                                <span
                                    aria-hidden="true"
                                    className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-honey-soft text-[17px] font-extrabold uppercase text-ink"
                                >
                                    {initial}
                                </span>

                                <div className="min-w-0">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <p className="truncate text-[15px] font-bold text-ink">
                                            {profile?.name || 'Administrator'}
                                        </p>
                                        <StatusPill
                                            tone={profile?.is_active ? 'success' : 'neutral'}
                                        >
                                            {profile?.is_active ? 'Active' : 'Inactive'}
                                        </StatusPill>
                                    </div>
                                    <p className="mt-0.5 truncate text-[12.5px] text-ink-soft">
                                        {profile?.email || '—'}
                                    </p>
                                </div>
                            </div>

                            <dl className="mt-4 grid gap-3 sm:grid-cols-2">
                                <div className="rounded-xl bg-cream/70 px-3.5 py-3">
                                    <dt className="text-[10.5px] font-extrabold uppercase tracking-[0.1em] text-ink-faint">
                                        Full name
                                    </dt>
                                    <dd className="mt-0.5 break-words text-[13.5px] font-semibold text-ink">
                                        {profile?.name || '—'}
                                    </dd>
                                </div>

                                <div className="rounded-xl bg-cream/70 px-3.5 py-3">
                                    <dt className="text-[10.5px] font-extrabold uppercase tracking-[0.1em] text-ink-faint">
                                        Email address
                                    </dt>
                                    <dd className="mt-0.5 break-words text-[13.5px] font-semibold text-ink">
                                        {profile?.email || '—'}
                                    </dd>
                                </div>

                                <div className="rounded-xl bg-cream/70 px-3.5 py-3">
                                    <dt className="text-[10.5px] font-extrabold uppercase tracking-[0.1em] text-ink-faint">
                                        Role
                                    </dt>
                                    <dd className="mt-0.5 text-[13.5px] font-semibold text-ink">
                                        {formatRole(profile?.role)}
                                    </dd>
                                </div>

                                <div className="rounded-xl bg-cream/70 px-3.5 py-3">
                                    <dt className="text-[10.5px] font-extrabold uppercase tracking-[0.1em] text-ink-faint">
                                        Member since
                                    </dt>
                                    <dd className="mt-0.5 text-[13.5px] font-semibold text-ink">
                                        {formatDate(profile?.created_at)}
                                    </dd>
                                </div>
                            </dl>

                        </>
                    )}
                </div>
            </section>

            {/* ---------------- Change password ---------------- */}
            <section aria-labelledby="change-password-title">
                <div className="rounded-2xl border border-line bg-white p-4 sm:p-5">
                    <h2 id="change-password-title" className="text-[15px] font-bold text-ink">
                        Change password
                    </h2>
                    <p className="mt-1 text-[12.5px] leading-relaxed text-ink-soft">
                        Updating your password signs you out everywhere else, keeping only this
                        browser signed in.
                    </p>

                    <form onSubmit={handleSubmit} className="mt-4 grid gap-4" noValidate>
                        <PasswordField
                            id="current-password"
                            label="Current password"
                            autoComplete="current-password"
                            value={form.currentPassword}
                            error={fieldErrors.currentPassword}
                            onChange={(event) => updateField('currentPassword', event.target.value)}
                        />

                        <PasswordField
                            id="new-password"
                            label="New password"
                            hint="8+ chars with uppercase, lowercase, number & special character"
                            autoComplete="new-password"
                            value={form.newPassword}
                            error={fieldErrors.newPassword}
                            onChange={(event) => updateField('newPassword', event.target.value)}
                        >
                            <PasswordStrengthMeter
                                password={form.newPassword}
                                show={form.newPassword.length > 0}
                            />
                        </PasswordField>

                        <PasswordField
                            id="confirm-password"
                            label="Confirm new password"
                            autoComplete="new-password"
                            value={form.confirmPassword}
                            error={fieldErrors.confirmPassword}
                            onChange={(event) => updateField('confirmPassword', event.target.value)}
                        />

                        <div className="flex justify-end">
                            <button
                                type="submit"
                                className="h-11 w-full rounded-xl bg-honey px-4 text-[13px] font-extrabold text-ink shadow-[0_2px_0_var(--color-honey-deep)] transition hover:brightness-[1.03] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-berry sm:w-auto"
                            >
                                Update password
                            </button>
                        </div>
                    </form>
                </div>
            </section>

            {/* ---------------- Deactivate account (admins only) ---------------- */}
            {profile?.role !== 'owner' ? (
                <section aria-labelledby="deactivate-account-title" className="mt-4">
                    <div className="rounded-2xl border border-danger-line bg-white p-4 sm:p-5">
                        <h2 id="deactivate-account-title" className="text-[15px] font-bold text-danger">
                            Deactivate account
                        </h2>
                        <p className="mt-1 text-[12.5px] leading-relaxed text-ink-soft">
                            Deactivate your administrator account and sign out immediately. Only the
                            Owner can reactivate your account later.
                        </p>

                        <div className="mt-4 flex justify-end">
                            <button
                                type="button"
                                onClick={() => setDeleteOpen(true)}
                                className="h-11 w-full rounded-xl border border-danger-line bg-white px-4 text-[13px] font-bold text-danger transition hover:bg-danger-bg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-berry sm:w-auto"
                            >
                                Deactivate my account
                            </button>
                        </div>
                    </div>
                </section>
            ) : null}

            <ConfirmDialog
                open={confirmOpen}
                title="Change password?"
                message="Your administrator account password will be updated and any other active sessions will be signed out. Do you want to continue?"
                confirmLabel="Update password"
                tone="default"
                isSubmitting={submitting}
                onCancel={() => setConfirmOpen(false)}
                onConfirm={handleConfirm}
            />

            <ConfirmDialog
                open={deleteOpen}
                title="Deactivate your account?"
                message="Your administrator account will be deactivated and you will be signed out immediately. Only the Owner can reactivate it."
                confirmLabel="Deactivate account"
                tone="danger"
                isSubmitting={deleting}
                onCancel={() => setDeleteOpen(false)}
                onConfirm={handleDeactivateAccount}
            />

            <StatusToast toast={toast} onDismiss={() => setToast(null)} />
        </div>
    );
}
