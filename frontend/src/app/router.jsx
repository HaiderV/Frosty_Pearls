import { Suspense } from 'react';
import { createBrowserRouter } from 'react-router-dom';

import PublicLayout from '../layouts/PublicLayout';
import AdminLayout from '../layouts/AdminLayout';
import AdminAuthLayout from '../layouts/AdminAuthLayout';

import { GuestOnlyRoute, ProtectedRoute } from '../features/auth/RouteGuards';
import {
    AboutPage,
    AdminAccountsPage,
    AdminGalleryPage,
    AdminReviewsPage,
    AnnouncementsPage,
    CategoriesPage,
    ContactPage,
    DashboardPage,
    ForgotPasswordPage,
    GalleryPage,
    HomePage,
    LoginPage,
    MenuPage,
    NotFoundPage,
    ProductDetailsPage,
    ProductsPage,
    ProfilePage,
    ResetPasswordPage,
    ReviewsPage,
    SettingsPage,
} from './lazyPages';

function renderPage(Page) {
    return (
        <Suspense
            fallback={
                <div className="flex min-h-[40vh] items-center justify-center bg-white" role="status">
                    Loading page…
                </div>
            }
        >
            <Page />
        </Suspense>
    );
}

export const router = createBrowserRouter([
    {
        path: '/',
        element: <PublicLayout />,
        children: [
            { index: true, element: renderPage(HomePage) },
            { path: 'menu', element: renderPage(MenuPage) },
            { path: 'menu/:slug', element: renderPage(ProductDetailsPage) },
            { path: 'gallery', element: renderPage(GalleryPage) },
            { path: 'reviews', element: renderPage(ReviewsPage) },
            { path: 'about', element: renderPage(AboutPage) },
            { path: 'contact', element: renderPage(ContactPage) },
        ],
    },

    // ---- Auth screens: only reachable while signed OUT ----
    {
        element: <GuestOnlyRoute />,
        children: [
            {
                element: <AdminAuthLayout />,
                children: [
                    { path: '/admin/login', element: renderPage(LoginPage) },
                    { path: '/admin/forgot-password', element: renderPage(ForgotPasswordPage) },
                    { path: '/admin/reset-password', element: renderPage(ResetPasswordPage) },
                ],
            },
        ],
    },

    // ---- Admin panel: only reachable while signed IN ----
    {
        element: <ProtectedRoute />,
        children: [
            {
                path: '/admin',
                element: <AdminLayout />,
                children: [
                    { index: true, element: renderPage(DashboardPage) },
                    { path: 'products', element: renderPage(ProductsPage) },
                    { path: 'categories', element: renderPage(CategoriesPage) },
                    { path: 'announcements', element: renderPage(AnnouncementsPage) },
                    { path: 'gallery', element: renderPage(AdminGalleryPage) },
                    { path: 'reviews', element: renderPage(AdminReviewsPage) },
                    { path: 'settings', element: renderPage(SettingsPage) },
                    { path: 'accounts', element: renderPage(AdminAccountsPage) },
                    { path: 'profile', element: renderPage(ProfilePage) },
                ],
            },
        ],
    },
    {
        path: '*',
        element: renderPage(NotFoundPage),
    },
]);
