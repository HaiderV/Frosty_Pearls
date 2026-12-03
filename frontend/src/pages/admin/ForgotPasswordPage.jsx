import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';

import { authApi } from '../../services/api';
import { AuthAlert, AuthButton, AuthField, AuthHeading } from '../../features/auth/AuthUI';
import { CONNECTION_ERROR } from '../../features/auth/AuthMessages';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export default function ForgotPasswordPage() {
    const emailRef = useRef(null);

    const [email, setEmail] = useState('');
    const [fieldError, setFieldError] = useState('');
    const [formError, setFormError] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [sentTo, setSentTo] = useState('');

    async function handleSubmit(event) {
        event.preventDefault();
        if (submitting) return;

        const trimmedEmail = email.trim();

        if (!EMAIL_PATTERN.test(trimmedEmail)) {
            setFieldError('Enter a valid email address.');
            emailRef.current?.focus();
            return;
        }

        setFieldError('');
        setFormError('');
        setSubmitting(true);

        try {
            await authApi.forgotPassword({
                email: trimmedEmail,
                redirectTo: `${window.location.origin}/admin/reset-password`,
            });
            setSentTo(trimmedEmail);
        } catch (error) {
            if (error?.status === 0) {
                setFormError(CONNECTION_ERROR);
            } else if (error?.status === 400) {
                // Backend pre-check: email is not a registered active admin
                const message = error?.data?.message ?? 'The entered email is invalid.';
                setFieldError(message);
                emailRef.current?.focus();
            } else if (error?.status >= 500) {
                setFormError('Something went wrong on our side. Please try again.');
            } else {
                setFormError('Something went wrong. Please try again.');
            }
        } finally {
            setSubmitting(false);
        }
    }

    if (sentTo) {
        return (
            <>
                <div className="mb-[18px] grid h-[58px] w-[58px] place-items-center rounded-[20px] border-[1.5px] border-[#f5de9e] bg-honey-soft text-ink">
                    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                        <rect x="2.8" y="5" width="18.4" height="14" rx="3" stroke="currentColor" strokeWidth="1.8" />
                        <path
                            d="m4.5 8 6.4 4.7a2 2 0 0 0 2.2 0L19.5 8"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                        />
                    </svg>
                </div>

                <AuthHeading
                    title="Check your inbox"
                    description="If an admin account exists for this address, a reset link is on its way. Give it a minute."
                />

                <p className="-mt-2 mb-6 break-words rounded-[14px] bg-cream px-3.5 py-2.5 text-[13.5px] font-semibold text-ink">
                    {sentTo}
                </p>

                <Link
                    to="/admin/login"
                    className="inline-flex h-14 w-full items-center justify-center rounded-[15px] border-[1.5px] border-line-strong bg-white text-base font-bold text-ink transition hover:border-[#d9bba6] hover:bg-blush-wash focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-blush-deep"
                >
                    Back to sign in
                </Link>
            </>
        );
    }

    return (
        <>
            <Link
                to="/admin/login"
                className="-ml-2 mb-4 inline-flex items-center gap-1.5 rounded-[11px] px-2 py-2 text-[13.5px] font-extrabold text-ink-soft transition hover:bg-blush-wash hover:text-berry"
            >
                <svg width="15" height="15" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                    <path
                        d="M11.5 4.5 6 10l5.5 5.5"
                        stroke="currentColor"
                        strokeWidth="2.1"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    />
                </svg>
                Back to sign in
            </Link>

            <AuthHeading
                accent="no worries"
                title="Reset your password"
                description="Pop in the email tied to your admin account and we'll send a reset link."
            />

            <AuthAlert>{formError}</AuthAlert>

            <form onSubmit={handleSubmit} noValidate className="grid gap-4">
                <AuthField
                    id="reset-email"
                    label="Email address"
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    autoCapitalize="none"
                    spellCheck={false}
                    placeholder="you@frostypearls.com"
                    value={email}
                    inputRef={emailRef}
                    error={fieldError}
                    onChange={(event) => {
                        setEmail(event.target.value);
                        if (fieldError) setFieldError('');
                        if (formError) setFormError('');
                    }}
                />

                <AuthButton
                    type="submit"
                    loading={submitting}
                    loadingLabel="Sending…"
                    className="mt-1"
                >
                    Send reset link
                </AuthButton>
            </form>

            <p className="mt-5 text-center text-[12.5px] leading-relaxed text-ink-faint">
                The link expires in 30 minutes.
            </p>
        </>
    );
}
