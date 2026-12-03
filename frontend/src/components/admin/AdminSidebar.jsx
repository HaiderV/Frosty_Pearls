import { useEffect, useRef } from 'react';
import { NavLink } from 'react-router-dom';

import logoMark from '../../assets/logo.png';

const iconProps = {
    width: 19,
    height: 19,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.7,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': 'true',
};

const ICONS = {
    dashboard: (
        <svg {...iconProps}>
            <rect x="3.2" y="3.2" width="7.4" height="7.4" rx="2.2" />
            <rect x="13.4" y="3.2" width="7.4" height="7.4" rx="2.2" />
            <rect x="3.2" y="13.4" width="7.4" height="7.4" rx="2.2" />
            <rect x="13.4" y="13.4" width="7.4" height="7.4" rx="2.2" />
        </svg>
    ),
    products: (
        <svg {...iconProps}>
            <path d="M20.8 8.4 12 3.4 3.2 8.4v7.2L12 20.6l8.8-5V8.4Z" />
            <path d="M3.2 8.4 12 13.4l8.8-5" />
            <path d="M12 13.4v7.2" />
        </svg>
    ),
    categories: (
        <svg {...iconProps}>
            <path d="M20.4 13.1 13.1 20.4a2 2 0 0 1-2.8 0L3.6 13.7V4.6h9.1l7.7 7.7a2 2 0 0 1 0 2.8Z" />
            <circle cx="7.9" cy="8.4" r="1.4" />
        </svg>
    ),
    announcements: (
        <svg {...iconProps}>
            <path d="M4 9.8v4.4a1.6 1.6 0 0 0 1.6 1.6h1.9l1 3.5a1 1 0 0 0 1 .7h1a1 1 0 0 0 .9-1.3l-.9-2.9" />
            <path d="M7.6 9.8 18.6 4.5v15L7.6 14.2Z" />
            <path d="M21 10.2v3.6" />
        </svg>
    ),
    gallery: (
        <svg {...iconProps}>
            <rect x="3.2" y="4.6" width="17.6" height="14.8" rx="2.6" />
            <circle cx="8.7" cy="10" r="1.6" />
            <path d="m4 17.6 4.7-4.3a2 2 0 0 1 2.7 0l3.1 2.9" />
            <path d="m14.6 15.7 1.5-1.3a2 2 0 0 1 2.6 0l1.2 1.1" />
        </svg>
    ),
    reviews: (
        <svg {...iconProps}>
            <path d="m12 3.7 2.5 5 5.5.8-4 3.9.9 5.5-4.9-2.6-4.9 2.6.9-5.5-4-3.9 5.5-.8Z" />
        </svg>
    ),
    settings: (
        <svg {...iconProps}>
            <path d="M3.8 7.2h8.4" />
            <path d="M16.8 7.2h3.4" />
            <circle cx="14.5" cy="7.2" r="2.3" />
            <path d="M3.8 16.8h3.4" />
            <path d="M11.8 16.8h8.4" />
            <circle cx="9.5" cy="16.8" r="2.3" />
        </svg>
    ),
    accounts: (
        <svg {...iconProps}>
            <circle cx="9.4" cy="8.4" r="3.3" />
            <path d="M3.5 19.4a5.9 5.9 0 0 1 11.8 0" />
            <path d="M16.4 6.2a3.3 3.3 0 0 1 0 6.1" />
            <path d="M18 14.3a5.6 5.6 0 0 1 2.9 5.1" />
        </svg>
    ),
    profile: (
        <svg {...iconProps}>
            <circle cx="12" cy="8" r="3.6" />
            <path d="M4.9 20a7.1 7.1 0 0 1 14.2 0" />
        </svg>
    ),
    close: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M6 6l12 12M18 6 6 18" />
        </svg>
    ),
};

const STORE_ITEMS = [
    { to: '/admin', label: 'Dashboard', end: true, icon: 'dashboard' },
    { to: '/admin/products', label: 'Products', icon: 'products' },
    { to: '/admin/categories', label: 'Categories', icon: 'categories' },
    { to: '/admin/announcements', label: 'Announcements', icon: 'announcements' },
    { to: '/admin/gallery', label: 'Gallery', icon: 'gallery' },
    { to: '/admin/reviews', label: 'Reviews', icon: 'reviews' },
];

const SYSTEM_ITEMS = [
    { to: '/admin/settings', label: 'Settings', icon: 'settings' },
    { to: '/admin/accounts', label: 'Admin Accounts', icon: 'accounts' },
    { to: '/admin/profile', label: 'Profile', icon: 'profile' },
];

export default function AdminSidebar({ isOpen, onClose }) {
    const closeButtonRef = useRef(null);

    // Lock the page behind the drawer, close on Escape, and move focus into the drawer.
    useEffect(() => {
        if (!isOpen) return undefined;

        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';

        const handleKeyDown = (event) => {
            if (event.key === 'Escape') onClose();
        };
        document.addEventListener('keydown', handleKeyDown);

        const focusTimer = window.setTimeout(() => closeButtonRef.current?.focus(), 80);

        return () => {
            window.clearTimeout(focusTimer);
            document.removeEventListener('keydown', handleKeyDown);
            document.body.style.overflow = previousOverflow;
        };
    }, [isOpen, onClose]);

    const renderItem = (item) => (
        <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={onClose}
            className={({ isActive }) =>
                [
                    'group relative flex min-h-11 items-center gap-3 rounded-xl px-3 py-2.5 text-[14px] transition',
                    isActive
                        ? 'bg-honey-soft font-bold text-ink'
                        : 'font-semibold text-ink-soft hover:bg-blush-wash hover:text-ink',
                ].join(' ')
            }
        >
            {({ isActive }) => (
                <>
                    <span
                        className={
                            isActive
                                ? 'shrink-0 text-berry'
                                : 'shrink-0 text-ink-faint transition group-hover:text-ink'
                        }
                    >
                        {ICONS[item.icon]}
                    </span>

                    <span className="truncate">{item.label}</span>

                    {isActive ? (
                        <span
                            aria-hidden="true"
                            className="ml-auto h-1.5 w-1.5 shrink-0 rounded-full bg-berry"
                        />
                    ) : null}
                </>
            )}
        </NavLink>
    );

    return (
        <>
            {/* Mobile backdrop */}
            <div
                onClick={onClose}
                aria-hidden="true"
                className={[
                    'fixed inset-0 z-30 bg-ink/45 backdrop-blur-[2px] transition-opacity duration-300 md:hidden',
                    isOpen ? 'opacity-100' : 'pointer-events-none opacity-0',
                ].join(' ')}
            />

            {/* Sidebar / drawer */}
            <aside
                aria-label="Admin navigation"
                className={[
                    'fixed bottom-0 left-0 top-0 z-40 flex w-[17rem] flex-col border-r border-line bg-white',
                    'transition-transform duration-300 ease-out',
                    isOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full',
                    'md:sticky md:bottom-auto md:top-0 md:h-dvh md:translate-x-0 md:shadow-none',
                ].join(' ')}
            >
                {/* Brand header */}
                <div className="flex items-start justify-between gap-3 bg-honey px-5 pb-5 pt-6">
                    <div className="min-w-0">
                        <img
                            src={logoMark}
                            alt="Frosty Pearls"
                            className="h-auto w-[176px] max-w-full object-contain"
                        />

                        <span className="mt-3 inline-flex items-center rounded-full bg-white/75 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.12em] text-ink">
                            Admin Console
                        </span>
                    </div>

                    <button
                        type="button"
                        ref={closeButtonRef}
                        onClick={onClose}
                        aria-label="Close navigation menu"
                        className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white/80 text-ink transition hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink md:hidden"
                    >
                        {ICONS.close}
                    </button>
                </div>

                {/* Navigation */}
                <div className="flex-1 overflow-y-auto px-3 py-5">
                    <p className="mb-2 px-3 text-[10.5px] font-extrabold uppercase tracking-[0.13em] text-ink-faint">
                        Store
                    </p>

                    <nav aria-label="Store management" className="flex flex-col gap-1">
                        {STORE_ITEMS.map(renderItem)}
                    </nav>

                    <p className="mb-2 mt-6 px-3 text-[10.5px] font-extrabold uppercase tracking-[0.13em] text-ink-faint">
                        System
                    </p>

                    <nav aria-label="Account settings" className="flex flex-col gap-1">
                        {SYSTEM_ITEMS.map(renderItem)}
                    </nav>
                </div>
            </aside>
        </>
    );
}
