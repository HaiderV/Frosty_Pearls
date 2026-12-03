export const PASSWORD_RULES = [
    { id: 'length', label: 'At least 8 characters', test: (p) => p.length >= 8 },
    { id: 'upper', label: 'One uppercase letter (A–Z)', test: (p) => /[A-Z]/.test(p) },
    { id: 'lower', label: 'One lowercase letter (a–z)', test: (p) => /[a-z]/.test(p) },
    { id: 'number', label: 'One number (0–9)', test: (p) => /[0-9]/.test(p) },
    { id: 'special', label: 'One special character (!@#$…)', test: (p) => /[^A-Za-z0-9]/.test(p) },
];

export function validateStrongPassword(password) {
    if (!password) return 'Choose a password.';
    if (password.length > 128) return 'Password must not exceed 128 characters.';
    if (!PASSWORD_RULES[0].test(password)) return 'Password must be at least 8 characters.';
    if (!PASSWORD_RULES[1].test(password)) return 'Add at least one uppercase letter (A–Z).';
    if (!PASSWORD_RULES[2].test(password)) return 'Add at least one lowercase letter (a–z).';
    if (!PASSWORD_RULES[3].test(password)) return 'Add at least one number (0–9).';
    if (!PASSWORD_RULES[4].test(password)) return 'Add at least one special character (!@#$…).';
    return '';
}

const STRENGTH_META = {
    none: { label: '', bars: 0, color: '' },
    weak: { label: 'Weak', bars: 1, color: 'bg-red-500' },
    fair: { label: 'Fair', bars: 2, color: 'bg-orange-400' },
    good: { label: 'Good', bars: 3, color: 'bg-yellow-400' },
    strong: { label: 'Strong', bars: 4, color: 'bg-green-500' },
};

export default function PasswordStrengthMeter({ password, show = true }) {
    if (!show || !password) return null;

    const passed = PASSWORD_RULES.filter((r) => r.test(password)).length;
    const level =
        passed <= 1 ? 'weak' : passed <= 3 ? 'fair' : passed === 4 ? 'good' : 'strong';
    const meta = STRENGTH_META[level];

    return (
        <div className="mt-2 grid gap-2">
            <div className="flex items-center gap-1">
                {[1, 2, 3, 4].map((bar) => (
                    <div
                        key={bar}
                        className={[
                            'h-1.5 flex-1 rounded-full transition-all duration-300',
                            meta.bars >= bar ? meta.color : 'bg-line-strong',
                        ].join(' ')}
                    />
                ))}
                <span
                    className={[
                        'ml-1 text-[11.5px] font-bold leading-none',
                        level === 'weak'
                            ? 'text-red-500'
                            : level === 'fair'
                                ? 'text-orange-400'
                                : level === 'good'
                                    ? 'text-yellow-500'
                                    : 'text-green-600',
                    ].join(' ')}
                >
                    {meta.label}
                </span>
            </div>

            <ul className="grid gap-[5px]">
                {PASSWORD_RULES.map((rule) => {
                    const ok = rule.test(password);
                    return (
                        <li
                            key={rule.id}
                            className={[
                                'flex items-center gap-[7px] text-[12px] font-medium transition-colors',
                                ok ? 'text-green-600' : 'text-ink-soft',
                            ].join(' ')}
                        >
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

