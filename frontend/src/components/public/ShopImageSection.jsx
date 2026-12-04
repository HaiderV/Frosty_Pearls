import { useEffect, useId, useRef, useState } from 'react';
import shopPhoto from '../../assets/shop.jpg';
import shop_1 from '../../assets/shop_1.jpg';
import shop_2 from '../../assets/shop_2.jpg';
import shop_3 from '../../assets/shop_3.jpg';

/**
 * Supply the four shop photographs here, or pass `photos` when rendering.
 * Each entry takes a `src` (imported asset or URL), a `caption` and an
 * optional `alt`. Leave `src` empty and a labelled placeholder is shown.
 *
 *   import shopOne from '../../assets/shop-1.jpg';
 *   const SHOP_PHOTOS = [{ src: shopOne, caption: 'The Ambience' }, ...];
 */
const SHOP_PHOTOS = [
  { src: shopPhoto, caption: 'The Ambience' },
  { src: shop_1, caption: 'The Experience' },
  { src: shop_2, caption: 'Sweet Details' },
  { src: shop_3, caption: 'Your Happy Place' },
];

/** Warm peach band, scoped to this section only. */
const PEACH_SURFACE = '#f3ccb0';

/**
 * Component-scoped styles. Reveal and hover are opacity/transform only, and
 * everything is switched off under reduced motion.
 */
const SHOP_STYLES = `
.fp-shop-reveal {
  opacity: 0;
  transform: translate3d(0, 18px, 0);
  transition: opacity 0.85s ease, transform 0.85s cubic-bezier(0.22, 0.61, 0.36, 1);
}
.fp-shop-reveal.is-in {
  opacity: 1;
  transform: translate3d(0, 0, 0);
}
.fp-shop-tile img {
  transition: transform 0.9s cubic-bezier(0.22, 0.61, 0.36, 1);
}
.fp-shop-tile:hover img,
.fp-shop-tile:focus-within img {
  transform: scale(1.06);
}

@media (prefers-reduced-motion: reduce) {
  .fp-shop-reveal {
    opacity: 1 !important;
    transform: none !important;
    transition: none !important;
  }
  .fp-shop-tile img,
  .fp-shop-tile:hover img,
  .fp-shop-tile:focus-within img {
    transition: none !important;
    transform: none !important;
  }
}
`;

/** Clearly identifiable placeholder until the real photographs are added. */
function PhotoPlaceholder({ index }) {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-2.5 border-2 border-dashed border-ink/15 bg-white/55">
      <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
        className="h-6 w-6 text-ink/35"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M4 8.5A2.5 2.5 0 0 1 6.5 6h1.2a2 2 0 0 0 1.7-.95l.5-.8A2 2 0 0 1 11.6 3h.8a2 2 0 0 1 1.7.95l.5.8A2 2 0 0 0 16.3 6h1.2A2.5 2.5 0 0 1 20 8.5v8A2.5 2.5 0 0 1 17.5 19h-11A2.5 2.5 0 0 1 4 16.5z" />
        <circle cx="12" cy="12" r="3.2" />
      </svg>
      <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink/45">
        Photo {index}
      </span>
    </div>
  );
}

export default function ShopImageSection({ photos = SHOP_PHOTOS, className = '' }) {
  const [revealed, setRevealed] = useState(false);
  const blockRef = useRef(null);
  const headingId = useId();

  useEffect(() => {
    const node = blockRef.current;
    if (!node) return undefined;

    // Already on screen (or no observer support): show it straight away.
    const rect = node.getBoundingClientRect();
    const startsInView = rect.top < window.innerHeight && rect.bottom > 0;
    if (startsInView || typeof IntersectionObserver === 'undefined') {
      setRevealed(true);
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setRevealed(true);
            observer.disconnect();
          }
        });
      },
      { threshold: 0.1, rootMargin: '0px 0px -8% 0px' }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <section className={`w-full ${className}`.trim()} aria-labelledby={headingId}>
      <style>{SHOP_STYLES}</style>

      <div
        className="w-full px-4 py-14 sm:px-6 sm:py-16 lg:px-8 lg:py-20"
        style={{ backgroundColor: PEACH_SURFACE }}
      >
        <div
          ref={blockRef}
          className={`fp-shop-reveal mx-auto max-w-6xl ${revealed ? 'is-in' : ''}`.trim()}
        >
          {/* Header */}
          <div className="grid gap-6 md:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] md:items-end md:gap-12">
            <div>
              <p className="flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.24em] text-frost-deep">
                <span aria-hidden="true" className="h-px w-8 bg-frost-deep/70" />
                Take a Look Around
              </p>

              <h2
                id={headingId}
                className="mt-5 max-w-[18ch] font-serif text-[2rem] font-bold leading-[1.1] tracking-[-0.015em] text-ink [text-wrap:balance] sm:text-4xl lg:text-[2.9rem]"
              >
                A Little Place, A Lot of Sweetness
                <span className="text-berry">.</span>
              </h2>
            </div>

            <p className="max-w-[52ch] text-[15px] leading-[1.75] text-ink-soft sm:text-[15.5px] md:pb-1">
              Step into Frosty Pearl&rsquo;s, where delightful desserts, cosy corners and sweet
              moments come together. Whether you&rsquo;re here for a quick treat or a little time
              with your favourites, there&rsquo;s always something to enjoy.
            </p>
          </div>

          {/* Four square photographs */}
          <ul className="mx-auto mt-10 grid max-w-[880px] grid-cols-2 gap-4 sm:mt-12 sm:gap-6 lg:gap-8">
            {photos.slice(0, 4).map((photo, i) => (
              <li key={photo?.caption ?? i} className={i % 2 === 1 ? 'md:mt-8' : ''}>
                <figure className="group m-0">
                  <div className="fp-shop-tile relative aspect-square w-full overflow-hidden rounded-[1.25rem] bg-white shadow-[0_20px_40px_-30px_rgba(31,41,55,0.55)] ring-1 ring-white sm:rounded-[1.5rem]">
                    {photo?.src ? (
                      <img
                        src={photo.src}
                        alt={photo.alt || photo.caption || ''}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <PhotoPlaceholder index={i + 1} />
                    )}
                  </div>

                  <figcaption className="mt-3 flex items-baseline gap-2 text-[13px] font-medium text-ink sm:text-sm">
                    <span
                      aria-hidden="true"
                      className="font-serif text-[11px] font-semibold tracking-[0.1em] text-frost-deep"
                    >
                      0{i + 1}
                    </span>
                    {photo?.caption}
                  </figcaption>
                </figure>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
