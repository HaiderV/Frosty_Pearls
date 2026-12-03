import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useState,
} from 'react';

import { adminApi, authApi } from '../../services/api';
import { ApiError } from '../../services/apiClient';

const AuthContext = createContext(null);

/**
 * The backend wraps payloads differently per endpoint
 * (`{ data: ... }`, `{ user: ... }`, `{ admin: ... }` or a bare object).
 * This normalises all of them to the admin profile object.
 */
function normalizeProfile(payload) {
    if (!payload) return null;

    const body = payload.data !== undefined ? payload.data : payload;
    if (!body) return null;

    if (body.user) return body.user;
    if (body.admin) return body.admin;
    if (typeof body === 'object') return body;

    return null;
}

export function AuthProvider({ children }) {
    const [admin, setAdmin] = useState(null);
    const [isLoading, setIsLoading] = useState(true);

    /**
     * Ask the backend who we are. This is the only source of truth —
     * `isAuthenticated` is always derived from it, never from storage.
     */
    const refreshSession = useCallback(async () => {
        try {
            const sessionUser = normalizeProfile(await authApi.getSession());

            if (!sessionUser) {
                setAdmin(null);
                return null;
            }

            let profile = sessionUser;

            try {
                const me = normalizeProfile(await adminApi.getMe());
                if (me) profile = { ...sessionUser, ...me };
            } catch (error) {
                // A 401/403 from /api/admin/me means the cookie is not a valid admin.
                if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
                    setAdmin(null);
                    return null;
                }
                // Anything else (e.g. a network blip) — keep the verified session user.
            }

            setAdmin(profile);
            return profile;
        } catch (error) {
            if (error instanceof ApiError && error.status !== 0) {
                setAdmin(null);
            }
            return null;
        }
    }, []);

    // Verify the session once on boot (page load, refresh, direct URL).
    useEffect(() => {
        let cancelled = false;

        (async () => {
            try {
                await refreshSession();
            } finally {
                if (!cancelled) setIsLoading(false);
            }
        })();

        return () => {
            cancelled = true;
        };
    }, [refreshSession]);

    const login = useCallback(
        async ({ email, password }) => {
            await authApi.signIn({ email, password });

            const profile = await refreshSession();

            if (!profile) {
                throw new ApiError(
                    'We signed you in but could not confirm your admin session. Please try again.',
                    401,
                );
            }

            return profile;
        },
        [refreshSession],
    );

    const logout = useCallback(async () => {
        try {
            await authApi.signOut();
        } catch (error) {
            // The local session is cleared either way — a failed sign-out
            // must never trap the user inside the admin panel.
            console.warn('[auth] sign-out request failed', error);
        } finally {
            setAdmin(null);
        }
    }, []);

    const value = useMemo(
        () => ({
            admin,
            user: admin,
            isAuthenticated: Boolean(admin),
            isLoading,
            login,
            logout,
            refreshSession,
        }),
        [admin, isLoading, login, logout, refreshSession],
    );

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
    const context = useContext(AuthContext);

    if (!context) {
        throw new Error('useAuth must be used inside an <AuthProvider>.');
    }

    return context;
}

export default AuthContext;
