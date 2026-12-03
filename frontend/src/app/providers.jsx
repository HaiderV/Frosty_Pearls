import { AuthProvider } from '../features/auth/AuthContext';

/**
 * Single place where every app-wide provider is mounted, so `App.jsx`
 * never has to know about the provider tree.
 */
export function AppProviders({ children }) {
    return <AuthProvider>{children}</AuthProvider>;
}

export default AppProviders;
