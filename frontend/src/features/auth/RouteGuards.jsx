import { Navigate, Outlet, useLocation } from 'react-router-dom';

import { useAuth } from './AuthContext';

export function AdminSessionLoader() {
    return (
        <div className="flex min-h-dvh items-center justify-center bg-cream px-6">
            <div className="flex flex-col items-center gap-3">
                <span
                    aria-hidden="true"
                    className="h-9 w-9 animate-spin rounded-full border-[3px] border-honey border-t-ink"
                />
                <p className="text-sm font-semibold text-ink-soft">Checking your session…</p>
            </div>
        </div>
    );
}

/** Blocks every /admin route until the backend confirms a session. */
export function ProtectedRoute() {
    const { isAuthenticated, isLoading } = useAuth();
    const location = useLocation();

    if (isLoading) return <AdminSessionLoader />;

    if (!isAuthenticated) {
        const from = `${location.pathname}${location.search}${location.hash}`;
        return <Navigate to="/admin/login" replace state={{ from }} />;
    }

    return <Outlet />;
}

/** Keeps a signed-in admin out of the login / forgot / reset screens. */
export function GuestOnlyRoute() {
    const { isAuthenticated, isLoading } = useAuth();

    if (isLoading) return <AdminSessionLoader />;
    if (isAuthenticated) return <Navigate to="/admin" replace />;

    return <Outlet />;
}
