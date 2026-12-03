import { useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';

import { authApi } from '../../services/api';
import { AuthAlert, AuthButton, AuthField, AuthHeading } from '../../features/auth/AuthUI';
import { CONNECTION_ERROR } from '../../features/auth/AuthMessages';

// ── Password strength ──────────────────────────────────────────────────────────
const PASSWORD_RULES = [
    { id: 'length',    label: 'At least 8 characters',          test: (p) => p.length >= 8 },
    { id: 'upper',     label: 'One uppercase letter (A–Z)',      test: (p) => /[A-Z]/.test(p) },
    { id: 'lower',     label: 'One lowercase letter (a–z)',      test: (p) => /[a-z]/.test(p) },
    { id: 'number',    label: 'One number (0–9)',                test: (p) => /[0-9]/.test(p) },
    { id: 'special',   label: 'One special character (!@#$…)',   test: (p) => /[^A-Za-z0-9]/.test(p) },
];

function getStrength(password) {
    if (!password) return { passed: 0, level: 'none' };
    const passed = PASSWORD_RULES.filter((r) => r.test(password)).length;
    const level =
        passed <= 1 ? 'weak' :
        passed <= 3 ? 'fair' :
        passed === 4 ? 'good' :
        'strong';
    return { passed, level };
}

const STRENGTH_META = {
    none:   { label: '',        bars: 0, color: '' },
    weak:   { label: 'Weak',   bars: 1, color: 'bg-red-500' },
    fair:   { label: 'Fair',   bars: 2, color: 'bg-orange-400' },
    good:   { label: 'Good',   bars: 3, color: 'bg-yellow-400' },
    strong: { label: 'Strong', bars: 4, color: 'bg-green-500' },
};

function PasswordStrengthMeter({ password, show }) {
    if (!show || !password) return null;
    const { passed, level } = getStrength(password);
    const meta = STRENGTH_META[level];

    return (
        <div className="mt-2 grid gap-2">
            {/* Bar row */}
            <div className="flex gap-1">
                {[1, 2, 3, 4].map((bar) => (
                    <div
                        key={bar}
                        className={[
                            'h-1.5 flex-1 rounded-full transition-all duration-300',
                            meta.bars >= bar ? meta.color : 'bg-line-strong',
                        ].join(' ')}
                    />
                ))}
                <span className={[
                    'ml-1 text-[11.5px] font-bold leading-none',
                    level === 'weak'   ? 'text-red-500'    :
                    level === 'fair'   ? 'text-orange-400' :
                    level === 'good'   ? 'text-yellow-500' :
                    level === 'strong' ? 'text-green-600'  : '',
                ].join(' ')}>
                    {meta.label}
                </span>
            </div>

            {/* Rule checklist */}
            <ul className="grid gap-[5px]">
                {PASSWORD_RULES.map((rule) => {
                    const ok = rule.test(password);
                    return (
                        <li key={rule.id} className={[
                            'flex items-center gap-[7px] text-[12px] font-medium transition-colors',
                            ok ? 'text-green-600' : 'text-ink-soft',
                        ].join(' ')}>
                            {ok ? (
                                <svg width="13" height="13" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                                    <circle cx="10" cy="10" r="8.5" fill="currentColor" opacity=".15" />
                                    <path d="m5.5 10.5 3 3 6-7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                </svg>
                            ) : (
                                <svg width="13" height="13" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                                    <circle cx="10" cy="10" r="8.5" stroke="currentColor" strokeWidth="1.5" opacity=".35" />
                                </svg>
                            )}
                            {rule.label}
                        </li>
                    );
                })}
            </ul>
        </div>
    );
}

function validatePassword(password) {
    const failed = PASSWORD_RULES.filter((r) => !r.test(password));
    if (failed.length === 0) return '';
    // Show the first unmet rule as the error
    if (!PASSWORD_RULES[0].test(password)) return 'Password must be at least 8 characters.';
    if (!PASSWORD_RULES[1].test(password)) return 'Add at least one uppercase letter (A–Z).';
    if (!PASSWORD_RULES[2].test(password)) return 'Add at least one lowercase letter (a–z).';
    if (!PASSWORD_RULES[3].test(password)) return 'Add at least one number (0–9).';
    if (!PASSWORD_RULES[4].test(password)) return 'Add at least one special character (!@#$…).';
    return '';
}

export default function ResetPasswordPage() {
    const [searchParams] = useSearchParams();
    const token = searchParams.get('token') || '';
    const linkError = searchParams.get('error');

    const passwordRef = useRef(null);

    const [password, setPassword] = useState('');
    const [confirmation, setConfirmation] = useState('');
    const [fieldErrors, setFieldErrors] = useState({});
    const [formError, setFormError] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [done, setDone] = useState(false);
    const [passwordFocused, setPasswordFocused] = useState(false);

    async function handleSubmit(event) {
        event.preventDefault();
        if (submitting) return;

        const nextErrors = {};

        if (!password) nextErrors.password = 'Choose a new password.';
        else {
            const strengthError = validatePassword(password);
            if (strengthError) nextErrors.password = strengthError;
        }

        if (!confirmation) nextErrors.confirmation = 'Re-enter your new password.';
        else if (confirmation !== password) nextErrors.confirmation = "Passwords don't match.";

        setFieldErrors(nextErrors);
        setFormError('');

        if (nextErrors.password) {
            passwordRef.current?.focus();
            return;
        }

        if (nextErrors.confirmation) return;

        setSubmitting(true);

        try {
            await authApi.resetPassword({ newPassword: password, token });
            setDone(true);
        } catch (error) {
            if (error?.status === 0) {
                setFormError(CONNECTION_ERROR);
            } else if (error?.status === 400 || error?.status === 401 || error?.status === 422) {
                setFormError('This reset link is invalid or has expired. Please request a new one.');
            } else {
                setFormError('Unable to update your password. Please try again.');
            }
        } finally {
            setSubmitting(false);
        }
    }

    const invalidLink = !token || Boolean(linkError);

    if (done) {
        return (
            <>
                <div className="mb-[18px] grid h-[58px] w-[58px] place-items-center rounded-[20px] border-[1.5px] border-[#c9ebd8] bg-[#e7f7ee] text-[#1d7a55]">
                    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                        <path
                            d="m4.5 12.5 5 5 10-11"
                            stroke="currentColor"
                            strokeWidth="2.2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        />
                    </svg>
                </div>

                <AuthHeading
                    title="Password updated"
                    description="Your new password is active. Sign in to pick up where you left off."
                />

                <Link
                    to="/admin/login"
                    className="group inline-flex h-14 w-full items-center justify-center gap-[9px] rounded-[15px] bg-honey text-base font-extrabold text-ink shadow-[0_4px_0_var(--color-honey-deep)] transition hover:bg-[#ffd166] active:translate-y-[3px] active:shadow-[0_1px_0_var(--color-honey-deep)]"
                >
                    Go to sign in
                    <svg width="17" height="17" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                        <path
                            d="M4 10h11M10.5 5.5 15 10l-4.5 4.5"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        />
                    </svg>
                </Link>
            </>
        );
    }

    if (invalidLink) {
        return (
            <>
                <AuthHeading
                    accent="link expired"
                    title="That link won't work"
                    description="Reset links are single-use and expire quickly. Request a fresh one and it'll land in your inbox."
                />

                <Link
                    to="/admin/forgot-password"
                    className="inline-flex h-14 w-full items-center justify-center rounded-[15px] bg-honey text-base font-extrabold text-ink shadow-[0_4px_0_var(--color-honey-deep)] transition hover:bg-[#ffd166]"
                >
                    Request a new link
                </Link>

                <p className="mt-5 text-center text-[12.5px] leading-relaxed text-ink-faint">
                    <Link to="/admin/login" className="font-extrabold text-berry hover:underline">
                        Back to sign in
                    </Link>
                </p>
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
                accent="almost there"
                title="Pick a new password"
                description="Must be 8+ characters with uppercase, lowercase, a number, and a special character."
            />

            <AuthAlert>{formError}</AuthAlert>

            <form onSubmit={handleSubmit} noValidate className="grid gap-4">
                <AuthField
                    id="new-password"
                    label="New password"
                    type="password"
                    autoComplete="new-password"
                    placeholder="At least 8 characters"
                    value={password}
                    inputRef={passwordRef}
                    error={fieldErrors.password}
                    onFocus={() => setPasswordFocused(true)}
                    onBlur={() => setPasswordFocused(false)}
                    onChange={(event) => {
                        setPassword(event.target.value);
                        if (fieldErrors.password) setFieldErrors((prev) => ({ ...prev, password: '' }));
                    }}
                />
                <PasswordStrengthMeter
                    password={password}
                    show={passwordFocused || password.length > 0}
                />

                <AuthField
                    id="confirm-password"
                    label="Confirm new password"
                    type="password"
                    autoComplete="new-password"
                    placeholder="Re-enter password"
                    value={confirmation}
                    error={fieldErrors.confirmation}
                    onChange={(event) => {
                        setConfirmation(event.target.value);
                        if (fieldErrors.confirmation) {
                            setFieldErrors((prev) => ({ ...prev, confirmation: '' }));
                        }
                    }}
                />

                <AuthButton
                    type="submit"
                    loading={submitting}
                    loadingLabel="Updating…"
                    className="mt-1"
                >
                    Update password
                </AuthButton>
            </form>
        </>
    );
}
