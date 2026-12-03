import { Outlet } from 'react-router-dom';

import logoMark from '../assets/logo.png';
import image1 from '../assets/image1.avif';
import image2 from '../assets/image2.jpg';
import image3 from '../assets/image3.avif';

const SHOWCASE_IMAGES = [
    { src: image1, alt: 'Frosty Pearls dessert 1' },
    { src: image2, alt: 'Frosty Pearls dessert 2' },
    { src: image3, alt: 'Frosty Pearls dessert 3' },
];

export default function AdminAuthLayout() {
    return (
        <div className="min-h-dvh bg-cream lg:grid lg:grid-cols-[1.04fr_1fr]">
            {/* ---------- Desktop brand panel (Solid Yellow) ---------- */}
            <aside className="hidden flex-col justify-between bg-honey p-10 lg:flex xl:p-14">
                <div className="my-auto max-w-[460px]">
                    <img
                        src={logoMark}
                        alt="Frosty Pearls"
                        className="m-0 h-28 w-auto object-contain xl:h-32"
                    />

                    <p className="text-xs font-semibold uppercase tracking-[0.14em] text-berry">
                        Est. with a sweet tooth
                    </p>

                    <h2 className="mt-3 text-5xl font-extrabold leading-[1.06] tracking-tight text-ink xl:text-[56px]">
                        Scoop.
                        <br />
                        Smile.
                        <br />
                        Repeat.
                    </h2>

                    <p className="mt-5 max-w-[380px] text-base leading-relaxed text-ink/80">
                        Flavours, photos, and today&apos;s specials — all in one place, so the
                        counter stays the fun part.
                    </p>

                    <div className="mt-8 grid grid-cols-3 gap-4">
                        {SHOWCASE_IMAGES.map((item) => (
                            <div
                                key={item.alt}
                                className="aspect-square overflow-hidden rounded-2xl border border-black/10 bg-white shadow-sm"
                            >
                                <img
                                    src={item.src}
                                    alt={item.alt}
                                    className="h-full w-full object-cover"
                                />
                            </div>
                        ))}
                    </div>
                </div>
            </aside>

            {/* ---------- Form column (Mobile-first + Desktop right side) ---------- */}
            <div className="flex min-h-dvh flex-col bg-cream lg:min-h-0">
                {/* Mobile header: logo only + Admin badge */}
                <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-black/10 bg-honey px-4 py-1.5 lg:hidden">
                    <img
                        src={logoMark}
                        alt="Frosty Pearls"
                        className="h-[72px] w-auto max-w-[65%] object-contain object-left sm:h-20"
                    />

                    <span className="shrink-0 rounded-full bg-white/90 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.1em] text-ink shadow-xs">
                        Admin
                    </span>
                </header>

                {/* Mobile compact showcase strip */}
                <div className="mx-auto grid w-full max-w-[430px] grid-cols-3 gap-3 px-4 pt-5 lg:hidden">
                    {SHOWCASE_IMAGES.map((item) => (
                        <div
                            key={item.alt}
                            className="aspect-[4/3] overflow-hidden rounded-xl border border-black/10 bg-white shadow-xs"
                        >
                            <img
                                src={item.src}
                                alt={item.alt}
                                className="h-full w-full object-cover"
                            />
                        </div>
                    ))}
                </div>

                {/* Auth card */}
                <main className="flex flex-1 flex-col items-center px-4 pb-10 pt-5 lg:justify-center lg:px-12 lg:py-12">
                    <div className="w-full max-w-[420px] rounded-2xl border border-line bg-white px-5 py-6 shadow-[0_12px_32px_-20px_rgba(31,41,55,0.2)] sm:px-7 sm:py-8 lg:px-9 lg:py-9">
                        <Outlet />

                        <hr className="mt-7 border-t border-line" />
                        <p className="mt-4 text-center text-xs text-ink-faint">
                            © Frosty Pearls · Admin Console
                        </p>
                    </div>
                </main>
            </div>
        </div>
    );
}
