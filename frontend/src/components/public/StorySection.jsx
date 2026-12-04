import { useEffect, useId, useRef, useState } from 'react';
import shopPhoto from '../../assets/shop.jpg';

/**
 * Supply the shop photograph here, or pass `imageSrc` when rendering.
 * Works with either an imported asset or a URL, e.g.
 *   import shopPhoto from '../../assets/shop.jpg';
 *   const SHOP_IMAGE = shopPhoto;
 * Leave it empty and the section falls back to a quiet brand panel.
 */
const SHOP_IMAGE = shopPhoto;

/** Deep berry surface, scoped to this section only. */
const BERRY_SURFACE = '#8f2543';

const HIGHLIGHTS = [
  {
    number: '01',
    title: 'Handcrafted with Care',
    body: 'Every scoop is an invitation to enjoy carefully crafted flavours and the goodness of a delightful dessert.',
  },
  {
    number: '02',
    title: 'Quality in Every Bite',
    body: 'We believe in premium quality, real milk, natural ingredients and fresh fruits to bring genuine flavour to every treat.',
  },
  {
    number: '03',
    title: 'A Place for Sweet Moments',
    body: "Whether you're stopping by to enjoy a dessert, grabbing a takeaway or celebrating with a bulk order, there's always a reason to make it a little sweeter.",
  },
];

/**
 * Component-scoped styles. The reveal is opacity/transform only, and it is
 * switched off entirely under reduced motion.
 */
const STORY_STYLES = `
.fp-story-reveal {
  opacity: 0;
  transform: translate3d(0, 18px, 0);
  transition: opacity 0.85s ease, transform 0.85s cubic-bezier(0.22, 0.61, 0.36, 1);
}
.fp-story-reveal.is-in {
  opacity: 1;
  transform: translate3d(0, 0, 0);
}
.fp-story-media {
  transition-delay: 0.12s;
}

@media (prefers-reduced-motion: reduce) {
  .fp-story-reveal {
    opacity: 1 !important;
    transform: none !important;
    transition: none !important;
  }
}
`;

/** Quiet brand panel used only until the real photograph is supplied. */
function ImageFallback() {
  return (
    <div
      aria-hidden="true"
      className="relative flex h-full w-full items-center justify-center overflow-hidden bg-white/10"
    >
      <div className="absolute -right-12 -top-12 h-48 w-48 rounded-full bg-honey/80" />
      <div className="absolute -bottom-16 -left-10 h-44 w-44 rounded-full bg-white/20" />
      <div className="relative h-28 w-28 rounded-full border-[7px] border-white/50" />
    </div>
  );
}

export default function StorySection({
  imageSrc = SHOP_IMAGE,
  imageAlt = "The Frosty Pearl's shop",
  className = '',
}) {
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
      { threshold: 0.12, rootMargin: '0px 0px -8% 0px' }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <section className={`w-full ${className}`.trim()} aria-labelledby={headingId}>
      <style>{STORY_STYLES}</style>

      <div
        className="w-full px-4 py-14 sm:px-6 sm:py-16 lg:px-8 lg:py-20"
        style={{ backgroundColor: BERRY_SURFACE }}
      >
        <div
          ref={blockRef}
          className={`fp-story-reveal mx-auto max-w-6xl ${revealed ? 'is-in' : ''}`.trim()}
        >
          <div className="grid gap-10 md:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] md:items-start md:gap-10 lg:gap-16">
            {/* Story */}
            <div className="md:pt-2 lg:pt-4">
              <p className="flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.24em] text-honey">
                <span aria-hidden="true" className="h-px w-8 bg-honey" />
                A Little About Us
              </p>

              <h2
                id={headingId}
                className="mt-5 max-w-[16ch] font-serif text-[2.1rem] font-bold leading-[1.08] tracking-[-0.015em] text-white [text-wrap:balance] sm:text-5xl lg:text-[3.4rem]"
              >
                More Than Just a Scoop
                <span className="text-honey">.</span>
              </h2>

              <p className="mt-6 max-w-[56ch] text-[15.5px] leading-[1.8] text-white/85 sm:text-base">
                At Frosty Pearl&rsquo;s, we believe every dessert should be an experience worth
                savouring. From handcrafted ice creams to rich faloodas, creamy kulfis and
                refreshing lassis, there&rsquo;s something sweet waiting for everyone.
              </p>
            </div>

            {/* Shop photograph */}
            <figure className="fp-story-media relative m-0 aspect-square w-full max-w-[320px] justify-self-center overflow-hidden rounded-[1.5rem] border border-white/15 bg-white/5 shadow-[0_34px_70px_-40px_rgba(0,0,0,0.85)] sm:max-w-[380px] sm:rounded-[1.75rem] md:mt-4 md:justify-self-end lg:mt-6">
              {imageSrc ? (
                <img
                  src={imageSrc}
                  alt={imageAlt}
                  loading="lazy"
                  decoding="async"
                  className="block h-full w-full object-cover"
                />
              ) : (
                <ImageFallback />
              )}

              {/* Honey matte, drawn inside the frame so it never crops the photo. */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-3 rounded-[1.1rem] border border-honey/45 sm:inset-4 sm:rounded-[1.35rem]"
              />
            </figure>
          </div>

          {/* Highlights */}
          <div className="mt-14 border-t border-white/15 pt-10 sm:mt-16 sm:pt-12">
            <ul className="grid gap-8 sm:grid-cols-2 sm:gap-10 lg:grid-cols-3 lg:gap-0">
              {HIGHLIGHTS.map((item, i) => (
                <li
                  key={item.number}
                  className={[
                    'border-t border-white/15 pt-6 first:border-t-0 first:pt-0 sm:border-t-0 sm:pt-0',
                    'lg:border-t-0 lg:border-l lg:border-white/15 lg:py-1',
                    i === 0 ? 'lg:border-l-0 lg:pl-0 lg:pr-8' : '',
                    i === 1 ? 'lg:px-8' : '',
                    i === 2 ? 'lg:border-l lg:pl-8 lg:pr-0' : '',
                  ].join(' ')}
                >
                  <p className="font-serif text-sm font-semibold tracking-[0.08em] text-honey">
                    {item.number}
                  </p>
                  <h3 className="mt-2 font-serif text-lg font-bold leading-snug text-white sm:text-xl">
                    {item.title}
                  </h3>
                  <p className="mt-2 max-w-[38ch] text-[14.5px] leading-relaxed text-white/75">
                    {item.body}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}