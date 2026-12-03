import { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import AnnouncementBar from '../components/public/AnnouncementBar';
import PublicHeader from '../components/public/PublicHeader';
import PublicFooter from '../components/public/PublicFooter';

export default function PublicLayout() {
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const location = useLocation();
    const { pathname } = location;
    const isHomePage = pathname === '/';

    useEffect(() => {
        if (location.state?.restoreMenu || location.hash) return;
        window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    }, [location.key, location.hash, location.state]);

    return (
        <div className="flex min-h-screen flex-col bg-white">
            <AnnouncementBar />
            <PublicHeader
                isMobileMenuOpen={isMobileMenuOpen}
                onToggleMobileMenu={() => setIsMobileMenuOpen((prev) => !prev)}
                onCloseMobileMenu={() => setIsMobileMenuOpen(false)}
            />

            <main
                className={
                    isHomePage
                        ? 'w-full flex-1 bg-white'
                        : 'mx-auto w-full max-w-6xl flex-1 bg-white px-4 py-6'
                }
            >
                <Outlet />
            </main>

            <PublicFooter />
        </div>
    );
}