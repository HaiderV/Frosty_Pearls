import { Link } from 'react-router-dom';
import logo from '../../assets/logo.png';

const FOOTER_GROUPS = [
  {
    title: 'Explore',
    links: [
      { label: 'Home', to: '/' },
      { label: 'Menu', to: '/menu' },
      { label: 'Gallery', to: '/gallery' },
    ],
  },
  {
    title: 'Discover',
    links: [
      { label: 'Reviews', to: '/reviews' },
      { label: 'About', to: '/about' },
      { label: 'Contact', to: '/contact' },
    ],
  },
];

const STORE_ADDRESS =
  'Frosty Pearls, 7th Cross Rd, Bohra Layout, Gottigere, Bengaluru, Karnataka 560083';
const MAP_QUERY = encodeURIComponent(STORE_ADDRESS);
const MAP_EMBED_URL = `https://maps.google.com/maps?q=${MAP_QUERY}&z=15&output=embed`;

const linkClasses =
  'inline-flex min-h-10 items-center justify-center rounded-md text-[17px] font-medium text-white/95 transition-colors hover:text-honey hover:underline hover:decoration-honey/70 hover:underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-honey sm:min-h-0 sm:py-1';

export default function PublicFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="w-full border-t-4 border-honey bg-frost-deep text-white">
      <div className="mx-auto w-full max-w-[1600px] px-5 py-8 sm:px-8 sm:py-10 lg:px-12">
        <div className="grid grid-cols-2 items-center justify-items-center gap-x-10 gap-y-8 text-center lg:grid-cols-5 lg:gap-x-12 lg:gap-y-10">
          <div className="col-span-2 flex flex-col items-center text-center lg:col-span-1">
            <Link
              to="/"
              aria-label="Frosty Pearls — home"
              className="inline-block rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-honey focus-visible:ring-offset-2 focus-visible:ring-offset-frost-deep"
            >
              <img
                src={logo}
                alt="Frosty Pearls"
                style={{ width: '190px', height: 'auto', maxWidth: '100%' }}
                className="block object-contain"
              />
            </Link>
            <p className="mt-1.5 max-w-[230px] text-[16px] font-medium leading-snug text-white/90">
                A little sweetness in every scoop.
            </p>
          </div>

          <nav aria-label="Explore" className="text-center">
            <h2 className="text-sm font-bold uppercase tracking-[0.14em] text-honey">
              Explore
            </h2>
            <ul className="mt-2.5 flex flex-col gap-1">
              {FOOTER_GROUPS[0].links.map((link) => (
                <li key={link.to}>
                  <Link to={link.to} className={linkClasses}>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Discover" className="text-center">
            <h2 className="text-sm font-bold uppercase tracking-[0.14em] text-honey">
              Discover
            </h2>
            <ul className="mt-2.5 flex flex-col gap-1">
              {FOOTER_GROUPS[1].links.map((link) => (
                <li key={link.to}>
                  <Link to={link.to} className={linkClasses}>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <section
            aria-labelledby="footer-contact-heading"
            className="col-span-2 min-w-0 text-center lg:col-span-1"
          >
            <h2
              id="footer-contact-heading"
              className="text-sm font-bold uppercase tracking-[0.14em] text-honey"
            >
              Contact us
            </h2>

            <div className="mt-2.5 flex flex-col items-center gap-2 text-[16px] leading-snug">

                <a
                  href="mailto:fp.treats@gmail.com"
                  className="inline-flex min-h-9 items-center justify-center rounded-md text-white/95 transition-colors hover:text-honey focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-honey sm:min-h-0 mb-2"
                >
                  <svg
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                    className="h-4 w-4 shrink-0 text-honey"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" />
                    <circle cx="12" cy="10" r="2.5" />
                  </svg>
                  <p className="text-white/95">
                      Frosty Pearls, 7th Cross Rd, Bohra Layout,
                      Gottigere, Bengaluru, Karnataka 560083
                  </p>
                </a>

                <a
                  href="mailto:fp.treats@gmail.com"
                  className="inline-flex min-h-9 items-center justify-center gap-2.5 rounded-md text-white/95 transition-colors hover:text-honey focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-honey sm:min-h-0"
                >
                  <svg
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                    className="h-4 w-4 shrink-0 text-honey"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <rect x="3" y="5" width="18" height="14" rx="2" />
                    <path d="m4 7 8 6 8-6" />
                  </svg>
                  <span className="break-all">fp.treats@gmail.com</span>
                </a>

                <a
                  href="tel:+917259831351"
                  className="inline-flex min-h-9 items-center justify-center gap-2.5 rounded-md text-white/95 transition-colors hover:text-honey focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-honey sm:min-h-0"
                >
                  <svg
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                    className="h-4 w-4 shrink-0 text-honey"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M7.2 3.8h2.5l1.2 4.1-1.8 1.6a15 15 0 0 0 5.4 5.4l1.6-1.8 4.1 1.2v2.5a2 2 0 0 1-2.2 2A16.3 16.3 0 0 1 5.2 6a2 2 0 0 1 2-2.2Z" />
                  </svg>
                  <span>072598 31351</span>
                </a>
            </div>
          </section>

          <div className="col-span-2 flex flex-col items-center lg:col-span-1">
            <h2 className="text-sm font-bold uppercase tracking-[0.14em] text-honey">
              Find us
            </h2>
            <iframe
              title="Map to Frosty Pearls in Gottigere, Bengaluru"
              src={MAP_EMBED_URL}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              style={{ width: '140px', height: '140px' }}
              className="mt-2.5 rounded-xl border-2 border-white/20 bg-white/10"
            />
          </div>
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="border-t border-white/15 bg-black/15">
        <div className="mx-auto flex max-w-[1600px] flex-col items-center justify-between gap-2 px-5 py-3.5 text-center text-[15px] text-white/85 sm:flex-row sm:px-8 sm:text-left lg:px-12">
          <p>© {year} Frosty Pearls. All rights reserved.</p>
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-md font-medium text-white transition-colors hover:text-honey focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-honey sm:min-h-0"
          >
            Back to top
            <svg
              viewBox="0 0 24 24"
              aria-hidden="true"
              className="h-4 w-4"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12 19V5M5 12l7-7 7 7" />
            </svg>
          </button>
        </div>
      </div>
    </footer>
  );
}