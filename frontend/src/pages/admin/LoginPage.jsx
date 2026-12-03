import { useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';

import { useAuth } from '../../features/auth/AuthContext';
import { AuthAlert, AuthButton, AuthField, AuthHeading } from '../../features/auth/AuthUI';
import { getAuthErrorMessage } from '../../features/auth/authMessages';
import { resolveAdminRedirect } from '../../features/auth/redirect';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export default function LoginPage() {
    const { login } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();

    const emailRef = useRef(null);
    const passwordRef = useRef(null);

    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [fieldErrors, setFieldErrors] = useState({});
    const [formError, setFormError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    async function handleSubmit(event) {
        event.preventDefault();
        if (submitting) return; // duplicate-submission guard

        const trimmedEmail = email.trim();
        const nextErrors = {};

        if (!trimmedEmail) nextErrors.email = 'Enter your email address.';
        else if (!EMAIL_PATTERN.test(trimmedEmail)) nextErrors.email = 'Enter a valid email address.';

        if (!password) nextErrors.password = 'Enter your password.';

        setFieldErrors(nextErrors);
        setFormError('');

        if (nextErrors.email) {
            emailRef.current?.focus();
            return;
        }

        if (nextErrors.password) {
            passwordRef.current?.focus();
            return;
        }

        setSubmitting(true);

        try {
            await login({ email: trimmedEmail, password });
            navigate(resolveAdminRedirect(location.state?.from), { replace: true });
        } catch (error) {
            setFormError(getAuthErrorMessage(error));
            setSubmitting(false);
        }
    }

    return (
        <>
            <AuthHeading
                accent="hello again"
                title="Welcome back"
                description="Sign in to look after the menu, photos and specials."
            />

            <AuthAlert>{formError}</AuthAlert>

            <form onSubmit={handleSubmit} noValidate className="grid gap-4">
                <AuthField
                    id="admin-email"
                    label="Email address"
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    autoCapitalize="none"
                    spellCheck={false}
                    placeholder="you@frostypearls.com"
                    value={email}
                    inputRef={emailRef}
                    error={fieldErrors.email}
                    onChange={(event) => {
                        setEmail(event.target.value);
                        if (fieldErrors.email) setFieldErrors((prev) => ({ ...prev, email: '' }));
                        if (formError) setFormError('');
                    }}
                />

                <AuthField
                    id="admin-password"
                    label="Password"
                    type="password"
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    value={password}
                    inputRef={passwordRef}
                    error={fieldErrors.password}
                    onChange={(event) => {
                        setPassword(event.target.value);
                        if (fieldErrors.password) setFieldErrors((prev) => ({ ...prev, password: '' }));
                        if (formError) setFormError('');
                    }}
                    action={
                        <Link
                            to="/admin/forgot-password"
                            className="rounded-md text-[13px] font-extrabold text-berry hover:underline hover:underline-offset-[3px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-berry"
                        >
                            Forgot password?
                        </Link>
                    }
                />

                <AuthButton
                    type="submit"
                    loading={submitting}
                    loadingLabel="Signing in…"
                    className="mt-1"
                >
                    Sign in
                </AuthButton>
            </form>
        </>
    );
}
