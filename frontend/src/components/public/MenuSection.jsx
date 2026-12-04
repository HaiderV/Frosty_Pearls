import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { productsApi } from '../../services/api';
import { getOptimizedCloudinaryImageUrl } from '../../utils/cloudinaryImageUrl';

/** Card background tints, cycled so neighbouring cards read as a set. */
const TILE_TINTS = ['bg-honey', 'bg-blush', 'bg-frost-soft', 'bg-cream-deep'];
const MAX_MENU_HIGHLIGHTS = 12;

const STATIC_MENU_PRODUCTS = [
  {
    id: 'fallback-falooda-ice-cream',
    name: 'Falooda with Ice Cream',
    price_label: '₹120',
    image_url:
      'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRilAjJzv7OgSvwc6RjjABoNMgfKU5RFzcw21I5Z01AEw&s=10',
    isStaticFallback: true,
  },
  {
    id: 'fallback-kulfi-stick',
    name: 'Kulfi Stick',
    price_label: '₹60',
    image_url:
      'https://lh3.googleusercontent.com/gps-cs-s/ANWiy9Rpzd4PA_BEfkl-RtfJ3Iqk-xJQzkV6r3or-5JVeRLtQCCgO_zu9AChq815utIhL0WsIU_UtrGcDRr3cMxVvCPCVS-jFVVhjF1WOe-EmFYQBlMG864WNN9WnEHYHQ5OXmCpcfqnoXwKTsKZ=s1360-w1360-h1020-rw',
    isStaticFallback: true,
  },
  {
    id: 'fallback-mini-kulfi-bowl',
    name: 'Bowl Mini Kulfi',
    price_label: '₹100',
    image_url:
      'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTTbCgjBWkRp3snJMhy5oe-bdFW7ZI2ymcIXmGbumjZtw&s=10',
    isStaticFallback: true,
  },
  {
    id: 'fallback-scoop-cone',
    name: 'Scoop with a Cone',
    price_label: '₹80',
    image_url: 'https://icecreamconesonline.com/wp-content/uploads/2021/03/4-1.jpg',
    isStaticFallback: true,
  },
  {
    id: 'fallback-special-lassi',
    name: 'Special Lassi',
    price_label: '₹100',
    image_url:
      'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcShIfXD_pc_jMQBUyBKX2Qmc6j1jtf_Ucl0l2uxUUxESw&s=10',
    isStaticFallback: true,
  },
  {
    id: 'fallback-frosty-sundae',
    name: 'Frosty Sundae',
    price_label: '₹150',
    image_url:
      'https://lh3.googleusercontent.com/gps-cs-s/ANWiy9TQXS8ngMfBDKWJfcb0YiEAgOyjLTu_QvR5_xTVvngEiQua1BVNATCF8ZxMCe2umwkhq0m1dBsCFuKMh5lTRhPuRKXWA30MK-ZnAAUlDtQOqop5_OmQBQ_AjRrHkF28_SrOQn7gNwY4g18=s1360-w1360-h1020-rw',
    isStaticFallback: true,
  },
  {
    id: 'fallback-brownie-fudge',
    name: 'Brownie Fudge',
    price_label: '₹150',
    image_url:
      'https://lh3.googleusercontent.com/gps-cs-s/ANWiy9TjPrnBCVDjEdngE7sAqP35Jabt1nrS7uoEeaBEqQkpG2_hmFC5S_Z9OeH4Aqy1CCZ3VtlqTnyXPj4D0aJbKfEybuI2zg1RAplDTL3-H8Fxu35pNl_2OBqpRkVROdCkBDgQ_MXJHJE1rtY=s1360-w1360-h1020-rw',
    isStaticFallback: true,
  },
  {
    id: 'fallback-Kulfi-rabdi',
    name: 'Kulfi Rabdi',
    price_label: '₹140',
    image_url:
      'https://lh3.googleusercontent.com/gps-cs-s/ANWiy9S5bPLqazG4hEqWxSu0Ym921hWpji5p0hT1--6hAH6JkUCk9j1LlhIYPgGmjIhM5UDcQuz37DvAlZjrfecCbq2Q8QiXRoxfRS-UiW3ZYH8UtvXHIxqWhlUiXhfE0WK5ngbW51f2MS6wDxiI=s1360-w1360-h1020-rw',
    isStaticFallback: true,
  }
];

/**
 * Component-scoped styles. Only the scroll behaviour and a small entrance are
 * defined here, and both are switched off under reduced motion.
 */
const MENU_STYLES = `
.fp-menu-track {
  scrollbar-width: none;
  -ms-overflow-style: none;
}
.fp-menu-track::-webkit-scrollbar { display: none; }

@keyframes fp-menu-in {
  from { opacity: 0; transform: translate3d(0, 12px, 0); }
  to   { opacity: 1; transform: translate3d(0, 0, 0); }
}

@media (prefers-reduced-motion: no-preference) {
  .fp-menu-track { scroll-behavior: smooth; }
  .fp-menu-block { animation: fp-menu-in 0.6s cubic-bezier(0.22, 0.61, 0.36, 1) both; }
}

@media (prefers-reduced-motion: reduce) {
  .fp-menu-block { animation: none !important; }
  .fp-menu-skeleton,
  .fp-menu-skeleton * { animation: none !important; }
}
`;

/** Accept the documented shape and tolerate a wrapped one. */
function extractList(response) {
  const payload = response?.data ?? response;
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  return [];
}

function getMenuHighlights(response) {
  const list = extractList(response);
  const featured = list.filter((product) => product?.is_featured);
  return (featured.length ? featured : list).slice(0, MAX_MENU_HIGHLIGHTS);
}

/** Only absolute http(s) URLs or root-relative paths are trusted as artwork. */
function resolveImage(product) {
  const raw = typeof product?.image_url === 'string' ? product.image_url.trim() : '';
  if (!raw) return '';

  if (raw.startsWith('/') && !raw.startsWith('//')) return raw;

  try {
    const { protocol } = new URL(raw);
    if (protocol === 'http:' || protocol === 'https:') return raw;
  } catch {
    // Fall through to the neutral placeholder.
  }

  return '';
}

/** Prefer the API's own price label, then a formatted number, else nothing. */
function formatPrice(product) {
  if (typeof product?.price_label === 'string' && product.price_label.trim()) {
    return product.price_label.trim();
  }

  const value = Number(product?.price);
  if (!Number.isFinite(value) || value <= 0) return '';

  return `₹${value.toLocaleString('en-IN')}`;
}

/** A badge is only shown when a real field backs it. */
function resolveBadge(product) {
  if (typeof product?.price_tag === 'string' && product.price_tag.trim()) {
    return { label: product.price_tag.trim(), tone: 'berry' };
  }

  if (product?.is_featured) {
    return { label: 'Featured', tone: 'honey' };
  }

  return null;
}

/** Neutral, brand-coloured stand-in when a product has no image. */
function ImageFallback() {
  return (
    <div aria-hidden="true" className="flex h-full w-full items-center justify-center">
      <div className="relative h-20 w-20">
        <div className="absolute inset-0 rounded-full bg-white/70" />
        <div className="absolute inset-x-2 bottom-1 h-8 rounded-b-full border-2 border-frost/40" />
        <div className="absolute left-1/2 top-3 h-4 w-4 -translate-x-1/2 rounded-full bg-berry/70" />
      </div>
    </div>
  );
}

function MenuSkeletonCard() {
  return (
    <div
      aria-hidden="true"
      className="fp-menu-skeleton h-full overflow-hidden rounded-2xl border border-line bg-white"
    >
      <div className="aspect-[4/5] animate-pulse bg-cream-deep" />
      <div className="space-y-3 p-4 sm:p-5">
        <div className="h-3 w-1/3 animate-pulse rounded bg-line" />
        <div className="h-5 w-3/4 animate-pulse rounded bg-line" />
        <div className="h-3 w-full animate-pulse rounded bg-line" />
        <div className="h-3 w-2/3 animate-pulse rounded bg-line" />
        <div className="mt-4 h-4 w-1/4 animate-pulse rounded bg-line" />
      </div>
    </div>
  );
}

function ProductCard({ product, index, showView = true }) {
  const name = typeof product?.name === 'string' ? product.name.trim() : '';
  const slug = typeof product?.slug === 'string' ? product.slug.trim() : '';
  const description = typeof product?.description === 'string' ? product.description.trim() : '';
  const category = typeof product?.category_name === 'string' ? product.category_name.trim() : '';
  const image = resolveImage(product);
  const price = formatPrice(product);
  const badge = resolveBadge(product);
  const tint = TILE_TINTS[index % TILE_TINTS.length];

  const card = (
    <>
      <div className={`relative aspect-[4/5] w-full overflow-hidden ${tint}`}>
        {badge && (
          <span
            className={[
              'absolute left-3 top-3 z-10 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.1em]',
              badge.tone === 'berry' ? 'bg-berry text-white' : 'bg-ink text-honey',
            ].join(' ')}
          >
            {badge.label}
          </span>
        )}

        {image ? (
          <img
            src={getOptimizedCloudinaryImageUrl(image, 640)}
            alt={name}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-contain p-4 transition-transform duration-500 group-hover:scale-[1.03]"
          />
        ) : (
          <ImageFallback />
        )}
      </div>

      <div className="flex flex-1 flex-col gap-1.5 p-4 sm:p-5">
        {category && (
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.16em] text-ink-faint">
            {category}
          </p>
        )}

        {name && (
          <h3 className="font-serif text-lg font-bold leading-snug text-ink [overflow-wrap:anywhere] sm:text-xl">
            {name}
          </h3>
        )}

        {description && (
          <p className="line-clamp-2 text-[13.5px] leading-relaxed text-ink-soft [overflow-wrap:anywhere]">
            {description}
          </p>
        )}

        <div className="mt-auto flex items-center justify-between gap-3 pt-3">
          {price ? (
            <span className="text-[15px] font-semibold text-berry">{price}</span>
          ) : (
            <span aria-hidden="true" />
          )}

          {showView && (
            <span className="inline-flex items-center gap-1 text-[13px] font-medium text-ink-faint transition-colors group-hover:text-berry">
              View
              <svg
                viewBox="0 0 24 24"
                aria-hidden="true"
                className="h-3.5 w-3.5"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </span>
          )}
        </div>
      </div>
    </>
  );

  const shell =
    'group flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-white transition duration-300 hover:-translate-y-0.5 hover:border-line-strong hover:shadow-[0_18px_40px_-28px_rgba(31,41,55,0.55)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-berry focus-visible:ring-offset-2 focus-visible:ring-offset-white';

  return slug ? (
    <Link to={`/menu/${slug}`} className={shell}>
      {card}
    </Link>
  ) : (
    <div className={shell}>{card}</div>
  );
}

export default function MenuSection({ className = '' }) {
  const [products, setProducts] = useState(() =>
    getMenuHighlights(productsApi.getCachedList({ page: 1, limit: 100, available: true }))
  );
  const [isLoading, setIsLoading] = useState(() => products.length === 0);
  const [canScroll, setCanScroll] = useState(false);
  const hasCachedProducts = useRef(products.length > 0);
  const trackRef = useRef(null);
  const settleTimerRef = useRef(null);
  const headingId = useId();
  const trackId = useId();

  useEffect(() => {
    let cancelled = false;
    let requestPending = false;
    let retryTimer = null;
    let lastRequestFailed = false;

    const scheduleRetry = () => {
      if (retryTimer === null) {
        retryTimer = window.setInterval(load, 60_000);
      }
    };

    async function load() {
      if (cancelled || requestPending) return;
      requestPending = true;

      try {
        const response = await productsApi.list({ page: 1, limit: 100, available: true });
        if (cancelled) return;

        const availableProducts = getMenuHighlights(response);
        lastRequestFailed = false;

        if (availableProducts.length) {
          setProducts(availableProducts);
          if (retryTimer !== null) {
            window.clearInterval(retryTimer);
            retryTimer = null;
          }
        } else {
          setProducts(STATIC_MENU_PRODUCTS);
          scheduleRetry();
        }
      } catch (error) {
        if (cancelled) return;
        if (!lastRequestFailed) {
          console.error('Unable to load the menu highlights', error);
          lastRequestFailed = true;
        }
        if (!hasCachedProducts.current) setProducts(STATIC_MENU_PRODUCTS);
        scheduleRetry();
      } finally {
        requestPending = false;
        if (!cancelled) setIsLoading(false);
      }
    }

    load();

    return () => {
      cancelled = true;
      if (retryTimer !== null) window.clearInterval(retryTimer);
    };
  }, []);

  const count = products.length;

  const carouselItems = count > 1
    ? [
        { product: products[count - 1], index: count - 1, clone: 'previous' },
        ...products.map((product, index) => ({ product, index, clone: null })),
        { product: products[0], index: 0, clone: 'next' },
      ]
    : products.map((product, index) => ({ product, index, clone: null }));

  const scrollToDomIndex = useCallback((index, behavior = 'smooth') => {
    const track = trackRef.current;
    const card = track?.children?.[index];
    if (!track || !card) return;

    const trackRect = track.getBoundingClientRect();
    const cardRect = card.getBoundingClientRect();
    const centered = window.matchMedia('(max-width: 767px)').matches;
    const alignmentOffset = centered ? (track.clientWidth - cardRect.width) / 2 : 0;
    const left = track.scrollLeft + cardRect.left - trackRect.left - alignmentOffset;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (behavior === 'instant' || reduceMotion) {
      const previousScrollBehavior = track.style.scrollBehavior;
      track.style.scrollBehavior = 'auto';
      track.scrollLeft = left;
      window.requestAnimationFrame(() => {
        track.style.scrollBehavior = previousScrollBehavior;
      });
      return;
    }

    track.scrollTo({ left, behavior });
  }, []);

  const closestDomIndex = useCallback(() => {
    const track = trackRef.current;
    if (!track) return 0;

    const trackRect = track.getBoundingClientRect();
    const centered = window.matchMedia('(max-width: 767px)').matches;
    const trackPosition = centered
      ? trackRect.left + trackRect.width / 2
      : trackRect.left;
    let closest = 0;
    let smallest = Infinity;

    Array.from(track.children).forEach((child, i) => {
      const childRect = child.getBoundingClientRect();
      const childPosition = centered
        ? childRect.left + childRect.width / 2
        : childRect.left;
      const distance = Math.abs(childPosition - trackPosition);
      if (distance < smallest) {
        smallest = distance;
        closest = i;
      }
    });

    return closest;
  }, []);

  const go = useCallback(
    (direction) => {
      if (count < 2) return;
      let current = closestDomIndex();
      if (current === 0) current = count;
      if (current === count + 1) current = 1;

      const next = current + direction;
      scrollToDomIndex(Math.max(0, Math.min(count + 1, next)));
    },
    [count, closestDomIndex, scrollToDomIndex]
  );

  const normalizeLoopEdge = useCallback(() => {
    if (count < 2) return;
    const closest = closestDomIndex();
    if (closest === 0) scrollToDomIndex(count, 'instant');
    else if (closest === count + 1) scrollToDomIndex(1, 'instant');
  }, [count, closestDomIndex, scrollToDomIndex]);

  const handleTrackScroll = useCallback(() => {
    window.clearTimeout(settleTimerRef.current);
    settleTimerRef.current = window.setTimeout(normalizeLoopEdge, 140);
  }, [normalizeLoopEdge]);

  useEffect(() => {
    if (count < 2) return undefined;
    const frame = window.requestAnimationFrame(() => scrollToDomIndex(1, 'instant'));
    return () => window.cancelAnimationFrame(frame);
  }, [count, scrollToDomIndex]);

  useEffect(
    () => () => window.clearTimeout(settleTimerRef.current),
    []
  );

  // Arrows only appear when the row actually overflows its container.
  useEffect(() => {
    const track = trackRef.current;
    if (!track || typeof ResizeObserver === 'undefined') return undefined;

    const measure = () => setCanScroll(track.scrollWidth - track.clientWidth > 4);
    measure();

    const observer = new ResizeObserver(measure);
    observer.observe(track);
    return () => observer.disconnect();
  }, [products.length]);

  if (!count && !isLoading) return null;

  return (
    <section className={`w-full ${className}`.trim()} aria-labelledby={headingId}>
      <style>{MENU_STYLES}</style>

      <div className="fp-menu-block w-full">
        <div className="text-center">
          <p className="flex items-center justify-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-berry">
            On the menu
          </p>

          <h2
            id={headingId}
            className="mt-3 font-serif text-2xl font-bold leading-tight tracking-[-0.01em] text-ink sm:text-3xl lg:text-4xl"
          >
            Fresh from the counter
          </h2>

          <span
            aria-hidden="true"
            className="mx-auto mt-4 block h-1 w-16 rounded-full bg-honey"
          />
          {isLoading && (
            <p role="status" className="mt-4 text-sm text-ink-soft">
              Loading menu items...
            </p>
          )}
        </div>

        <div
          role="group"
          aria-roledescription="carousel"
          aria-label="Menu highlights"
          className="relative mt-8"
        >
          <ul
            id={trackId}
            ref={trackRef}
            tabIndex={0}
            aria-label="Scrollable product list"
            aria-busy={isLoading}
            onKeyDown={(event) => {
              if (event.key === 'ArrowLeft') {
                event.preventDefault();
                go(-1);
              } else if (event.key === 'ArrowRight') {
                event.preventDefault();
                go(1);
              }
            }}
            onScroll={handleTrackScroll}
            className={[
              'fp-menu-track flex w-full snap-x snap-mandatory gap-4 overflow-x-auto rounded-lg px-[12vw] pb-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-berry focus-visible:ring-offset-4 focus-visible:ring-offset-white md:gap-6 md:px-[3vw]',
              count === 1 ? 'justify-center' : '',
            ].join(' ')}
          >
            {isLoading
              ? Array.from({ length: 3 }, (_, index) => (
                  <li
                    key={`menu-skeleton-${index}`}
                    aria-hidden="true"
                    className="w-[72vw] shrink-0 snap-center md:w-[44%] md:snap-start lg:w-[27%]"
                  >
                    <MenuSkeletonCard />
                  </li>
                ))
              : carouselItems.map(({ product, index, clone }) => (
              <li
                key={
                  clone
                    ? `${clone}-${product?.id ?? product?.slug ?? index}`
                    : product?.id ?? `${product?.slug ?? 'product'}-${index}`
                }
                role="group"
                aria-roledescription="slide"
                aria-label={clone ? undefined : `${index + 1} of ${count}`}
                aria-hidden={clone ? 'true' : undefined}
                inert={Boolean(clone)}
                className="w-[72vw] shrink-0 snap-center md:w-[44%] md:snap-start lg:w-[27%]"
              >
                <ProductCard
                  product={product}
                  index={index}
                  showView={!product?.isStaticFallback}
                />
              </li>
                ))}
          </ul>

          {canScroll && count > 1 && (
            <>
              <button
                type="button"
                onClick={() => go(-1)}
                aria-label="Previous product"
                aria-controls={trackId}
                className="absolute left-0 top-1/2 z-20 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-line bg-white/95 text-ink shadow-md backdrop-blur transition-colors hover:bg-berry hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-berry focus-visible:ring-offset-2 focus-visible:ring-offset-white"
              >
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
                  <path d="M15 6l-6 6 6 6" />
                </svg>
              </button>

              <button
                type="button"
                onClick={() => go(1)}
                aria-label="Next product"
                aria-controls={trackId}
                className="absolute right-0 top-1/2 z-20 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-line bg-white/95 text-ink shadow-md backdrop-blur transition-colors hover:bg-berry hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-berry focus-visible:ring-offset-2 focus-visible:ring-offset-white"
              >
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
                  <path d="M9 6l6 6-6 6" />
                </svg>
              </button>
            </>
          )}
        </div>

        <div className="mt-8 flex justify-center">
          <Link
            to="/menu"
            className="inline-flex min-h-[48px] items-center gap-2 rounded-full bg-berry px-6 text-[15px] font-semibold text-white shadow-sm transition-colors hover:bg-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 focus-visible:ring-offset-white"
          >
            View full menu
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
        </div>
      </div>
    </section>
  );
}