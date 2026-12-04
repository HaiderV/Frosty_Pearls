import { useEffect, useId, useState } from 'react';
import { Link } from 'react-router-dom';
import { announcementsApi } from '../../services/api';
import { getOptimizedCloudinaryImageUrl } from '../../utils/cloudinaryImageUrl';

/** How often the public list is re-fetched, so newly eligible items appear. */
const REFRESH_MS = 60_000;

/** Safety clamp for very distant boundaries (setTimeout caps at ~24.8 days). */
const MAX_TIMEOUT_MS = 6 * 60 * 60 * 1000;

/**
 * Component-scoped styles. Kept here so nothing else on the site inherits them,
 * and every animation is opacity/transform only so the layout never shifts.
 */
const ANNOUNCEMENT_STYLES = `
@keyframes fp-ann-in {
  from { opacity: 0; transform: translate3d(0, 16px, 0); }
  to   { opacity: 1; transform: translate3d(0, 0, 0); }
}
@keyframes fp-ann-float {
  0%, 100% { transform: translate3d(0, 0, 0); }
  50%      { transform: translate3d(0, -9px, 0); }
}
@keyframes fp-ann-drift {
  0%, 100% { transform: translate3d(0, 0, 0) scale(1); }
  50%      { transform: translate3d(-6px, 8px, 0) scale(1.04); }
}

@media (prefers-reduced-motion: no-preference) {
  .fp-ann-card { animation: fp-ann-in 0.65s cubic-bezier(0.22, 0.61, 0.36, 1) both; }
  .fp-ann-float { animation: fp-ann-float 9s ease-in-out infinite; }
  .fp-ann-float--slow { animation-duration: 13s; animation-delay: -3.5s; }
  .fp-ann-drift { animation: fp-ann-drift 16s ease-in-out infinite; }
}

@media (prefers-reduced-motion: reduce) {
  .fp-ann-card, .fp-ann-float, .fp-ann-drift { animation: none !important; }
}
`;

/** Parse an ISO date-time into an instant, or null when absent/unparseable. */
function toInstant(value) {
  if (typeof value !== 'string' || value.trim() === '') return null;
  const parsed = Date.parse(value);
  return Number.isNaN(parsed) ? null : parsed;
}

/**
 * The API already filters for public display; this mirrors the same rules
 * against the browser clock so an item disappears exactly at its boundary
 * without waiting for the next refresh.
 *   start_at   inclusive (visible from that instant)
 *   expires_at exclusive (hidden at that instant)
 */
function isEligibleAt(item, now) {
  if (!item || typeof item !== 'object') return false;

  const start = toInstant(item.start_at);
  if (start !== null && now < start) return false;

  const end = toInstant(item.expires_at);
  if (end !== null && now >= end) return false;

  return true;
}

/** An announcement with neither a title nor a message has nothing to render. */
function hasContent(item) {
  return Boolean(
    (typeof item?.title === 'string' && item.title.trim()) ||
      (typeof item?.message === 'string' && item.message.trim())
  );
}

/** Earliest upcoming start_at / expires_at across the list, or null. */
function nextBoundary(items, now) {
  let next = null;

  for (const item of items) {
    for (const key of ['start_at', 'expires_at']) {
      const instant = toInstant(item?.[key]);
      if (instant !== null && instant > now && (next === null || instant < next)) {
        next = instant;
      }
    }
  }

  return next;
}

/** Accept the documented shape and tolerate a wrapped one. */
function extractList(response) {
  const payload = response?.data ?? response;
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  return [];
}

/**
 * A CTA is only rendered when it has a label and a safe target:
 * an internal path ("/menu") or an absolute http(s) URL.
 */
function resolveCta(item) {
  const label = typeof item?.cta_label === 'string' ? item.cta_label.trim() : '';
  const url = typeof item?.cta_url === 'string' ? item.cta_url.trim() : '';
  if (!label || !url) return null;

  if (url.startsWith('/') && !url.startsWith('//')) {
    return { label, href: url, external: false };
  }

  try {
    const { protocol } = new URL(url);
    if (protocol === 'http:' || protocol === 'https:') {
      return { label, href: url, external: true };
    }
  } catch {
    // Not a parseable absolute URL — no CTA rather than a broken link.
  }

  return null;
}

/** Only absolute http(s) URLs or root-relative paths are trusted as artwork. */
function resolveImage(item) {
  const raw = typeof item?.image_url === 'string' ? item.image_url.trim() : '';
  if (!raw) return '';

  if (raw.startsWith('/') && !raw.startsWith('//')) return raw;

  try {
    const { protocol } = new URL(raw);
    if (protocol === 'http:' || protocol === 'https:') return raw;
  } catch {
    // Fall through to the decorative panel.
  }

  return '';
}

/** Flavour-agnostic artwork used when an announcement has no image. */
function AnnouncementArt() {
  return (
    <div
      aria-hidden="true"
      className="relative h-full min-h-[160px] w-full overflow-hidden bg-cream-deep sm:min-h-[320px]"
    >
      <div className="absolute -right-10 -top-12 h-44 w-44 rounded-full bg-honey sm:h-52 sm:w-52" />
      <div className="absolute -bottom-14 -left-12 h-40 w-40 rounded-full bg-blush sm:h-48 sm:w-48" />

      <div className="fp-ann-float absolute right-8 top-8 h-24 w-24 sm:right-12 sm:h-28 sm:w-28">
        <div className="h-full w-full rounded-full border-[6px] border-frost/40" />
      </div>

      <div className="fp-ann-float fp-ann-float--slow absolute bottom-8 left-8 h-16 w-16 sm:bottom-10 sm:left-12 sm:h-20 sm:w-20">
        <div className="h-full w-full rotate-12 rounded-[1.25rem] bg-berry/90" />
      </div>

      <div className="absolute left-1/2 top-1/2 h-2.5 w-2.5 rounded-full bg-honey-deep" />
      <div className="absolute bottom-1/4 right-1/4 h-3 w-3 rounded-full bg-frost-soft" />
      <div className="absolute left-1/3 top-6 h-2 w-2 rounded-full bg-berry/60" />
    </div>
  );
}

export default function Announcement({ className = '' }) {
  const [items, setItems] = useState([]);
  const [current, setCurrent] = useState(null);
  const headingId = useId();

  // Fetch on mount, then refresh so items that become eligible appear.
  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;

    const load = async () => {
      try {
        const response = await announcementsApi.list(
          { page: 1, limit: 100 },
          { signal: controller.signal }
        );
        if (cancelled) return;
        setItems(extractList(response));
      } catch (error) {
        if (cancelled || error?.name === 'AbortError') return;
        // Same convention as the rest of the public site: log and stay silent.
        console.error('Unable to load the featured announcement', error);
      }
    };

    load();
    const interval = window.setInterval(load, REFRESH_MS);

    return () => {
      cancelled = true;
      window.clearInterval(interval);
      controller.abort();
    };
  }, []);

  // Pick the first eligible item in the API's order, and re-evaluate exactly
  // at the next start/expiry boundary.
  useEffect(() => {
    if (!items.length) {
      setCurrent(null);
      return undefined;
    }

    let timer = 0;

    const evaluate = () => {
      const now = Date.now();
      const eligible = items.find((item) => hasContent(item) && isEligibleAt(item, now)) ?? null;
      setCurrent(eligible);

      const boundary = nextBoundary(items, now);
      if (boundary !== null) {
        const delay = Math.min(Math.max(boundary - now, 0) + 50, MAX_TIMEOUT_MS);
        timer = window.setTimeout(evaluate, delay);
      }
    };

    evaluate();

    return () => window.clearTimeout(timer);
  }, [items]);

  if (!current) return null;

  const title = typeof current.title === 'string' ? current.title.trim() : '';
  const message = typeof current.message === 'string' ? current.message.trim() : '';
  const imageUrl = resolveImage(current);
  const cta = resolveCta(current);
  const imageAlt = title || 'Frosty Pearls announcement';

  const ctaClasses =
    'inline-flex min-h-[48px] items-center gap-2 rounded-full bg-honey px-6 text-[15px] font-semibold text-ink shadow-sm transition-colors hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-honey focus-visible:ring-offset-2 focus-visible:ring-offset-frost-deep';

  return (
    <section
      className={`w-full py-6 sm:py-12 lg:py-16 ${className}`.trim()}
      aria-labelledby={title ? headingId : undefined}
      aria-label={title ? undefined : 'Announcement'}
    >
      <style>{ANNOUNCEMENT_STYLES}</style>

      <div className="fp-ann-card relative mx-auto max-w-6xl overflow-hidden rounded-[1.75rem] bg-frost-deep text-white shadow-[0_32px_70px_-48px_rgba(10,95,110,0.95)] sm:rounded-[2rem]">
        {/* Fine orbits and a honey accent, kept to the edges and away from the copy. */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -right-24 -top-28 h-72 w-72 rounded-full border border-white/10 sm:h-96 sm:w-96" />
          <div className="absolute -bottom-28 -left-24 h-64 w-64 rounded-full border border-white/10 sm:h-80 sm:w-80" />
          <div className="fp-ann-drift absolute right-[38%] top-6 h-24 w-24 rounded-full bg-honey/10 sm:h-32 sm:w-32" />
          <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-honey/60 to-transparent" />
        </div>

        <div className="relative grid gap-6 p-5 sm:gap-8 sm:p-8 md:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)] md:items-center md:gap-10 lg:gap-14 lg:p-12">
          <div className="min-w-0">
            <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-honey">
              <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-honey" />
              Featured
            </p>

            {title && (
              <h2
                id={headingId}
                className="mt-3 font-serif text-[1.75rem] font-bold leading-[1.12] tracking-[-0.01em] text-white [overflow-wrap:anywhere] sm:text-4xl lg:text-[2.65rem]"
              >
                {title}
              </h2>
            )}

            {message && (
              <p className="mt-4 max-w-prose whitespace-pre-line text-[15px] leading-relaxed text-white/80 [overflow-wrap:anywhere] sm:text-base">
                {message}
              </p>
            )}

            {cta && (
              <div className="mt-7 flex flex-wrap gap-3">
                {cta.external ? (
                  <a href={cta.href} target="_blank" rel="noopener noreferrer" className={ctaClasses}>
                    {cta.label}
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
                      <path d="M7 17 17 7M9 7h8v8" />
                    </svg>
                  </a>
                ) : (
                  <Link to={cta.href} className={ctaClasses}>
                    {cta.label}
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
                      <path d="M5 12h14M13 6l6 6-6 6" />
                    </svg>
                  </Link>
                )}
              </div>
            )}
          </div>

          {/* Image treatment: a cream mount that frames any upload, with a honey
              orbit peeking out from behind it. */}
          <div className="relative">
            <div
              aria-hidden="true"
              className="fp-ann-float absolute -bottom-8 -left-6 h-32 w-32 rounded-full border-[6px] border-honey/70 sm:-bottom-10 sm:-left-8 sm:h-44 sm:w-44"
            />

            <figure className="relative m-0 rounded-[1.5rem] border border-white/25 bg-cream p-2 shadow-[0_28px_60px_-30px_rgba(0,0,0,0.7)] sm:rounded-[1.75rem] sm:p-3">
              <div className="overflow-hidden rounded-[1rem] bg-cream-deep sm:rounded-[1.25rem]">
                {imageUrl ? (
                  <img
                    src={getOptimizedCloudinaryImageUrl(imageUrl, 1200)}
                    alt={imageAlt}
                    loading="lazy"
                    decoding="async"
                    className="mx-auto block h-auto max-h-[180px] w-full object-contain sm:max-h-[380px] lg:max-h-[440px]"
                  />
                ) : (
                  <AnnouncementArt />
                )}
              </div>
            </figure>
          </div>
        </div>
      </div>
    </section>
  );
}
