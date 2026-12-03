import { useEffect } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import logo from '../../assets/logo.png';

/**
 * Public destinations. Paths must stay in sync with app/router.jsx.
 */
const NAV_LINKS = [
  { label: 'Home', to: '/', icon: 'home' },
  { label: 'Menu', to: '/menu', icon: 'menu' },
  { label: 'Gallery', to: '/gallery', icon: 'gallery' },
  { label: 'Reviews', to: '/reviews', icon: 'reviews' },
  { label: 'About', to: '/about', icon: 'about' },
  { label: 'Contact', to: '/contact', icon: 'contact' },
];

/**
 * Small-screen only: the fixed tab bar needs room at the bottom of the page so
 * it never sits on top of the footer. Scoped to the header, nothing else uses it.
 */
const HEADER_STYLES = `
@media (max-width: 1023.98px) {
  body { padding-bottom: calc(5.5rem + env(safe-area-inset-bottom, 0px)); }
}
.fp-tabbar { scrollbar-width: none; -ms-overflow-style: none; }
.fp-tabbar::-webkit-scrollbar { display: none; }
`;

function TabIcon({ name, className = 'h-[18px] w-[18px] shrink-0' }) {
  const common = {
    viewBox: '0 0 24 24',
    'aria-hidden': 'true',
    className,
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: '1.7',
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
  };

  switch (name) {
    case 'home':
      return (
        <svg {...common}>
          <path d="M4 10.4 12 4l8 6.4V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1z" />
        </svg>
      );
    case 'menu':
      return (
        <svg {...common}>
          <path d="M4 7h16M4 12h16M4 17h10" />
        </svg>
      );
    case 'gallery':
      return (
        <svg {...common}>
          <rect x="3" y="5" width="18" height="14" rx="2.5" />
          <circle cx="8.5" cy="10" r="1.4" />
          <path d="m5.5 17 4.3-4.3 3 3L16.5 12l2.5 2.5" />
        </svg>
      );
    case 'reviews':
      return (
        <svg {...common}>
          <path d="m12 4.2 2.4 4.8 5.3.8-3.8 3.7.9 5.3-4.8-2.5-4.8 2.5.9-5.3L4.3 9.8l5.3-.8z" />
        </svg>
      );
    case 'about':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="8.5" />
          <path d="M12 11v5.5" />
          <path d="M12 7.8h.01" />
        </svg>
      );
    default:
      return (
        <svg {...common}>
          <rect x="3" y="5.5" width="18" height="13" rx="2.5" />
          <path d="m4.5 7.5 7.5 5.6 7.5-5.6" />
        </svg>
      );
  }
}

export default function PublicHeader({ onCloseMobileMenu }) {
  const location = useLocation();

  // Escape still clears the layout's mobile state, so nothing stays stuck open.
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onCloseMobileMenu?.();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onCloseMobileMenu]);

  useEffect(() => {
    if (location.pathname !== '/' || location.hash !== '#bulk-order') return undefined;

    const frame = window.requestAnimationFrame(() => {
      document.getElementById('bulk-order')?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    });

    return () => window.cancelAnimationFrame(frame);
  }, [location.hash, location.pathname]);

  return (
    <>
      <style>{HEADER_STYLES}</style>

      <header className="sticky top-0 z-50">
        <div className="border-b border-line bg-white">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-1.5 sm:px-6 sm:py-2 lg:px-8">
            <Link
              to="/"
              aria-label="Frosty Pearls — home"
              className="shrink-0 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-berry focus-visible:ring-offset-2 focus-visible:ring-offset-white"
            >
              <img
                src={logo}
                alt="Frosty Pearls"
                className="block h-auto w-[100px] object-contain sm:w-[110px] lg:w-[120px]"
              />
            </Link>

            <div className="flex items-center gap-3 lg:gap-5">
              <nav aria-label="Main" className="hidden lg:block">
                <ul className="flex items-center gap-1">
                  {NAV_LINKS.map((link) => (
                    <li key={link.to}>
                      <NavLink
                        to={link.to}
                        end={link.to === '/'}
                        className={({ isActive }) =>
                          [
                            'group relative inline-flex items-center rounded-lg px-3 py-2 text-[15px] font-medium transition-colors duration-200',
                            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-berry',
                            isActive ? 'text-berry' : 'text-ink-soft hover:text-ink',
                          ].join(' ')
                        }
                      >
                        {({ isActive }) => (
                          <>
                            {link.label}
                            <span
                              aria-hidden="true"
                              className={[
                                'pointer-events-none absolute inset-x-3 -bottom-0.5 h-[2px] rounded-full transition-colors duration-200',
                                isActive ? 'bg-berry' : 'bg-transparent group-hover:bg-honey',
                              ].join(' ')}
                            />
                          </>
                        )}
                      </NavLink>
                    </li>
                  ))}
                </ul>
              </nav>

              <Link
                to="/#bulk-order"
                onClick={() => {
                  onCloseMobileMenu?.();
                  if (location.pathname === '/') {
                    document.getElementById('bulk-order')?.scrollIntoView({
                      behavior: 'smooth',
                      block: 'start',
                    });
                  }
                }}
                className="inline-flex min-h-10 shrink-0 items-center justify-center whitespace-nowrap rounded-lg bg-frost-deep px-3 text-[12px] font-semibold text-white shadow-sm transition-colors hover:bg-[#084E5B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-frost-deep focus-visible:ring-offset-2 sm:px-4 sm:text-[13px] lg:min-h-11 lg:text-sm"
              >
                Bulk Enquiry ?
              </Link>
            </div>
          </div>
        </div>
      </header>

      {/* Small-screen tab bar: floats above the page, scrolls if the labels cannot fit. */}
      <nav
        aria-label="Primary"
        className="fixed inset-x-0 bottom-0 z-50 pb-[env(safe-area-inset-bottom,0px)] lg:hidden"
      >
        <div className="mx-auto w-full max-w-lg px-3 pb-3 pt-2">
          <ul className="fp-tabbar flex items-stretch gap-1 overflow-x-auto rounded-full border border-line bg-white/95 p-1.5 shadow-[0_10px_30px_-12px_rgba(31,41,55,0.45)] backdrop-blur">
            {NAV_LINKS.map((link) => (
              <li key={link.to} className="min-w-[54px] flex-1">
                <NavLink
                  to={link.to}
                  end={link.to === '/'}
                  onClick={() => onCloseMobileMenu?.()}
                  className={({ isActive }) =>
                    [
                      'flex min-h-[52px] flex-col items-center justify-center gap-1 rounded-full px-1.5 py-1.5 transition-colors duration-200',
                      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-berry focus-visible:ring-offset-2 focus-visible:ring-offset-white',
                      isActive
                        ? 'bg-berry text-white shadow-sm'
                        : 'text-ink-soft hover:bg-blush/60 hover:text-berry',
                    ].join(' ')
                  }
                >
                  <TabIcon name={link.icon} />
                  <span className="max-w-full truncate text-[10px] font-semibold leading-none">
                    {link.label}
                  </span>
                </NavLink>
              </li>
            ))}
          </ul>
        </div>
      </nav>
    </>
  );
}