import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { productsApi } from '../../services/api';
import { getOptimizedCloudinaryImageUrl } from '../../utils/cloudinaryImageUrl';

/* Palette */
const BERRY = '#D9468F';
const MINT = '#E0F7FA';
const AQUA = '#0891B2';
const COCOA = '#2A1E1C';
const COCOA_SOFT = '#6B5A55';
const HAIRLINE = '#EFE3D6';
const CREAM = '#FFFBEB';

/** Shared with the Menu page so "Back to Menu" can restore the exact position. */
const MENU_STATE_KEY = 'fp:menu:state';

const PAGE_STYLES = `
.fp-pdp-skeleton { animation: fp-pdp-pulse 1.6s ease-in-out infinite; }
@keyframes fp-pdp-pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.55; }
}

@media (prefers-reduced-motion: reduce) {
  .fp-pdp-skeleton { animation: none !important; }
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
    .filter(Boolean);
}

function getBadge(product) {
  if (typeof product?.price_tag === 'string' && product.price_tag.trim()) {
    return product.price_tag.trim();
  }
  if (product?.is_featured) return 'Featured';
  return '';
}

/** Accepts `images` as strings or objects, otherwise falls back to image_url. */
function getImages(product) {
  const list = [];

  if (Array.isArray(product?.images)) {
    product.images.forEach((entry) => {
      const url = typeof entry === 'string' ? entry : entry?.url ?? entry?.image_url ?? '';
      if (typeof url === 'string' && url.trim()) list.push(url.trim());
    });
  }

  const primary = typeof product?.image_url === 'string' ? product.image_url.trim() : '';
  if (primary && !list.includes(primary)) list.unshift(primary);

  return list;
}

function text(value) {
  return typeof value === 'string' ? value.trim() : '';
}

/* -------------------------------------------------------------- component */

export default function ProductDetailsPage() {
  const { slug: identifier } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  const [status, setStatus] = useState('loading');
  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [activeImage, setActiveImage] = useState(0);
  const [imageFailed, setImageFailed] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  /* Product */
  useEffect(() => {
    let cancelled = false;
    setStatus('loading');
    setImageFailed(false);
    setActiveImage(0);

    const load = async () => {
      try {
        const response = await productsApi.getByIdentifier(identifier);
        if (cancelled) return;

        const found = response?.data ?? response;
        if (!found || !text(found.name)) {
          setStatus('notfound');
          return;
        }

        setProduct(found);
        setStatus('ready');
      } catch (error) {
        if (cancelled) return;
        const code = error?.status ?? error?.statusCode ?? error?.response?.status;
        if (code === 404) {
          setStatus('notfound');
          return;
        }
        console.error('Unable to load this product', error);
        setStatus('error');
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [identifier, reloadKey]);

  /* Related products: same category first, topped up with other available items. */
  useEffect(() => {
    if (!product) return undefined;

    let cancelled = false;

    const load = async () => {
      try {
        const currentKey = String(product.id ?? product.slug ?? '');
        const seen = new Set([currentKey]);
        let list = [];

        if (text(product.category_slug)) {
          const sameCategory = await productsApi.list({
            category: product.category_slug,
            available: true,
            limit: 12,
          });
          if (cancelled) return;
          extractList(sameCategory).forEach((item) => {
            const key = String(item?.id ?? item?.slug ?? '');
            if (key && !seen.has(key) && list.length < 4) {
              seen.add(key);
              list.push(item);
            }
          });
        }

        if (list.length < 4) {
          const others = await productsApi.list({ available: true, limit: 24 });
          if (cancelled) return;
          extractList(others).forEach((item) => {
            const key = String(item?.id ?? item?.slug ?? '');
            if (key && !seen.has(key) && list.length < 4) {
              seen.add(key);
              list.push(item);
            }
          });
        }

        setRelated(list);
      } catch (error) {
        if (cancelled) return;
        // A missing related row should never break the page.
        console.error('Unable to load related products', error);
        setRelated([]);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [product]);

  /** Return to the menu, restoring the previous position when we came from it. */
  const goBackToMenu = useCallback(() => {
    let cameFromMenu = Boolean(location.state?.fromMenu);

    if (!cameFromMenu) {
      try {
        const saved = window.sessionStorage.getItem(MENU_STATE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved);
          cameFromMenu = Boolean(parsed) && Date.now() - Number(parsed.at ?? 0) < 1000 * 60 * 60;
        }
      } catch {
        cameFromMenu = false;
      }
    }

    navigate('/menu', cameFromMenu ? { state: { restoreMenu: true } } : undefined);
  }, [location.state, navigate]);

  const images = useMemo(() => getImages(product), [product]);
  const tags = useMemo(() => getTags(product), [product]);
  const badge = getBadge(product);
  const price = formatPrice(product);

  const categoryName = text(product?.category_name);
  const categorySlug = text(product?.category_slug);

  const details = useMemo(() => {
    if (!product) return [];
    return [
      ['Flavour', text(product.flavour)],
      ['Serves', text(product.serving_size)],
      ['Ingredients', text(product.ingredients)],
      ['Allergens', text(product.allergens)],
    ].filter(([, value]) => value);
  }, [product]);

  const variants = useMemo(() => {
    if (!Array.isArray(product?.variants)) return [];
    return product.variants
      .map((variant) => ({
        label: text(variant?.label) || text(variant?.name) || text(variant?.size),
        price: formatPrice(variant),
      }))
      .filter((variant) => variant.label);
  }, [product]);

  /* ------------------------------------------------------------- render */

  if (status === 'loading') {
    return (
      <div className="w-full bg-white">
        <style>{PAGE_STYLES}</style>
        <div className="mx-auto max-w-6xl px-4 pb-16 pt-6 sm:px-6 lg:px-8">
          <div className="fp-pdp-skeleton h-3 w-52 rounded" style={{ backgroundColor: HAIRLINE }} />
          <div className="mt-6 grid gap-8 lg:grid-cols-2 lg:gap-12">
            <div className="fp-pdp-skeleton aspect-square w-full rounded-2xl" style={{ backgroundColor: '#F6F1E4' }} />
            <div className="space-y-4">
              <div className="fp-pdp-skeleton h-3 w-24 rounded" style={{ backgroundColor: HAIRLINE }} />
              <div className="fp-pdp-skeleton h-8 w-3/4 rounded" style={{ backgroundColor: HAIRLINE }} />
              <div className="fp-pdp-skeleton h-6 w-24 rounded" style={{ backgroundColor: HAIRLINE }} />
              <div className="fp-pdp-skeleton h-3 w-full rounded" style={{ backgroundColor: HAIRLINE }} />
              <div className="fp-pdp-skeleton h-3 w-11/12 rounded" style={{ backgroundColor: HAIRLINE }} />
              <div className="fp-pdp-skeleton h-3 w-2/3 rounded" style={{ backgroundColor: HAIRLINE }} />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (status === 'notfound' || status === 'error') {
    return (
      <div className="w-full bg-white">
        <style>{PAGE_STYLES}</style>
        <div className="mx-auto max-w-xl px-4 py-20 text-center sm:px-6">
          <p className="font-serif text-2xl font-bold" style={{ color: COCOA }}>
            {status === 'notfound'
              ? 'Sorry, we couldn\u2019t find this product.'
              : 'We couldn\u2019t load this product.'}
          </p>
          <p className="mt-2 text-[14.5px] leading-relaxed" style={{ color: COCOA_SOFT }}>
            {status === 'notfound'
              ? 'It may have been removed or the link may be incorrect.'
              : 'Please check your connection and try again.'}
          </p>

          <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <button
              type="button"
              onClick={goBackToMenu}
              className="inline-flex min-h-[46px] items-center justify-center rounded-full px-6 text-[14.5px] font-semibold text-white transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
              style={{ backgroundColor: BERRY }}
            >
              Back to Menu
            </button>

            {status === 'error' && (
              <button
                type="button"
                onClick={() => setReloadKey((key) => key + 1)}
                className="inline-flex min-h-[46px] items-center justify-center rounded-full border bg-white px-6 text-[14.5px] font-semibold transition-colors hover:bg-[#FFFBEB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9468F]"
                style={{ borderColor: HAIRLINE, color: COCOA }}
              >
                Retry
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  const currentImage = images[activeImage] ?? '';

  return (
    <div className="w-full bg-white">
      <style>{PAGE_STYLES}</style>

      <div className="mx-auto max-w-6xl px-4 pb-16 sm:px-6 sm:pb-20 lg:px-8">
        {/* Breadcrumb + back */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-5">
          <nav aria-label="Breadcrumb" className="min-w-0">
            <ol className="flex flex-wrap items-center gap-1.5 text-[12px] sm:text-[12.5px]" style={{ color: COCOA_SOFT }}>
              <li>
                <Link to="/" className="hover:underline">
                  Home
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li>
                <Link to="/menu" className="hover:underline">
                  Menu
                </Link>
              </li>
              {categoryName && (
                <>
                  <li aria-hidden="true">/</li>
                  <li className="truncate">
                    <Link
                      to="/menu"
                      state={categorySlug ? { category: categorySlug } : undefined}
                      className="hover:underline"
                    >
                      {categoryName}
                    </Link>
                  </li>
                </>
              )}
              <li aria-hidden="true">/</li>
              <li className="truncate font-medium" style={{ color: COCOA }} aria-current="page">
                {text(product?.name)}
              </li>
            </ol>
          </nav>

          <button
            type="button"
            onClick={goBackToMenu}
            className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-full border bg-white px-4 text-[13px] font-semibold transition-colors hover:bg-[#FFFBEB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9468F]"
            style={{ borderColor: HAIRLINE, color: COCOA }}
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
            Back to Menu
          </button>
        </div>

        {/* Product */}
        <div className="mt-5 grid gap-7 lg:mt-8 lg:grid-cols-[minmax(0,1.02fr)_minmax(0,0.98fr)] lg:gap-12">
          {/* Gallery */}
          <div>
            <div
              className="relative aspect-square w-full overflow-hidden rounded-2xl border"
              style={{ borderColor: HAIRLINE, backgroundColor: '#F6F1E4' }}
            >
              <div className="absolute inset-0 flex items-center justify-center" aria-hidden="true">
                <div className="relative h-24 w-24">
                  <div className="absolute inset-0 rounded-full" style={{ backgroundColor: MINT }} />
                  <div
                    className="absolute inset-x-3 bottom-2 h-8 rounded-b-full border-2"
                    style={{ borderColor: AQUA }}
                  />
                </div>
              </div>

              {currentImage && !imageFailed && (
                <img
                  key={currentImage}
                  src={getOptimizedCloudinaryImageUrl(currentImage, 1200)}
                  alt={text(product?.name)}
                  decoding="async"
                  onError={() => setImageFailed(true)}
                  className="relative h-full w-full object-cover"
                />
              )}

              {badge && (
                <span
                  className="absolute left-3 top-3 rounded-full px-3 py-1 text-[10.5px] font-bold uppercase tracking-[0.06em] text-white"
                  style={{ backgroundColor: BERRY }}
                >
                  {badge}
                </span>
              )}
            </div>

            {images.length > 1 && (
              <ul className="mt-3 flex gap-2.5 overflow-x-auto pb-1">
                {images.map((image, index) => (
                  <li key={`${image}-${index}`}>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveImage(index);
                        setImageFailed(false);
                      }}
                      aria-label={`Show image ${index + 1}`}
                      aria-current={index === activeImage ? 'true' : undefined}
                      className="block h-16 w-16 overflow-hidden rounded-xl border-2 transition-colors sm:h-20 sm:w-20"
                      style={{
                        borderColor: index === activeImage ? BERRY : HAIRLINE,
                        backgroundColor: '#F6F1E4',
                      }}
                    >
                      <img
                        src={getOptimizedCloudinaryImageUrl(image, 240)}
                        alt=""
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover"
                      />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Information */}
          <div className="min-w-0">
            {categoryName && (
              <p
                className="text-[10.5px] font-semibold uppercase tracking-[0.2em]"
                style={{ color: AQUA }}
              >
                {categoryName}
              </p>
            )}

            <h1
              className="mt-1.5 font-serif text-[1.7rem] font-bold leading-[1.15] tracking-[-0.01em] [overflow-wrap:anywhere] sm:text-4xl"
              style={{ color: COCOA }}
            >
              {text(product?.name)}
            </h1>

            {price && (
              <p className="mt-3 text-[1.6rem] font-bold sm:text-[1.8rem]" style={{ color: BERRY }}>
                {price}
              </p>
            )}

            {variants.length > 0 && (
              <ul className="mt-3 flex flex-wrap gap-2">
                {variants.map((variant) => (
                  <li
                    key={variant.label}
                    className="flex items-center gap-2 rounded-full border px-3 py-1.5 text-[12.5px]"
                    style={{ borderColor: HAIRLINE, color: COCOA }}
                  >
                    <span className="font-semibold">{variant.label}</span>
                    {variant.price && <span style={{ color: COCOA_SOFT }}>{variant.price}</span>}
                  </li>
                ))}
              </ul>
            )}

            {tags.length > 0 && (
              <ul className="mt-4 flex flex-wrap gap-2">
                {tags.map((tag) => (
                  <li
                    key={tag}
                    className="rounded-full px-2.5 py-1 text-[11.5px] font-medium"
                    style={{ backgroundColor: MINT, color: AQUA }}
                  >
                    {tag}
                  </li>
                ))}
              </ul>
            )}

            {text(product?.description) && (
              <p
                className="mt-5 max-w-[58ch] text-[14.5px] leading-[1.75] sm:text-[15px]"
                style={{ color: COCOA_SOFT }}
              >
                {text(product.description)}
              </p>
            )}

            {details.length > 0 && (
              <dl
                className="mt-6 divide-y rounded-2xl border bg-white"
                style={{ borderColor: HAIRLINE }}
              >
                {details.map(([label, value]) => (
                  <div key={label} className="grid gap-1 px-4 py-3 sm:grid-cols-[120px_minmax(0,1fr)] sm:gap-3" style={{ borderColor: HAIRLINE }}>
                    <dt className="text-[11.5px] font-semibold uppercase tracking-[0.1em]" style={{ color: COCOA_SOFT }}>
                      {label}
                    </dt>
                    <dd className="text-[13.5px] leading-relaxed" style={{ color: COCOA }}>
                      {value}
                    </dd>
                  </div>
                ))}
              </dl>
            )}

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={goBackToMenu}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full px-6 text-[14.5px] font-semibold text-white transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
                style={{ backgroundColor: BERRY }}
              >
                Back to Menu
              </button>
              <Link
                to="/menu"
                className="inline-flex min-h-[48px] items-center justify-center rounded-full border bg-white px-6 text-[14.5px] font-semibold transition-colors hover:bg-[#FFFBEB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9468F]"
                style={{ borderColor: HAIRLINE, color: COCOA }}
              >
                See the full menu
              </Link>
            </div>
          </div>
        </div>

        {/* Related */}
        {related.length > 0 && (
          <section className="mt-14 border-t pt-10 sm:mt-16" style={{ borderColor: HAIRLINE }}>
            <h2 className="font-serif text-xl font-bold sm:text-2xl" style={{ color: COCOA }}>
              You Might Also Love
            </h2>

            <ul className="mt-5 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
              {related.map((item) => (
                <li key={item?.id ?? item?.slug}>
                  <RelatedCard product={item} />
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}

/* --------------------------------------------------------- related card */

function RelatedCard({ product }) {
  const [failed, setFailed] = useState(false);

  const name = text(product?.name);
  const image = text(product?.image_url);
  const slug = text(product?.slug);
  const price = formatPrice(product);
  const badge = getBadge(product);

  const shell =
    'group flex h-full flex-col overflow-hidden rounded-2xl border bg-white transition-shadow duration-300 hover:shadow-[0_14px_30px_-24px_rgba(42,30,28,0.55)]';

  return (
    <Link
      to={`/menu/${slug}`}
      state={{ fromMenu: true }}
      className={`${shell} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9468F] focus-visible:ring-offset-2`}
      style={{ borderColor: HAIRLINE }}
    >
      <div className="relative aspect-square w-full overflow-hidden" style={{ backgroundColor: '#F6F1E4' }}>
        <div className="absolute inset-0 flex items-center justify-center" aria-hidden="true">
          <div className="relative h-14 w-14">
            <div className="absolute inset-0 rounded-full" style={{ backgroundColor: MINT }} />
            <div
              className="absolute inset-x-2 bottom-1 h-5 rounded-b-full border-2"
              style={{ borderColor: AQUA }}
            />
          </div>
        </div>

        {image && !failed && (
          <img
            src={getOptimizedCloudinaryImageUrl(image, 600)}
            alt={name}
            loading="lazy"
            decoding="async"
            onError={() => setFailed(true)}
            className="relative h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
          />
        )}

        {badge && (
          <span
            className="absolute left-2 top-2 rounded-full px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-[0.06em] text-white"
            style={{ backgroundColor: BERRY }}
          >
            {badge}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-3 sm:p-3.5">
        <h3
          className="line-clamp-2 font-serif text-[13.5px] font-bold leading-snug sm:text-[14.5px]"
          style={{ color: COCOA }}
        >
          {name}
        </h3>
        {price && (
          <p className="mt-auto pt-2 text-[14px] font-bold" style={{ color: BERRY }}>
            {price}
          </p>
        )}
      </div>
    </Link>
  );
}