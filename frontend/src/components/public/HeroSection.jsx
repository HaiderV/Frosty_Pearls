import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import falooda from '../../assets/Falooda.png';
import brownieReal from '../../assets/brownieReal.png';
import scoop from '../../assets/scoop.png';
import caramel from '../../assets/caramel.png';
import chocolate from '../../assets/Chocolate.png';
import strawberry from '../../assets/Strawberry.png';
import kulfi from '../../assets/Kulfi.png';
import brownieArt from '../../assets/Brownie.png';
import mintLeaf from '../../assets/pngtree-fresh-mint-leaf-png-image_4054162-removebg-preview.png';

const AUTOPLAY_MS = 10000;
const TRANSITION_MS = 1100;

/* Warm vanilla surface and chocolate shades, scoped to this hero only. */
const VANILLA = '#f9ecdc';
const COCOA = '#3f2419';
const COCOA_SOFT = '#5b3a2a';
const COCOA_MUTED = '#7a4a33';

/* Fresh mint surface for the scoop slide, plus a deeper berry that stays
   readable on it. Scoped to the hero; the global theme is untouched. */
const MINT = '#74d7c1';
const BERRY_DEEP = '#8f2543';
const HeroSlideContext = createContext(false);

/**
 * Hero-only styles. Kept inside the component so no other page inherits them,
 * and everything animates opacity/transform only so the layout never shifts.
 */
const HERO_STYLES = `
@keyframes fp-hero-float {
  0%, 100% { transform: translate3d(0, 0, 0); }
  50%      { transform: translate3d(0, -10px, 0); }
}

.fp-hero {
  background-color: #ffc94a;
  transition: background-color 0.9s ease;
}
.fp-hero[data-slide="1"] { background-color: ${VANILLA}; }
.fp-hero[data-slide="2"] { background-color: ${MINT}; }

/* Every slide shares one grid cell, so the hero is always as tall as the
   tallest slide and the page never jumps between them. */
.fp-hero-slide {
  grid-area: 1 / 1;
  transition: opacity 0.85s ease, transform 0.95s cubic-bezier(0.22, 0.61, 0.36, 1);
}
.fp-hero-slide[data-state="active"] {
  opacity: 1;
  transform: translate3d(0, 0, 0);
}
.fp-hero-slide[data-state="idle"] {
  opacity: 0;
  transform: translate3d(0, 72px, 0);
  pointer-events: none;
}
.fp-hero-slide[data-state="leaving"] {
  opacity: 0;
  transform: translate3d(0, -72px, 0);
  pointer-events: none;
}

/* Staggered children: out fast from the top, in slower from below. */
.fp-el { transition: opacity 0.7s ease, transform 0.8s cubic-bezier(0.22, 0.61, 0.36, 1); }
.fp-hero-slide[data-state="idle"] .fp-el {
  opacity: 0;
  transform: translate3d(0, 30px, 0);
  transition-delay: 0s;
}
.fp-hero-slide[data-state="leaving"] .fp-el {
  opacity: 0;
  transform: translate3d(0, -24px, 0);
  transition-delay: calc(var(--i, 0) * 45ms);
}
.fp-hero-slide[data-state="active"] .fp-el {
  opacity: 1;
  transform: translate3d(0, 0, 0);
  transition-delay: calc(var(--i, 0) * 80ms + 140ms);
}

@media (prefers-reduced-motion: no-preference) {
  .fp-float { animation: fp-hero-float 7s ease-in-out infinite; }
  .fp-float--slow { animation-duration: 9.5s; animation-delay: -2.5s; }
}

@media (prefers-reduced-motion: reduce) {
  .fp-hero, .fp-hero-slide, .fp-el { transition: none !important; }
  .fp-float { animation: none !important; }
}
`;

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (event) => setReduced(event.matches);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);

  return reduced;
}

/** Staggered wrapper: keeps the animation index off the markup. */
function El({ i, className = '', children }) {
  return (
    <div className={`fp-el ${className}`} style={{ '--i': i }}>
      {children}
    </div>
  );
}

/** Decorative cutout: static wrapper, optional rotation, optional float. */
function Deco({ i, className = '', rotate = '', float = 'fp-float', size, src, extraClass = '' }) {
  const shouldLoadImage = useContext(HeroSlideContext);

  return (
    <El i={i} className={`absolute ${className}`}>
      <div className={rotate}>
        <div className={float}>
          <img
            src={shouldLoadImage ? src : undefined}
            alt=""
            loading={shouldLoadImage ? 'eager' : 'lazy'}
            decoding="async"
            className={`${size} w-auto opacity-90 ${extraClass}`}
          />
        </div>
      </div>
    </El>
  );
}

/** Hand-drawn style outline sticker: a cone, drawn in cream with a soft ink line. */
function ConeSticker({ className = '' }) {
  return (
    <svg viewBox="0 0 48 64" aria-hidden="true" className={className} fill="none">
      <circle cx="17" cy="17" r="11" fill="#fffaf0" stroke="#1f2937" strokeOpacity="0.5" strokeWidth="1.6" />
      <circle cx="33" cy="19" r="9" fill="#fffaf0" stroke="#1f2937" strokeOpacity="0.5" strokeWidth="1.6" />
      <path
        d="M7 27 L24 61 L41 27 Z"
        fill="#fffaf0"
        stroke="#1f2937"
        strokeOpacity="0.5"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path d="M13 38 L33 34 M17 47 L30 44" stroke="#1f2937" strokeOpacity="0.22" strokeWidth="1.2" />
    </svg>
  );
}

/** Hand-drawn style outline sticker: a popsicle. */
function PopsicleSticker({ className = '' }) {
  return (
    <svg viewBox="0 0 40 64" aria-hidden="true" className={className} fill="none">
      <rect
        x="7"
        y="3"
        width="26"
        height="42"
        rx="13"
        fill="#fffaf0"
        stroke="#1f2937"
        strokeOpacity="0.5"
        strokeWidth="1.6"
      />
      <rect
        x="16"
        y="44"
        width="8"
        height="16"
        rx="4"
        fill="#fffaf0"
        stroke="#1f2937"
        strokeOpacity="0.5"
        strokeWidth="1.6"
      />
      <path d="M14 16c2-4 10-4 12 0" stroke="#1f2937" strokeOpacity="0.25" strokeWidth="1.2" />
    </svg>
  );
}

function FaloodaSlide() {
  const shouldLoadImage = useContext(HeroSlideContext);

  return (
    <div className="relative mx-auto flex h-full max-w-6xl flex-col px-4 pt-10 sm:px-6 sm:pt-14 lg:px-8 lg:pt-16">
      {/* Soft glow behind the product, so the cutout sits on light instead of flat yellow. */}
      <El i={0} className="pointer-events-none absolute left-[10%] right-[10%] top-[34%] h-[62%] rounded-[50%] bg-white/30 blur-3xl sm:left-[22%] sm:right-[22%]" />

      {/* Far-edge mint leaves, aligned to the hero itself rather than the product. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 hidden lg:block">
        <Deco i={8} className="left-[4%] top-[26%]" rotate="-rotate-12" size="h-14" src={mintLeaf} />
        <Deco
          i={9}
          className="right-[5%] top-[16%]"
          rotate="rotate-[18deg]"
          float="fp-float fp-float--slow"
          size="h-12"
          src={mintLeaf}
        />
      </div>

      <div className="relative z-20 text-center">
        <El i={1}>
          <p className="font-serif text-sm italic tracking-[0.08em] text-ink/70 sm:text-base">
            Cool, creamy, layered
          </p>
        </El>

        <El i={2}>
          <h1
            id="hero-heading"
            className="mx-auto mt-2 max-w-4xl font-serif text-[2.1rem] font-bold leading-[1.06] tracking-[-0.015em] text-ink sm:mt-3 sm:text-5xl lg:text-7xl"
          >
            Falooda,
            <span className="block text-berry">one layer at a time</span>
          </h1>
        </El>

        <El i={3}>
          <p className="mx-auto mt-4 max-w-xl text-[15px] leading-relaxed text-ink/80 sm:mt-5 sm:text-base">
            Rose, silky vermicelli, basil seeds and a scoop of ice cream — assembled tall in a
            glass.
          </p>
        </El>

        <El i={4} className="mt-6 flex justify-center sm:mt-7">
          <Link
            to="/menu"
            className="inline-flex min-h-[48px] items-center gap-2 rounded-full bg-berry px-6 text-[15px] font-semibold text-white shadow-sm transition-colors hover:bg-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 focus-visible:ring-offset-honey"
          >
            Explore the menu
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
        </El>
      </div>

      {/* Product + surrounding illustrations */}
      <div className="relative my-auto flex justify-center pt-8 sm:pt-4">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0">
          <Deco
            i={6}
            className="bottom-[16%] left-[2%] sm:left-[7%]"
            rotate="-rotate-[14deg]"
            float="fp-float fp-float--slow"
            size="h-12 sm:h-16 lg:h-24"
            src={strawberry}
          />
          <Deco
            i={7}
            className="right-[3%] top-[12%] sm:right-[9%]"
            rotate="rotate-[12deg]"
            size="h-10 sm:h-14 lg:h-16"
            src={strawberry}
          />
          <Deco
            i={8}
            className="left-[8%] top-[8%] sm:left-[16%]"
            rotate="-rotate-6"
            size="h-8 sm:h-10 lg:h-14"
            src={mintLeaf}
          />
          <Deco
            i={8}
            className="right-[10%] bottom-[22%] sm:right-[18%]"
            rotate="rotate-[10deg]"
            float="fp-float fp-float--slow"
            size="h-14"
            src={kulfi}
            extraClass="hidden sm:block"
          />
          <Deco
            i={9}
            className="left-[16%] bottom-[6%]"
            rotate="-rotate-[8deg]"
            size="h-12"
            src={brownieArt}
            extraClass="hidden lg:block"
          />
        </div>

        <El i={5} className="relative z-10 flex w-full justify-center">
          <img
            src={shouldLoadImage ? falooda : undefined}
            alt="Falooda served in a tall glass"
            width="393"
            height="635"
            loading={shouldLoadImage ? 'eager' : 'lazy'}
            fetchPriority={shouldLoadImage ? 'high' : 'low'}
            decoding="async"
            className="h-auto w-[68%] max-w-[300px] object-contain sm:h-[360px] sm:w-auto sm:max-w-full lg:h-[460px]"
          />
        </El>
      </div>
    </div>
  );
}

function BrownieSlide() {
  const shouldLoadImage = useContext(HeroSlideContext);

  return (
    <div className="relative mx-auto flex h-full max-w-6xl flex-col px-4 pt-10 sm:px-6 sm:pt-14 lg:px-8 lg:pt-16">
      <div className="relative z-20 text-center">
        <El i={1}>
          <p
            className="font-serif text-sm italic tracking-[0.08em] sm:text-base"
            style={{ color: COCOA_MUTED }}
          >
            Creamy perfection
          </p>
        </El>

        <El i={2}>
          <h2
            className="mx-auto mt-2 max-w-4xl font-serif text-[2.1rem] font-bold leading-[1.06] tracking-[-0.015em] sm:mt-3 sm:text-5xl lg:text-7xl"
            style={{ color: COCOA }}
          >
            Brownie
            <span className="block text-berry">bliss</span>
          </h2>
        </El>

        <El i={3}>
          <p
            className="mx-auto mt-4 max-w-xl text-[15px] leading-relaxed sm:mt-5 sm:text-base"
            style={{ color: COCOA_SOFT }}
          >
            Fudgy brownie, cold vanilla cream and a little chocolate — rich, simple, gone fast.
          </p>
        </El>

        <El i={4} className="mt-6 flex justify-center sm:mt-7">
          <Link
            to="/menu"
            className="inline-flex min-h-[48px] items-center gap-2 rounded-full bg-berry px-6 text-[15px] font-semibold text-white shadow-sm transition-colors hover:bg-[#3f2419] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3f2419] focus-visible:ring-offset-2 focus-visible:ring-offset-[#f9ecdc]"
          >
            Explore the menu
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
        </El>
      </div>

      <div className="relative my-auto flex justify-center pt-8 sm:pt-4">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0">
          {/* Original decorative chips, drawn in CSS. */}
          <El i={7} className="absolute left-[12%] top-[26%] sm:left-[20%]">
            <div className="h-6 w-6 rotate-12 rounded-md bg-[#5a3627] sm:h-8 sm:w-8" />
          </El>
          <El i={8} className="absolute left-[20%] bottom-[26%] sm:left-[28%]">
            <div className="h-4 w-4 -rotate-12 rounded-sm bg-[#7a4a33] sm:h-6 sm:w-6" />
          </El>
          <El i={9} className="absolute right-[14%] bottom-[18%] sm:right-[24%]">
            <div className="h-5 w-5 rotate-45 rounded-sm bg-[#8a5a3f] sm:h-7 sm:w-7" />
          </El>

          <Deco
            i={6}
            className="bottom-[14%] left-[3%] sm:left-[8%]"
            rotate="-rotate-[14deg]"
            float="fp-float fp-float--slow"
            size="h-11 sm:h-16 lg:h-20"
            src={strawberry}
          />
          <Deco
            i={7}
            className="right-[4%] top-[10%] sm:right-[10%]"
            rotate="rotate-[12deg]"
            size="h-10 sm:h-14"
            src={chocolate}
          />
          <Deco
            i={8}
            className="left-[6%] top-[4%] sm:left-[14%]"
            rotate="-rotate-6"
            size="h-8 sm:h-10 lg:h-12"
            src={mintLeaf}
          />
          <Deco
            i={9}
            className="right-[8%] bottom-[8%] sm:right-[16%]"
            rotate="rotate-[16deg]"
            float="fp-float fp-float--slow"
            size="h-12 sm:h-16"
            src={brownieArt}
            extraClass="hidden sm:block"
          />
        </div>

        <El i={5} className="relative z-10 inline-flex justify-center">
          <img
            src={shouldLoadImage ? brownieReal : undefined}
            alt="Brownie served with vanilla cream"
            width="1078"
            height="976"
            loading={shouldLoadImage ? 'eager' : 'lazy'}
            fetchPriority={shouldLoadImage ? 'high' : 'low'}
            decoding="async"
            className="relative h-auto w-[62vw] max-w-[290px] object-contain sm:h-[340px] sm:w-auto sm:max-w-full lg:h-[430px]"
          />
        </El>
      </div>
    </div>
  );
}

function ScoopSlide() {
  const shouldLoadImage = useContext(HeroSlideContext);

  return (
    <div className="relative mx-auto flex h-full max-w-6xl flex-col px-4 pt-10 sm:px-6 sm:pt-14 lg:px-8 lg:pt-16">
      {/* Soft light pools at the top edge, echoing the reference's blurred blobs. */}
      <El
        i={0}
        className="pointer-events-none absolute -top-12 left-[4%] h-32 w-32 rounded-full bg-white/25 blur-2xl sm:h-44 sm:w-44"
      />
      <El
        i={0}
        className="pointer-events-none absolute -top-16 right-[6%] h-36 w-36 rounded-full bg-white/20 blur-3xl sm:h-52 sm:w-52"
      />

      <div className="relative z-20 text-center">
        <El i={1}>
          <p className="font-serif text-sm italic tracking-[0.08em] text-ink/75 sm:text-base">
            Enjoy ice cream galore
          </p>
        </El>

        <El i={2}>
          <h2 className="mx-auto mt-2 max-w-4xl font-serif text-[2.1rem] font-bold leading-[1.06] tracking-[-0.015em] text-ink sm:mt-3 sm:text-5xl lg:text-7xl">
            Almond
            <span className="block" style={{ color: BERRY_DEEP }}>
              caramel bliss
            </span>
          </h2>
        </El>

        <El i={3}>
          <p className="mx-auto mt-4 max-w-xl text-[15px] leading-relaxed text-ink/80 sm:mt-5 sm:text-base">
            Three almond-studded scoops under a slow caramel drizzle — cold, nutty, unmistakably
            ours.
          </p>
        </El>

        <El i={4} className="mt-6 flex justify-center sm:mt-7">
          <Link
            to="/menu"
            className="inline-flex min-h-[48px] items-center gap-2 rounded-full bg-berry px-6 text-[15px] font-semibold text-white shadow-sm transition-colors hover:bg-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 focus-visible:ring-offset-[#74d7c1]"
          >
            Explore the menu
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
        </El>
      </div>

      <div className="relative my-auto flex justify-center pt-8 sm:pt-4">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0">
          {/* Thin outline ring behind the product. */}
          <El i={0} className="absolute inset-x-[16%] top-[4%] bottom-[10%] sm:inset-x-[28%]">
            <div className="h-full w-full rounded-full border-2 border-[#0a5f6e]/25" />
          </El>

          <Deco
            i={6}
            className="bottom-[18%] left-[2%] sm:left-[8%]"
            rotate="-rotate-[12deg]"
            float="fp-float fp-float--slow"
            size="h-10 sm:h-14 lg:h-16"
            src={caramel}
          />
          <Deco
            i={7}
            className="right-[3%] top-[16%] sm:right-[10%]"
            rotate="rotate-[14deg]"
            size="h-9 sm:h-12 lg:h-14"
            src={caramel}
          />
          <Deco
            i={8}
            className="left-[6%] top-[6%] sm:left-[15%]"
            rotate="-rotate-6"
            size="h-7 sm:h-10 lg:h-12"
            src={mintLeaf}
          />
          <Deco
            i={8}
            className="right-[6%] bottom-[14%] sm:right-[16%]"
            rotate="rotate-[16deg]"
            float="fp-float fp-float--slow"
            size="h-8 sm:h-10 lg:h-12"
            src={mintLeaf}
            extraClass="hidden sm:block"
          />

          {/* Outline stickers, drawn in the component — no extra assets. */}
          <El i={9} className="absolute bottom-[10%] left-[12%] hidden sm:block lg:left-[18%]">
            <div className="-rotate-[10deg]">
              <div className="fp-float">
                <ConeSticker className="h-14 w-auto opacity-95 lg:h-16" />
              </div>
            </div>
          </El>
          <El i={9} className="absolute right-[12%] top-[24%] hidden sm:block lg:right-[18%]">
            <div className="rotate-[12deg]">
              <div className="fp-float fp-float--slow">
                <PopsicleSticker className="h-14 w-auto opacity-95 lg:h-16" />
              </div>
            </div>
          </El>
        </div>

        <El i={5} className="relative z-10 flex w-full justify-center">
          <img
            src={shouldLoadImage ? scoop : undefined}
            alt="Three scoops of ice cream with almonds and caramel drizzle"
            width="942"
            height="1136"
            loading={shouldLoadImage ? 'eager' : 'lazy'}
            fetchPriority={shouldLoadImage ? 'high' : 'low'}
            decoding="async"
            className="h-auto w-[64vw] max-w-[300px] object-contain sm:h-[350px] sm:w-auto sm:max-w-full lg:h-[440px]"
          />
        </El>
      </div>
    </div>
  );
}

const SLIDES = [
  { id: 'falooda', label: 'Falooda', node: <FaloodaSlide /> },
  { id: 'brownie', label: 'Brownie bliss', node: <BrownieSlide /> },
  { id: 'scoop', label: 'Almond caramel scoops', node: <ScoopSlide /> },
];

export default function HeroSection() {
  const [index, setIndex] = useState(0);
  const [leaving, setLeaving] = useState(null);
  const [paused, setPaused] = useState(false);
  const [ready, setReady] = useState(false);
  const previousIndex = useRef(0);
  const reducedMotion = usePrefersReducedMotion();

  // Flip to "active" after the first paint so the entrance actually transitions.
  useEffect(() => {
    let second = 0;
    const first = window.requestAnimationFrame(() => {
      second = window.requestAnimationFrame(() => setReady(true));
    });
    return () => {
      window.cancelAnimationFrame(first);
      if (second) window.cancelAnimationFrame(second);
    };
  }, []);

  // Remember which slide is on its way out, and release it after the transition.
  useEffect(() => {
    if (previousIndex.current === index) return undefined;
    const from = previousIndex.current;
    previousIndex.current = index;
    setLeaving(from);
    const timer = window.setTimeout(() => setLeaving(null), TRANSITION_MS);
    return () => window.clearTimeout(timer);
  }, [index]);

  // Autoplay: restarts whenever the slide changes, pauses on hover/focus.
  useEffect(() => {
    if (reducedMotion || paused) return undefined;
    const timer = window.setTimeout(() => {
      setIndex((current) => (current + 1) % SLIDES.length);
    }, AUTOPLAY_MS);
    return () => window.clearTimeout(timer);
  }, [index, paused, reducedMotion]);

  const goTo = useCallback((next) => {
    setIndex(((next % SLIDES.length) + SLIDES.length) % SLIDES.length);
  }, []);

  const stateFor = (i) => {
    if (!ready) return 'idle';
    if (i === index) return 'active';
    if (i === leaving) return 'leaving';
    return 'idle';
  };

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Frosty Pearls highlights"
      data-slide={index}
      className="fp-hero relative isolate w-full overflow-hidden"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
    >
      <style>{HERO_STYLES}</style>

      <div className="grid pb-14 sm:pb-16">
        {SLIDES.map((slide, i) => {
          const state = stateFor(i);
          const isActive = state === 'active';
          return (
            <div
              key={slide.id}
              className="fp-hero-slide"
              data-state={state}
              aria-hidden={isActive ? undefined : 'true'}
              inert={isActive ? undefined : ''}
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} of ${SLIDES.length}: ${slide.label}`}
            >
              <HeroSlideContext.Provider value={i === index || i === leaving}>
                {slide.node}
              </HeroSlideContext.Provider>
            </div>
          );
        })}
      </div>

      {/* Previous / next */}
      <button
        type="button"
        onClick={() => goTo(index - 1)}
        aria-label="Previous slide"
        className="absolute left-2 top-1/2 z-30 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-line bg-white/85 text-ink shadow-sm backdrop-blur transition-colors hover:bg-white hover:text-berry focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink sm:flex lg:left-6"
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
        onClick={() => goTo(index + 1)}
        aria-label="Next slide"
        className="absolute right-2 top-1/2 z-30 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-line bg-white/85 text-ink shadow-sm backdrop-blur transition-colors hover:bg-white hover:text-berry focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink sm:flex lg:right-6"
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

      {/* Slide indicators */}
      <div className="absolute bottom-1.5 left-1/2 z-30 flex -translate-x-1/2 items-center">
        {SLIDES.map((slide, i) => (
          <button
            key={slide.id}
            type="button"
            onClick={() => goTo(i)}
            aria-label={`Show slide ${i + 1}: ${slide.label}`}
            aria-current={i === index ? 'true' : undefined}
            className="flex h-11 w-11 items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/50"
          >
            <span
              className={`block rounded-full transition-all duration-300 ${
                i === index ? 'h-2.5 w-7 bg-berry' : 'h-2.5 w-2.5 bg-ink/30 hover:bg-ink/50'
              }`}
            />
          </button>
        ))}
      </div>
    </section>
  );
}