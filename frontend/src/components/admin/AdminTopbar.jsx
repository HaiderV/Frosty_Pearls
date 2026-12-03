import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

import { useAuth } from '../../features/auth/AuthContext';

const PAGE_TITLES = {
    '/admin': 'Dashboard',
    '/admin/products': 'Products',
    '/admin/categories': 'Categories',
    '/admin/announcements': 'Announcements',
    '/admin/gallery': 'Gallery',
    '/admin/reviews': 'Reviews',
    '/admin/settings': 'Settings',
    '/admin/accounts': 'Admin Accounts',
    '/admin/profile': 'Profile',
};

function getPageTitle(pathname) {
    if (PAGE_TITLES[pathname]) return PAGE_TITLES[pathname];

    const nestedMatch = Object.keys(PAGE_TITLES)
        .filter((path) => path !== '/admin' && pathname.startsWith(`${path}/`))
        .sort((a, b) => b.length - a.length)[0];

    return nestedMatch ? PAGE_TITLES[nestedMatch] : 'Dashboard';
}

export default function AdminTopbar({ onOpenSidebar }) {
    const { admin, logout } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();

    const [signingOut, setSigningOut] = useState(false);

    const pageTitle = getPageTitle(location.pathname);

    const displayName = admin?.name || admin?.email || 'Admin';
    const initial = displayName.trim().charAt(0).toUpperCase();

    async function handleSignOut() {
        if (signingOut) return;

        setSigningOut(true);

        try {
            await logout();
        } catch (error) {
            console.warn('[admin] sign-out request failed', error);
        } finally {
            navigate('/admin/login', { replace: true });
        }
    }

    return (
        <header className="sticky top-0 z-20 border-b border-line bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/80">
            <div className="flex items-center justify-between gap-3 px-4 py-2.5 md:px-6 md:py-3">
                {/* Left: menu button + page title */}
                <div className="flex min-w-0 items-center gap-2.5">
                    <button
                        type="button"
                        onClick={onOpenSidebar}
                        aria-label="Open navigation menu"
                        className="-ml-1 grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-line-strong bg-white text-ink transition hover:border-berry/40 hover:bg-blush-wash hover:text-berry focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-berry md:hidden"
                    >
                        <svg
                            width="19"
                            height="19"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.9"
                            strokeLinecap="round"
                            aria-hidden="true"
                        >
                            <path d="M3.5 7h17M3.5 12h17M3.5 17h17" />
                        </svg>
                    </button>

                    <div className="min-w-0">
                        <div className="flex items-center gap-2">
                            <h1 className="truncate text-[17px] font-bold tracking-[-0.01em] text-ink md:text-lg">
                                {pageTitle}
                            </h1>

                            <span className="hidden shrink-0 rounded-full bg-honey-soft px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.1em] text-ink sm:inline-block">
                                Admin
                            </span>
                        </div>
                    </div>
                </div>

                {/* Right: identity + sign out */}
                <div className="flex shrink-0 items-center gap-2">
                    <div className="hidden items-center gap-2.5 rounded-full border border-line bg-cream py-1 pl-1 pr-3 sm:flex">
                        <span
                            aria-hidden="true"
                            className="grid h-8 w-8 place-items-center rounded-full bg-honey-soft text-[13px] font-extrabold text-ink"
                        >
                            {initial}
                        </span>

                        <span className="max-w-[160px] truncate text-[13px] font-semibold text-ink-soft lg:max-w-[220px]">
                            {displayName}
                        </span>
                    </div>

                    <button
                        type="button"
                        onClick={handleSignOut}
                        disabled={signingOut}
                        aria-label={signingOut ? 'Signing out' : 'Sign out'}
                        className="inline-flex h-11 w-11 items-center justify-center gap-2 rounded-xl border border-line-strong bg-white text-[13px] font-bold text-ink transition hover:border-berry/40 hover:bg-blush-wash hover:text-berry focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-berry disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto sm:px-3"
                    >
                        {signingOut ? (
                            <span
                                aria-hidden="true"
                                className="h-4 w-4 animate-spin rounded-full border-2 border-ink/25 border-t-ink"
                            />
                        ) : (
                            <svg
                                width="18"
                                height="18"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.8"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                aria-hidden="true"
                            >
                                <path d="M15 4.5h2.5A2.5 2.5 0 0 1 20 7v10a2.5 2.5 0 0 1-2.5 2.5H15" />
                                <path d="M10 15.5 13.5 12 10 8.5" />
                                <path d="M13.5 12H4" />
                            </svg>
                        )}

                        <span className="hidden sm:inline">
                            {signingOut ? 'Signing out…' : 'Sign out'}
                        </span>
                    </button>
                </div>
            </div>
        </header>
    );
}
