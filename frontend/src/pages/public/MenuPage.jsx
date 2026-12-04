import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { categoriesApi, productsApi } from '../../services/api';
import { getOptimizedCloudinaryImageUrl } from '../../utils/cloudinaryImageUrl';

/* Palette */
const BERRY = '#D9468F';
const MINT = '#E0F7FA';
const AQUA = '#0891B2';
const COCOA = '#2A1E1C';
const COCOA_SOFT = '#6B5A55';
const HAIRLINE = '#EFE3D6';

const PAGE_SIZE = 100;

/** Shared with the product page so it can send customers back to the same spot. */
const MENU_STATE_KEY = 'fp:menu:state';
const MAX_PAGES = 5;

const PAGE_STYLES = `
.fp-menu-skeleton { animation: fp-menu-pulse 1.6s ease-in-out infinite; }
@keyframes fp-menu-pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.55; }
}

.fp-menu-scroller { scrollbar-width: none; -ms-overflow-style: none; }
.fp-menu-scroller::-webkit-scrollbar { display: none; }

.fp-menu-rail { scrollbar-width: thin; scrollbar-color: #D8CFC2 transparent; }
.fp-menu-rail::-webkit-scrollbar { width: 6px; }
.fp-menu-rail::-webkit-scrollbar-thumb { background-color: #D8CFC2; border-radius: 999px; }

@media (prefers-reduced-motion: no-preference) {
  html { scroll-behavior: smooth; }
}

@media (prefers-reduced-motion: reduce) {
  .fp-menu-skeleton { animation: none !important; }
  html { scroll-behavior: auto !important; }
}
`;

/* ---------------------------------------------------------------- helpers */

function extractList(response) {
  const payload = response?.data ?? response;
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  return [];
}

function formatPrice(product) {
  if (typeof product?.price_label === 'string' && product.price_label.trim()) {
    return product.price_label.trim();
  }
  const value = Number(product?.price);
  if (!Number.isFinite(value) || value <= 0) return '';
  return `₹${value.toLocaleString('en-IN')}`;
}

function getTags(product) {
  if (!Array.isArray(product?.tags)) return [];
  return product.tags
    .map((tag) => (typeof tag === 'string' ? tag : tag?.name ?? tag?.label ?? ''))
    .map((tag) => String(tag).trim())
    .filter(Boolean)
    .slice(0, 3);
}

function getBadge(product) {
  if (typeof product?.price_tag === 'string' && product.price_tag.trim()) {
    return product.price_tag.trim();
  }
  if (product?.is_featured) return 'Featured';
  return '';
}

function categoryKey(product) {
  return String(product?.category_id ?? product?.category_slug ?? 'uncategorised');
}

/** Featured products lead their category; everything else keeps the API order. */
function withFeaturedFirst(items) {
  return [...items].sort((a, b) => Number(Boolean(b?.is_featured)) - Number(Boolean(a?.is_featured)));
}

/* -------------------------------------------------------------- component */

export default function MenuPage() {
  const [status, setStatus] = useState('loading');
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [activeId, setActiveId] = useState('');
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  const headingId = useId();
  const location = useLocation();
  const suppressSpy = useRef(false);
  const sectionRefs = useRef({});
  const railRefs = useRef({});

  /* Sticky offsets follow the real header height. */
  useEffect(() => {
    const header = document.querySelector('header');
    if (!header) return undefined;

    const apply = () => {
      document.documentElement.style.setProperty('--fp-menu-top', `${header.offsetHeight}px`);
    };

    apply();
    if (typeof ResizeObserver === 'undefined') return undefined;

    const observer = new ResizeObserver(apply);
    observer.observe(header);
    return () => observer.disconnect();
  }, []);

  /* Load categories and every available product. */
  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setStatus('loading');
      try {
        const [categoryResponse, firstPage] = await Promise.all([
          categoriesApi.list(),
          productsApi.list({ page: 1, limit: PAGE_SIZE, available: true }),
        ]);
        if (cancelled) return;

        let all = extractList(firstPage);
        const totalPages = Number(firstPage?.pagination?.totalPages) || 1;

        if (totalPages > 1) {
          const pages = [];
          for (let page = 2; page <= Math.min(totalPages, MAX_PAGES); page += 1) {
            pages.push(productsApi.list({ page, limit: PAGE_SIZE, available: true }));
          }
          const rest = await Promise.all(pages);
          if (cancelled) return;
          rest.forEach((response) => {
            all = all.concat(extractList(response));
          });
        }

        setCategories(extractList(categoryResponse));
        setProducts(all);
        setStatus('ready');
      } catch (error) {
        if (cancelled) return;
        console.error('Unable to load the menu', error);
        setStatus('error');
      }
    };

    load();

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  /* Group products under their real category, keeping the API's category order. */
  const sections = useMemo(() => {
    if (!products.length) return [];

    const grouped = new Map();
    products.forEach((product) => {
      const key = categoryKey(product);
      if (!grouped.has(key)) grouped.set(key, []);
      grouped.get(key).push(product);
    });

    const usedKeys = new Set();
    const list = [];

    categories.forEach((category) => {
      const keys = [String(category?.id ?? ''), String(category?.slug ?? '')].filter(Boolean);
      const items = [];
      keys.forEach((key) => {
        if (grouped.has(key) && !usedKeys.has(key)) {
          usedKeys.add(key);
          items.push(...grouped.get(key));
        }
      });

      if (items.length) {
        list.push({
          id: category?.slug || String(category?.id ?? ''),
          title: category?.name ?? '',
          description: typeof category?.description === 'string' ? category.description.trim() : '',
          items: withFeaturedFirst(items),
        });
      }
    });

    const leftovers = [];
    grouped.forEach((items, key) => {
      if (!usedKeys.has(key)) leftovers.push(...items);
    });

    if (leftovers.length) {
      list.push({
        id: 'more',
        title: 'More from the menu',
        description: '',
        items: withFeaturedFirst(leftovers),
      });
    }

    return list;
  }, [categories, products]);

  /* Highlight the first category as soon as the menu is ready. */
  useEffect(() => {
    if (!sections.length) return;
    setActiveId((current) =>
      current && sections.some((section) => section.id === current) ? current : sections[0].id
    );
  }, [sections]);

  /* Keep the active category in step with the scroll position. */
  useEffect(() => {
    if (status !== 'ready' || !sections.length) return undefined;

    let frame = 0;

    const compute = () => {
      setShowScrollTop(window.scrollY > 400);
      const header = document.querySelector('header');
      const offset = (header?.offsetHeight ?? 60) + 140;
      let current = sections[0].id;

      sections.forEach((section) => {
        const node = sectionRefs.current[section.id];
        if (node && node.getBoundingClientRect().top <= offset) current = section.id;
      });

      setActiveId(current);
    };

    const onScroll = () => {
      if (frame || suppressSpy.current) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        compute();
      });
    };

    compute();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [sections, status]);

  /* Keep the highlighted rail item visible inside its own scroll box. */
  useEffect(() => {
    if (!activeId) return;
    const node = railRefs.current[activeId];
    if (node && typeof node.scrollIntoView === 'function') {
      node.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
  }, [activeId]);

  const scrollToSection = useCallback((id) => {
    const node = sectionRefs.current[id];
    if (!node) return;

    setActiveId(id);
    suppressSpy.current = true;
    node.scrollIntoView({ behavior: 'smooth', block: 'start' });
    window.setTimeout(() => {
      suppressSpy.current = false;
    }, 900);
  }, []);

  const scrollToTop = useCallback(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
  }, []);

  /* Remember where the customer was before opening a product. */
  const rememberPosition = useCallback(() => {
    try {
      window.sessionStorage.setItem(
        MENU_STATE_KEY,
        JSON.stringify({ scrollY: window.scrollY, category: activeId, at: Date.now() })
      );
    } catch {
      // Private mode or blocked storage: navigation still works, just without restore.
    }
  }, [activeId]);

  /* Come back to the exact position when the product page sends us here. */
  useEffect(() => {
    if (status !== 'ready' || !sections.length) return undefined;

    const wantsRestore = Boolean(location.state?.restoreMenu);
    const wantedCategory = location.state?.category;
    if (!wantsRestore && !wantedCategory) return undefined;

    let saved = null;
    if (wantsRestore) {
      try {
        saved = JSON.parse(window.sessionStorage.getItem(MENU_STATE_KEY) || 'null');
      } catch {
        saved = null;
      }
    }

    const targetId = wantedCategory || saved?.category;
    const targetY = Number(saved?.scrollY);

    suppressSpy.current = true;

    const timer = window.setTimeout(() => {
      if (Number.isFinite(targetY) && targetY > 0) {
        const previous = document.documentElement.style.scrollBehavior;
        document.documentElement.style.scrollBehavior = 'auto';
        window.scrollTo(0, targetY);
        document.documentElement.style.scrollBehavior = previous;
      } else if (targetId && sectionRefs.current[targetId]) {
        sectionRefs.current[targetId].scrollIntoView({ block: 'start' });
      }

      if (targetId) setActiveId(targetId);
      window.setTimeout(() => {
        suppressSpy.current = false;
      }, 400);
    }, 120);

    if (wantsRestore) {
      try {
        window.sessionStorage.removeItem(MENU_STATE_KEY);
      } catch {
        // ignore
      }
    }

    return () => {
      window.clearTimeout(timer);
      suppressSpy.current = false;
    };
  }, [status, sections, location.state]);

  const showNav = status === 'ready' && sections.length > 0;

  return (
    <div className="w-full bg-white">
      <style>{PAGE_STYLES}</style>

      <div className="mx-auto max-w-6xl px-4 pb-16 sm:px-6 sm:pb-20 lg:px-8">
        {/* Introduction */}
        <header className="pt-8 text-center sm:pt-10">
          <p
            className="flex items-center justify-center gap-3 text-[11px] font-semibold uppercase tracking-[0.24em]"
            style={{ color: BERRY }}
          >
            <span aria-hidden="true" className="h-px w-7" style={{ backgroundColor: BERRY }} />
            Explore Our Menu
            <span aria-hidden="true" className="h-px w-7" style={{ backgroundColor: BERRY }} />
          </p>

          <h1
            id={headingId}
            className="mx-auto mt-3 max-w-2xl font-serif text-[1.75rem] font-bold leading-[1.14] tracking-[-0.015em] [text-wrap:balance] sm:text-4xl lg:text-[2.6rem]"
            style={{ color: COCOA }}
          >
            Something Sweet for Every Craving
            <span style={{ color: BERRY }}>.</span>
          </h1>

          <p
            className="mx-auto mt-3 max-w-xl text-[14px] leading-[1.7] sm:text-[15px]"
            style={{ color: COCOA_SOFT }}
          >
            From creamy scoops and delightful kulfis to rich faloodas and refreshing treats,
            discover your favourites at Frosty Pearl&rsquo;s.
          </p>
        </header>

        {/* Mobile / tablet: horizontal category bar */}
        {showNav && (
          <div
            className="sticky z-40 -mx-4 mt-6 border-b bg-white/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6 lg:hidden"
            style={{ top: 'var(--fp-menu-top, 60px)', borderColor: HAIRLINE }}
          >
            <nav aria-label="Menu categories">
              <ul className="fp-menu-scroller flex snap-x gap-2 overflow-x-auto pb-0.5">
                {sections.map((section) => {
                  const isActive = activeId === section.id;
                  return (
                    <li key={section.id} className="snap-start">
                      <button
                        type="button"
                        onClick={() => scrollToSection(section.id)}
                        aria-current={isActive ? 'true' : undefined}
                        className="inline-flex min-h-[40px] items-center whitespace-nowrap rounded-full border px-4 text-[13.5px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9468F] focus-visible:ring-offset-1"
                        style={
                          isActive
                            ? { backgroundColor: BERRY, borderColor: BERRY, color: '#FFFFFF' }
                            : { backgroundColor: '#FFFFFF', borderColor: HAIRLINE, color: COCOA }
                        }
                      >
                        {section.title}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </nav>
          </div>
        )}

        {status === 'loading' && (
          <div
            aria-hidden="true"
            className="sticky z-40 -mx-4 mt-6 border-b bg-white/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6 lg:hidden"
            style={{ top: 'var(--fp-menu-top, 60px)', borderColor: HAIRLINE }}
          >
            <ul className="fp-menu-scroller flex snap-x gap-2 overflow-x-auto pb-0.5">
              {[20, 24, 16, 28].map((width, index) => (
                <li key={index} className="snap-start">
                  <div
                    className="fp-menu-skeleton h-10 rounded-full"
                    style={{ width: `${width * 4}px`, backgroundColor: '#F6F1E4' }}
                  />
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="lg:grid lg:grid-cols-[248px_minmax(0,1fr)] lg:items-start lg:gap-10">
          {/* Desktop category rail placeholder keeps the product grid in its final column. */}
          {status === 'loading' && (
            <aside
              aria-hidden="true"
              className="sticky hidden lg:block"
              style={{ top: 'calc(var(--fp-menu-top, 60px) + 1.5rem)' }}
            >
              <div
                className="fp-menu-skeleton overflow-hidden rounded-2xl border bg-white"
                style={{ borderColor: HAIRLINE }}
              >
                <div
                  className="flex h-[42px] items-center px-4"
                  style={{ backgroundColor: '#F6F1E4' }}
                >
                  <span className="h-3 w-24 rounded" style={{ backgroundColor: HAIRLINE }} />
                </div>
                <ul className="space-y-2 bg-white p-2.5">
                  {Array.from({ length: 5 }).map((_, index) => (
                    <li
                      key={index}
                      className="flex h-[42px] items-center justify-between rounded-lg border px-3.5"
                      style={{ borderColor: HAIRLINE }}
                    >
                      <span
                        className="h-3 rounded"
                        style={{
                          width: `${44 + (index % 3) * 12}%`,
                          backgroundColor: '#F6F1E4',
                        }}
                      />
                      <span className="h-2.5 w-4 rounded" style={{ backgroundColor: HAIRLINE }} />
                    </li>
                  ))}
                </ul>
              </div>
            </aside>
          )}

          {/* Desktop: vertical category rail */}
          {showNav && (
            <aside
              className="sticky hidden lg:block"
              style={{ top: 'calc(var(--fp-menu-top, 60px) + 1.5rem)' }}
            >
              <nav aria-label="Menu categories">
                <div className="overflow-hidden rounded-2xl border" style={{ borderColor: HAIRLINE }}>
                  <p
                    className="px-4 py-3 text-[11px] font-bold uppercase tracking-[0.16em]"
                    style={{ backgroundColor: BERRY, color: '#FFFFFF' }}
                  >
                    All Categories
                  </p>

                  <ul
                    className="fp-menu-rail max-h-[calc(100vh-var(--fp-menu-top,60px)-6rem)] overflow-y-auto bg-white p-2.5"
                  >
                    {sections.map((section) => {
                      const isActive = activeId === section.id;
                      return (
                        <li key={section.id}>
                          <button
                            type="button"
                            ref={(node) => {
                              if (node) railRefs.current[section.id] = node;
                            }}
                            onClick={() => scrollToSection(section.id)}
                            aria-current={isActive ? 'true' : undefined}
                            className="flex w-full items-center justify-between gap-2 rounded-lg border px-3.5 py-2.5 text-left text-[14px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9468F] focus-visible:ring-offset-1"
                            style={
                              isActive
                                ? { backgroundColor: BERRY, borderColor: BERRY, color: '#FFFFFF' }
                                : { backgroundColor: '#FFFFFF', borderColor: HAIRLINE, color: COCOA }
                            }
                          >
                            <span className="truncate">{section.title}</span>
                            <span
                              className="shrink-0 text-[11px] font-medium"
                              style={{ color: isActive ? 'rgba(255,255,255,0.8)' : COCOA_SOFT }}
                            >
                              {section.items.length}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </nav>
            </aside>
          )}

          <div className="min-w-0">
            {/* Loading */}
            {status === 'loading' && (
              <div className="mt-8 lg:mt-0">
                <div
                  className="flex items-center justify-between gap-4 border-b pb-3"
                  style={{ borderColor: HAIRLINE }}
                >
                  <div className="fp-menu-skeleton h-6 w-40 rounded" style={{ backgroundColor: HAIRLINE }} />
                  <div className="fp-menu-skeleton h-3 w-14 rounded" style={{ backgroundColor: HAIRLINE }} />
                </div>
                <div className="fp-menu-skeleton mt-3 h-3 max-w-sm rounded" style={{ backgroundColor: HAIRLINE }} />
                <ul className="mt-4 grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 sm:gap-4 md:grid-cols-3 lg:grid-cols-3">
                  {Array.from({ length: 6 }).map((_, index) => (
                    <li
                      key={index}
                      className="fp-menu-skeleton overflow-hidden rounded-2xl border bg-white"
                      style={{ borderColor: HAIRLINE }}
                    >
                      <div className="aspect-square w-full" style={{ backgroundColor: '#F6F1E4' }} />
                      <div className="space-y-2 p-3.5">
                        <div className="h-3 w-4/5 rounded" style={{ backgroundColor: HAIRLINE }} />
                        <div className="h-3 w-2/5 rounded" style={{ backgroundColor: HAIRLINE }} />
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Error */}
            {status === 'error' && (
              <div
                className="mx-auto mt-10 max-w-md rounded-2xl border bg-white p-6 text-center"
                style={{ borderColor: HAIRLINE }}
              >
                <p className="text-[15px] font-semibold" style={{ color: COCOA }}>
                  We couldn&rsquo;t load the menu.
                </p>
                <p className="mt-2 text-[13.5px] leading-relaxed" style={{ color: COCOA_SOFT }}>
                  Please check your connection and try again.
                </p>
                <button
                  type="button"
                  onClick={() => setReloadKey((key) => key + 1)}
                  className="mt-5 inline-flex min-h-[44px] items-center justify-center rounded-full px-6 text-[14px] font-semibold text-white transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
                  style={{ backgroundColor: BERRY }}
                >
                  Retry
                </button>
              </div>
            )}

            {/* No categories */}
            {status === 'ready' && sections.length === 0 && (
              <p className="mt-12 text-center text-[15px]" style={{ color: COCOA_SOFT }}>
                Our menu is being updated right now. Please check back shortly.
              </p>
            )}

            {/* Category sections */}
            {status === 'ready' &&
              sections.map((section) => (
                <section
                  key={section.id}
                  id={`menu-${section.id}`}
                  ref={(node) => {
                    if (node) sectionRefs.current[section.id] = node;
                  }}
                  aria-labelledby={`menu-heading-${section.id}`}
                  className="mt-10 scroll-mt-[calc(var(--fp-menu-top,60px)+84px)] first:mt-8 sm:mt-12 sm:first:mt-10"
                >
                  <div
                    className="flex items-baseline justify-between gap-4 border-b pb-3"
                    style={{ borderColor: HAIRLINE }}
                  >
                    <h2
                      id={`menu-heading-${section.id}`}
                      className="font-serif text-xl font-bold sm:text-2xl"
                      style={{ color: COCOA }}
                    >
                      {section.title}
                    </h2>
                    <span className="shrink-0 text-[12px] font-medium" style={{ color: COCOA_SOFT }}>
                      {section.items.length} {section.items.length === 1 ? 'item' : 'items'}
                    </span>
                  </div>

                  {section.description && (
                    <p
                      className="mt-2 max-w-2xl text-[13.5px] leading-relaxed"
                      style={{ color: COCOA_SOFT }}
                    >
                      {section.description}
                    </p>
                  )}

                  <ul className="mt-4 grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 sm:gap-4 md:grid-cols-3 lg:grid-cols-3">
                    {section.items.map((product) => (
                      <ProductCard
                        key={product?.id ?? product?.slug}
                        product={product}
                        onOpen={rememberPosition}
                      />
                    ))}
                  </ul>
                </section>
              ))}
          </div>
        </div>
      </div>

      {showScrollTop && (
        <button
          type="button"
          onClick={scrollToTop}
          aria-label="Scroll to top"
          className="fixed bottom-24 right-4 z-40 inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#D9468F] text-white shadow-lg transition-colors hover:bg-[#C3377D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9468F] focus-visible:ring-offset-2 lg:bottom-8 lg:right-8"
        >
          <svg
            viewBox="0 0 24 24"
            aria-hidden="true"
            className="h-5 w-5"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M12 19V5M5 12l7-7 7 7" />
          </svg>
        </button>
      )}
    </div>
  );
}

/* ------------------------------------------------------------ product card */

function ProductCard({ product, onOpen }) {
  const [failed, setFailed] = useState(false);

  const name = typeof product?.name === 'string' ? product.name.trim() : '';
  const description = typeof product?.description === 'string' ? product.description.trim() : '';
  const price = formatPrice(product);
  const badge = getBadge(product);
  const tags = getTags(product);
  const image = typeof product?.image_url === 'string' ? product.image_url.trim() : '';
  const slug = typeof product?.slug === 'string' ? product.slug.trim() : '';

  const body = (
    <>
      <div className="relative aspect-square w-full overflow-hidden" style={{ backgroundColor: '#F6F1E4' }}>
        {/* Fallback sits underneath, so a missing or broken image never leaves a blank box. */}
        <div className="absolute inset-0 flex items-center justify-center" aria-hidden="true">
          <div className="relative h-16 w-16">
            <div className="absolute inset-0 rounded-full" style={{ backgroundColor: MINT }} />
            <div
              className="absolute inset-x-2 bottom-1 h-6 rounded-b-full border-2"
              style={{ borderColor: AQUA }}
            />
          </div>
        </div>

        {image && !failed && (
          <img
            src={getOptimizedCloudinaryImageUrl(image, 700)}
            alt={name}
            loading="lazy"
            decoding="async"
            onError={() => setFailed(true)}
            className="relative h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
          />
        )}

        {badge && (
          <span
            className="absolute left-2.5 top-2.5 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.06em] text-white"
            style={{ backgroundColor: BERRY }}
          >
            {badge}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-3.5 sm:p-4">
        {name && (
          <h3
            className="line-clamp-2 font-serif text-[14.5px] font-bold leading-snug sm:text-[15.5px]"
            style={{ color: COCOA }}
          >
            {name}
          </h3>
        )}

        {description && (
          <p
            className="mt-1 line-clamp-2 text-[12px] leading-relaxed sm:text-[12.5px]"
            style={{ color: COCOA_SOFT }}
          >
            {description}
          </p>
        )}

        {tags.length > 0 && (
          <ul className="mt-2 flex flex-wrap gap-1.5">
            {tags.map((tag) => (
              <li
                key={tag}
                className="rounded-full px-2 py-0.5 text-[10.5px] font-medium"
                style={{ backgroundColor: MINT, color: AQUA }}
              >
                {tag}
              </li>
            ))}
          </ul>
        )}

        {price && (
          <p className="mt-auto pt-2.5 text-[15px] font-bold" style={{ color: BERRY }}>
            {price}
          </p>
        )}
      </div>
    </>
  );

  const shell =
    'group flex h-full flex-col overflow-hidden rounded-2xl border bg-white transition-shadow duration-300 hover:shadow-[0_14px_30px_-24px_rgba(42,30,28,0.55)]';

  return (
    <li>
      {slug ? (
        <Link
          to={`/menu/${slug}`}
          state={{ fromMenu: true }}
          onClick={onOpen}
          className={`${shell} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9468F] focus-visible:ring-offset-2`}
          style={{ borderColor: HAIRLINE }}
        >
          {body}
        </Link>
      ) : (
        <div className={shell} style={{ borderColor: HAIRLINE }}>
          {body}
        </div>
      )}
    </li>
  );
}