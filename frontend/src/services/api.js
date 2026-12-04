import { apiClient, getPublicApiCache, toFormData } from './apiClient';

/**
 * Health check endpoints
 */
export const healthApi = {
  check: (options) => apiClient.get('/api/health', options),
  checkDb: (options) => apiClient.get('/api/health/db', options),
  checkCloudinary: (options) => apiClient.get('/api/health/cloudinary', options),
};

/**
 * Better Auth authentication endpoints
 */
export const authApi = {
  signIn: ({ email, password }, options) =>
    apiClient.post('/api/auth/sign-in/email', { email, password }, options),

  signOut: (options) =>
    apiClient.post('/api/auth/sign-out', {}, options),

  getSession: (options) =>
    apiClient.get('/api/auth/get-session', options),

  /**
   * Custom wrapper endpoint that pre-checks the email exists as an active admin
   * before forwarding to Better Auth's password-reset flow.
   * Returns 400 { message: "The entered email is invalid." } for unknown emails.
   */
  forgotPassword: ({ email, redirectTo }, options) =>
    apiClient.post('/api/auth-ext/forgot-password', { email, redirectTo }, options),

  resetPassword: ({ newPassword, token }, options) =>
    apiClient.post('/api/auth/reset-password', { newPassword, token }, options),
};

/**
 * Admin profile & account management endpoints
 */
export const adminApi = {
  getMe: (options) => apiClient.get('/api/admin/me', options),
  listAccounts: (options) => apiClient.get('/api/admin/accounts', options),
  createAccount: (data, options) => apiClient.post('/api/admin/accounts', data, options),
  setAccountStatus: (id, is_active, options) =>
    apiClient.patch(`/api/admin/accounts/${id}/status`, { is_active }, options),
};

/**
 * Admin dashboard statistics
 */
export const dashboardApi = {
  getStats: (options) => apiClient.get('/api/admin/dashboard/stats', options),
};

/**
 * Products API (public + admin)
 */
export const productsApi = {
  // Public
  list: (params, options) =>
    apiClient.get('/api/products', { ...options, params }),

  getCachedList: (params) => getPublicApiCache('/api/products', params),

  getByIdentifier: (identifier, options) =>
    apiClient.get(`/api/products/${encodeURIComponent(identifier)}`, options),

  // Admin
  adminList: (params, options) =>
    apiClient.get('/api/products/admin', { ...options, params }),

  adminGet: (id, options) =>
    apiClient.get(`/api/products/admin/${id}`, options),

  create: (data, options) =>
    apiClient.post('/api/products', toFormData(data), options),

  update: (id, data, options) =>
    apiClient.patch(`/api/products/${id}`, toFormData(data), options),

  remove: (id, options) =>
    apiClient.delete(`/api/products/${id}`, options),

  setAvailability: (id, isAvailable, options) =>
    apiClient.patch(`/api/products/${id}/availability`, { isAvailable }, options),

  setFeatured: (id, isFeatured, options) =>
    apiClient.patch(`/api/products/${id}/featured`, { isFeatured }, options),
};

/**
 * Categories API (public + admin)
 */
export const categoriesApi = {
  // Public
  list: (params, options) =>
    apiClient.get('/api/categories', { ...options, params }),

  getByIdentifier: (identifier, options) =>
    apiClient.get(`/api/categories/${encodeURIComponent(identifier)}`, options),

  // Admin
  adminList: (params, options) =>
    apiClient.get('/api/categories/admin', { ...options, params }),

  adminGet: (id, options) =>
    apiClient.get(`/api/categories/admin/${id}`, options),

  create: (data, options) =>
    apiClient.post('/api/categories', toFormData(data), options),

  update: (id, data, options) =>
    apiClient.patch(`/api/categories/${id}`, toFormData(data), options),

  remove: (id, options) =>
    apiClient.delete(`/api/categories/${id}`, options),
};

/**
 * Announcements API (public + admin)
 */
export const announcementsApi = {
  // Public
  list: (params, options) =>
    apiClient.get('/api/announcements', { ...options, params }),

  getById: (id, options) =>
    apiClient.get(`/api/announcements/${id}`, options),

  // Admin
  adminList: (params, options) =>
    apiClient.get('/api/announcements/admin', { ...options, params }),

  adminGet: (id, options) =>
    apiClient.get(`/api/announcements/admin/${id}`, options),

  create: (data, options) =>
    apiClient.post('/api/announcements', toFormData(data), options),

  update: (id, data, options) =>
    apiClient.patch(`/api/announcements/${id}`, toFormData(data), options),

  remove: (id, options) =>
    apiClient.delete(`/api/announcements/${id}`, options),
};

/**
 * Gallery API (public + admin)
 */
export const galleryApi = {
  // Public
  list: (params, options) =>
    apiClient.get('/api/gallery', { ...options, params }),

  // Admin
  adminList: (params, options) =>
    apiClient.get('/api/gallery/admin', { ...options, params }),

  adminGet: (id, options) =>
    apiClient.get(`/api/gallery/admin/${id}`, options),

  create: (data, options) =>
    apiClient.post('/api/gallery', toFormData(data), options),

  update: (id, data, options) =>
    apiClient.patch(`/api/gallery/${id}`, toFormData(data), options),

  remove: (id, options) =>
    apiClient.delete(`/api/gallery/${id}`, options),
};

/**
 * Reviews API (public + admin)
 */
export const reviewsApi = {
  // Public
  list: (params, options) =>
    apiClient.get('/api/reviews', { ...options, params }),

  // Admin
  adminList: (params, options) =>
    apiClient.get('/api/reviews/admin', { ...options, params }),

  adminGet: (id, options) =>
    apiClient.get(`/api/reviews/admin/${id}`, options),

  submit: (data, options) =>
    apiClient.post('/api/reviews', data, options),

  create: (data, options) =>
    apiClient.post('/api/reviews/admin', data, options),

  update: (id, data, options) =>
    apiClient.patch(`/api/reviews/${id}`, data, options),

  remove: (id, options) =>
    apiClient.delete(`/api/reviews/${id}`, options),
};

/**
 * Site Settings API (public + admin)
 */
export const settingsApi = {
  getPublic: (options) => apiClient.get('/api/settings', options),
  getAdmin: (options) => apiClient.get('/api/settings/admin', options),
  update: (data, options) => apiClient.patch('/api/settings/admin', data, options),
};

export const api = {
  health: healthApi,
  auth: authApi,
  admin: adminApi,
  dashboard: dashboardApi,
  products: productsApi,
  categories: categoriesApi,
  announcements: announcementsApi,
  gallery: galleryApi,
  reviews: reviewsApi,
  settings: settingsApi,
};

export default api;

