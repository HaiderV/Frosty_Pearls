import { useEffect } from 'react';
import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, []);

  return (
    <main className="relative grid min-h-screen place-items-center overflow-hidden bg-cream px-4 py-10 sm:px-6">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <span className="absolute -left-20 -top-20 h-56 w-56 rounded-full bg-blush sm:h-72 sm:w-72" />
        <span className="absolute -bottom-24 -right-16 h-64 w-64 rounded-full bg-frost-soft sm:h-80 sm:w-80" />
        <span className="absolute right-[18%] top-[15%] h-5 w-5 rounded-full bg-honey" />
        <span className="absolute bottom-[18%] left-[16%] h-3 w-3 rounded-full bg-berry/60" />
      </div>

      <section
        aria-labelledby="not-found-title"
        className="relative w-full max-w-xl rounded-[2rem] border border-line bg-white px-6 py-9 text-center shadow-[0_28px_70px_-42px_rgba(31,41,55,0.4)] sm:px-12 sm:py-12"
      >
        <div
          aria-hidden="true"
          className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-honey-soft text-berry"
        >
          <svg
            viewBox="0 0 48 48"
            className="h-9 w-9"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M13 21a11 11 0 0 1 22 0v3H13v-3Z" fill="currentColor" fillOpacity=".16" />
            <path d="M13 21a11 11 0 0 1 22 0v3H13v-3Z" />
            <path d="m15 25 9 18 9-18" fill="#ffc94a" />
            <path d="m15 25 9 18 9-18" />
            <path d="m19 33 10-5M22 39l8-4" />
            <path d="M17 16c1-2 3-3 5-3" />
          </svg>
        </div>

        <p className="mt-6 text-xs font-bold uppercase tracking-[0.24em] text-frost-deep">
          404 / Sweet detour
        </p>
        <p className="mt-2 font-serif text-6xl font-bold leading-none text-berry sm:text-7xl">
          404
        </p>
        <h1
          id="not-found-title"
          className="mt-4 font-serif text-2xl font-bold leading-tight text-ink sm:text-3xl"
        >
          This page isn&rsquo;t on the menu.
        </h1>
        <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-ink-soft sm:text-base">
          We couldn&rsquo;t find that page. It may have moved, or the address might be mistyped.
        </p>

        <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
          <Link
            to="/"
            className="inline-flex min-h-12 items-center justify-center rounded-full bg-frost-deep px-6 text-sm font-semibold text-white transition-colors hover:bg-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-frost-deep focus-visible:ring-offset-2"
          >
            Back to home
          </Link>
          <Link
            to="/menu"
            className="inline-flex min-h-12 items-center justify-center rounded-full bg-honey px-6 text-sm font-semibold text-ink transition-colors hover:bg-honey-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-honey-deep focus-visible:ring-offset-2"
          >
            Browse the menu
          </Link>
        </div>
      </section>
    </main>
  );
}
