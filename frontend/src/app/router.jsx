import { createBrowserRouter } from 'react-router-dom';

import PublicLayout from '../layouts/PublicLayout';
import AdminLayout from '../layouts/AdminLayout';
import AdminAuthLayout from '../layouts/AdminAuthLayout';

import { GuestOnlyRoute, ProtectedRoute } from '../features/auth/RouteGuards';

// Public pages
import HomePage from '../pages/public/HomePage';
import MenuPage from '../pages/public/MenuPage';
import ProductDetailsPage from '../pages/public/ProductDetailsPage';
import GalleryPage from '../pages/public/GalleryPage';
import ReviewsPage from '../pages/public/ReviewsPage';
import AboutPage from '../pages/public/AboutPage';
import ContactPage from '../pages/public/ContactPage';
import NotFoundPage from '../pages/public/NotFoundPage';

// Admin pages
import LoginPage from '../pages/admin/LoginPage';
import ForgotPasswordPage from '../pages/admin/ForgotPasswordPage';
import ResetPasswordPage from '../pages/admin/ResetPasswordPage';
import DashboardPage from '../pages/admin/DashboardPage';
import ProductsPage from '../pages/admin/ProductsPage';
import CategoriesPage from '../pages/admin/CategoriesPage';
import AnnouncementsPage from '../pages/admin/AnnouncementsPage';
import AdminGalleryPage from '../pages/admin/GalleryPage';
import AdminReviewsPage from '../pages/admin/ReviewsPage';
import SettingsPage from '../pages/admin/SettingsPage';
import AdminAccountsPage from '../pages/admin/AdminAccountsPage';
import ProfilePage from '../pages/admin/ProfilePage';

export const router = createBrowserRouter([
    {
        path: '/',
        element: <PublicLayout />,
        children: [
            { index: true, element: <HomePage /> },
            { path: 'menu', element: <MenuPage /> },
            { path: 'menu/:slug', element: <ProductDetailsPage /> },
            { path: 'gallery', element: <GalleryPage /> },
            { path: 'reviews', element: <ReviewsPage /> },
            { path: 'about', element: <AboutPage /> },
            { path: 'contact', element: <ContactPage /> },
            { path: '*', element: <NotFoundPage /> },
        ],
    },

    // ---- Auth screens: only reachable while signed OUT ----
    {
        element: <GuestOnlyRoute />,
        children: [
            {
                element: <AdminAuthLayout />,
                children: [
                    { path: '/admin/login', element: <LoginPage /> },
                    { path: '/admin/forgot-password', element: <ForgotPasswordPage /> },
                    { path: '/admin/reset-password', element: <ResetPasswordPage /> },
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
                    { index: true, element: <DashboardPage /> },
                    { path: 'products', element: <ProductsPage /> },
                    { path: 'categories', element: <CategoriesPage /> },
                    { path: 'announcements', element: <AnnouncementsPage /> },
                    { path: 'gallery', element: <AdminGalleryPage /> },
                    { path: 'reviews', element: <AdminReviewsPage /> },
                    { path: 'settings', element: <SettingsPage /> },
                    { path: 'accounts', element: <AdminAccountsPage /> },
                    { path: 'profile', element: <ProfilePage /> },
                ],
            },
        ],
    },
]);
