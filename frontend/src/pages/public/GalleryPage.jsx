import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { galleryApi } from '../../services/api';
import { getOptimizedCloudinaryImageUrl } from '../../utils/cloudinaryImageUrl';

/* Palette */
const BERRY = '#D9468F';
const MINT = '#E0F7FA';
const AQUA = '#0891B2';
const COCOA = '#2A1E1C';
const COCOA_SOFT = '#6B5A55';
const HAIRLINE = '#EFE3D6';
const PEACH = '#F3D1B9';

const PAGE_SIZE = 100;
const MAX_PAGES = 3;

/**
 * Puzzle spans. The pattern repeats every six images, so any number of photos
 * composes into a balanced grid instead of a uniform matrix.
 */
const DESKTOP_SPANS = [
  'lg:col-span-2 lg:row-span-2',
  'lg:col-span-1 lg:row-span-1',
  'lg:col-span-1 lg:row-span-1',
  'lg:col-span-1 lg:row-span-2',
  'lg:col-span-1 lg:row-span-1',
  'lg:col-span-2 lg:row-span-1',
];

const MOBILE_SPANS = [
  'col-span-2 row-span-2',
  'col-span-1 row-span-1',
  'col-span-1 row-span-2',
  'col-span-1 row-span-1',
  'col-span-2 row-span-1',
  'col-span-1 row-span-1',
];

const PAGE_STYLES = `
.fp-gal-skeleton { animation: fp-gal-pulse 1.6s ease-in-out infinite; }
@keyframes fp-gal-pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.55; }
}
.fp-gal-fade { animation: fp-gal-in 0.5s ease both; }
@keyframes fp-gal-in {
  from { opacity: 0; }
  to { opacity: 1; }
}

@media (prefers-reduced-motion: reduce) {
  .fp-gal-skeleton, .fp-gal-fade { animation: none !important; }
}
`;

/* ---------------------------------------------------------------- helpers */

function extractList(response) {
  const payload = response?.data ?? response;
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  return [];
}

function text(value) {
  return typeof value === 'string' ? value.trim() : '';
}

/* -------------------------------------------------------------- component */

export default function GalleryPage() {
  const [status, setStatus] = useState('loading');
  const [images, setImages] = useState([]);
  const [reloadKey, setReloadKey] = useState(0);
  const [openIndex, setOpenIndex] = useState(null);

  const headingId = useId();
  const closeRef = useRef(null);
  const lastTrigger = useRef(null);

  /* Load every public image. */
  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setStatus('loading');
      try {
        const firstPage = await galleryApi.list({ page: 1, limit: PAGE_SIZE });
        if (cancelled) return;

        let all = extractList(firstPage);
        const totalPages = Number(firstPage?.pagination?.totalPages) || 1;

        if (totalPages > 1) {
          const pages = [];
          for (let page = 2; page <= Math.min(totalPages, MAX_PAGES); page += 1) {
            pages.push(galleryApi.list({ page, limit: PAGE_SIZE }));
          }
          const rest = await Promise.all(pages);
          if (cancelled) return;
          rest.forEach((response) => {
            all = all.concat(extractList(response));
          });
        }

        setImages(all.filter((item) => text(item?.image_url)));
        setStatus('ready');
      } catch (error) {
        if (cancelled) return;
        console.error('Unable to load the gallery', error);
        setStatus('error');
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const close = useCallback(() => {
    setOpenIndex(null);
    window.requestAnimationFrame(() => lastTrigger.current?.focus?.());
  }, []);

  const step = useCallback(
    (direction) => {
      setOpenIndex((current) => {
        if (current === null || images.length === 0) return current;
        return (current + direction + images.length) % images.length;
      });
    },
    [images.length]
  );

  const open = useCallback((index, event) => {
    lastTrigger.current = event?.currentTarget ?? null;
    setOpenIndex(index);
  }, []);

  /* Lightbox: scroll lock, focus, keyboard. */
  useEffect(() => {
    if (openIndex === null) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (event) => {
      if (event.key === 'Escape') close();
      else if (event.key === 'ArrowRight') step(1);
      else if (event.key === 'ArrowLeft') step(-1);
    };

    document.addEventListener('keydown', onKeyDown);
    const timer = window.setTimeout(() => closeRef.current?.focus(), 40);

    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
      window.clearTimeout(timer);
    };
  }, [openIndex, close, step]);

  const active = openIndex === null ? null : images[openIndex];

  return (
    <div className="w-full bg-white">
      <style>{PAGE_STYLES}</style>

      <div className="mx-auto max-w-6xl px-4 pb-20 pt-10 sm:px-6 sm:pt-12 lg:px-8">
        {/* Introduction */}
        <header className="mx-auto max-w-2xl text-center">
          {/* Small scoop motif, drawn in CSS. */}
          <div aria-hidden="true" className="mb-5 flex items-end justify-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: PEACH }} />
            <span className="h-3.5 w-3.5 rounded-full" style={{ backgroundColor: BERRY }} />
            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: MINT, boxShadow: `inset 0 0 0 1px ${AQUA}` }} />
          </div>

          <p
            className="text-[11px] font-semibold uppercase tracking-[0.24em]"
            style={{ color: BERRY }}
          >
            A Glimpse of Frosty Pearl&rsquo;s
          </p>

          <h1
            id={headingId}
            className="mx-auto mt-3 max-w-xl font-serif text-[1.85rem] font-bold leading-[1.12] tracking-[-0.015em] [text-wrap:balance] sm:text-4xl lg:text-[2.7rem]"
            style={{ color: COCOA }}
          >
            A Gallery Full of Sweet Moments
            <span style={{ color: BERRY }}>.</span>
          </h1>

          <p
            className="mx-auto mt-4 max-w-xl text-[14px] leading-[1.7] sm:text-[15px]"
            style={{ color: COCOA_SOFT }}
          >
            From delightful scoops and refreshing treats to the little moments inside our shop,
            take a look at what makes Frosty Pearl&rsquo;s special.
          </p>
        </header>

        {/* Loading */}
        {status === 'loading' && (
          <div
            className="mt-10 grid auto-rows-[120px] grid-cols-2 gap-3 [grid-auto-flow:dense] sm:auto-rows-[150px] lg:mt-12 lg:auto-rows-[168px] lg:grid-cols-4 lg:gap-4"
            aria-hidden="true"
          >
            {Array.from({ length: 8 }).map((_, index) => (
              <div
                key={index}
                className={`fp-gal-skeleton overflow-hidden rounded-xl sm:rounded-2xl ${MOBILE_SPANS[index % MOBILE_SPANS.length]} ${DESKTOP_SPANS[index % DESKTOP_SPANS.length]}`}
                style={{ backgroundColor: '#F6F1E4' }}
              />
            ))}
          </div>
        )}

        {/* Error */}
        {status === 'error' && (
          <div
            className="mx-auto mt-10 max-w-md rounded-2xl border bg-white p-6 text-center"
            style={{ borderColor: HAIRLINE }}
          >
            <p className="font-serif text-lg font-bold" style={{ color: COCOA }}>
              We couldn&rsquo;t load the gallery.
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

        {/* Empty */}
        {status === 'ready' && images.length === 0 && (
          <p
            className="mx-auto mt-14 max-w-md text-center text-[15px] leading-relaxed"
            style={{ color: COCOA_SOFT }}
          >
            Our gallery is being refreshed right now. Please check back soon for a look inside
            Frosty Pearl&rsquo;s.
          </p>
        )}

        {/* Puzzle gallery */}
        {status === 'ready' && images.length > 0 && (
          <ul className="mt-10 grid auto-rows-[120px] grid-cols-2 gap-3 [grid-auto-flow:dense] sm:auto-rows-[150px] lg:mt-12 lg:auto-rows-[168px] lg:grid-cols-4 lg:gap-4">
            {images.map((image, index) => (
              <li
                key={image?.id ?? `${image?.image_url}-${index}`}
                className={`${MOBILE_SPANS[index % MOBILE_SPANS.length]} ${DESKTOP_SPANS[index % DESKTOP_SPANS.length]}`}
              >
                <GalleryTile
                  image={image}
                  index={index}
                  onOpen={(event) => open(index, event)}
                />
              </li>
            ))}
          </ul>
        )}
      </div>

      {active && (
        <Lightbox
          image={active}
          position={openIndex}
          total={images.length}
          closeRef={closeRef}
          onClose={close}
          onPrev={() => step(-1)}
          onNext={() => step(1)}
        />
      )}
    </div>
  );
}

/* ------------------------------------------------------------- gallery tile */

function GalleryTile({ image, index, onOpen }) {
  const [failed, setFailed] = useState(false);

  const url = text(image?.image_url);
  const title = text(image?.title);

  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={title ? `Open image: ${title}` : `Open gallery image ${index + 1}`}
      className="group relative h-full w-full overflow-hidden rounded-xl bg-[#F6F1E4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9468F] focus-visible:ring-offset-2 sm:rounded-2xl"
    >
      {/* Fallback sits underneath, so a failed image never breaks the grid. */}
      <div className="absolute inset-0 flex items-center justify-center" aria-hidden="true">
        <div className="relative h-14 w-14">
          <div className="absolute inset-0 rounded-full" style={{ backgroundColor: MINT }} />
          <div
            className="absolute inset-x-2 bottom-1 h-5 rounded-b-full border-2"
            style={{ borderColor: AQUA }}
          />
        </div>
      </div>

      {url && !failed && (
        <img
          src={getOptimizedCloudinaryImageUrl(url, 900)}
          alt={title || 'Frosty Pearl\u2019s gallery photo'}
          loading={index < 4 ? 'eager' : 'lazy'}
          decoding="async"
          onError={() => setFailed(true)}
          className="relative h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
        />
      )}

      {/* Hover veil keeps the photo the hero while hinting it opens. */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{ background: 'linear-gradient(to top, rgba(42,30,28,0.42), rgba(42,30,28,0) 55%)' }}
      />

      {title && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 translate-y-1 p-3 text-left text-[12px] font-semibold text-white opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100 sm:text-[12.5px]"
        >
          {title}
        </span>
      )}
    </button>
  );
}

/* ----------------------------------------------------------------- lightbox */

function Lightbox({ image, position, total, closeRef, onClose, onPrev, onNext }) {
  const [failed, setFailed] = useState(false);

  const url = text(image?.image_url);
  const title = text(image?.title);
  const description = text(image?.description);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title ? `Gallery image: ${title}` : 'Gallery image'}
      className="fp-gal-fade fixed inset-0 z-[60] flex flex-col bg-[#1a1310]/95 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="flex items-center justify-between px-4 py-3 sm:px-6">
        <p className="text-[12px] font-medium text-white/70">
          {position + 1} / {total}
        </p>
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label="Close gallery image"
          className="inline-flex h-11 w-11 items-center justify-center rounded-full text-white/90 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
        >
          <svg
            viewBox="0 0 24 24"
            aria-hidden="true"
            className="h-5 w-5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
          >
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </div>

      <div
        className="relative flex flex-1 items-center justify-center px-3 pb-2 sm:px-16"
        onMouseDown={(event) => {
          if (event.target === event.currentTarget) onClose();
        }}
      >
        <div className="relative max-h-full">
          {url && !failed ? (
            <img
              src={getOptimizedCloudinaryImageUrl(url, 1800)}
              alt={title || 'Frosty Pearl\u2019s gallery photo'}
              decoding="async"
              onError={() => setFailed(true)}
              className="max-h-[74vh] w-auto max-w-full rounded-lg object-contain sm:max-h-[78vh]"
            />
          ) : (
            <div
              className="flex h-[50vh] w-[80vw] max-w-md items-center justify-center rounded-lg"
              style={{ backgroundColor: '#2A1E1C' }}
            >
              <p className="text-[13px] text-white/70">This image isn&rsquo;t available right now.</p>
            </div>
          )}
        </div>

        {total > 1 && (
          <>
            <button
              type="button"
              onClick={onPrev}
              aria-label="Previous image"
              className="absolute left-2 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/15 text-white transition-colors hover:bg-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white sm:left-4"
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
                <path d="M15 6l-6 6 6 6" />
              </svg>
            </button>

            <button
              type="button"
              onClick={onNext}
              aria-label="Next image"
              className="absolute right-2 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/15 text-white transition-colors hover:bg-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white sm:right-4"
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
                <path d="M9 6l6 6-6 6" />
              </svg>
            </button>
          </>
        )}
      </div>

      {(title || description) && (
        <div className="mx-auto max-w-2xl px-5 pb-6 text-center">
          {title && <p className="font-serif text-[15px] font-bold text-white">{title}</p>}
          {description && (
            <p className="mt-1 text-[12.5px] leading-relaxed text-white/70">{description}</p>
          )}
        </div>
      )}
    </div>
  );
}