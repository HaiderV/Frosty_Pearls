import { lazy } from 'react';

export const HomePage = lazy(() => import('../pages/public/HomePage'));
export const MenuPage = lazy(() => import('../pages/public/MenuPage'));
export const ProductDetailsPage = lazy(() => import('../pages/public/ProductDetailsPage'));
export const GalleryPage = lazy(() => import('../pages/public/GalleryPage'));
export const ReviewsPage = lazy(() => import('../pages/public/ReviewsPage'));
export const AboutPage = lazy(() => import('../pages/public/AboutPage'));
export const ContactPage = lazy(() => import('../pages/public/ContactPage'));
export const NotFoundPage = lazy(() => import('../pages/public/NotFoundPage'));

export const LoginPage = lazy(() => import('../pages/admin/LoginPage'));
export const ForgotPasswordPage = lazy(() => import('../pages/admin/ForgotPasswordPage'));
export const ResetPasswordPage = lazy(() => import('../pages/admin/ResetPasswordPage'));
export const DashboardPage = lazy(() => import('../pages/admin/DashboardPage'));
export const ProductsPage = lazy(() => import('../pages/admin/ProductsPage'));
export const CategoriesPage = lazy(() => import('../pages/admin/CategoriesPage'));
export const AnnouncementsPage = lazy(() => import('../pages/admin/AnnouncementsPage'));
export const AdminGalleryPage = lazy(() => import('../pages/admin/GalleryPage'));
export const AdminReviewsPage = lazy(() => import('../pages/admin/ReviewsPage'));
export const SettingsPage = lazy(() => import('../pages/admin/SettingsPage'));
export const AdminAccountsPage = lazy(() => import('../pages/admin/AdminAccountsPage'));
export const ProfilePage = lazy(() => import('../pages/admin/ProfilePage'));
