const rawBaseUrl =
  import.meta.env.VITE_BACKEND_URL ||
  import.meta.env.VITE_API_URL ||
  'http://localhost:5000';

export const API_BASE_URL = rawBaseUrl.replace(/\/+$/, '');

const PUBLIC_CACHE_PREFIX = 'fp:public-api-cache:v1:';
const PUBLIC_CACHE_STALE_MAX_AGE_MS = 24 * 60 * 60_000;
const PUBLIC_CACHE_TTL_MS = {
  products: 5 * 60_000,
  categories: 5 * 60_000,
  announcements: 30_000,
  gallery: 5 * 60_000,
  reviews: 60_000,
  settings: 5 * 60_000,
};

let cacheStorageWarningShown = false;

let backendConnectionStatus = 'unknown';
const connectionStatusListeners = new Set();

function getPublicResource(path) {
  const match = path.match(/^\/api\/([^/]+)(?:\/|$)/);
  if (!match || !Object.prototype.hasOwnProperty.call(PUBLIC_CACHE_TTL_MS, match[1])) {
    return null;
  }
  if (/(?:^|\/)admin(?:\/|$)/.test(path)) return null;
  return match[1];
}

function warnCacheStorageUnavailable(error) {
  if (cacheStorageWarningShown) return;
  cacheStorageWarningShown = true;
  console.warn('Public API cache is unavailable; continuing without cached responses.', error);
}

function readStoredPublicCache(key) {
  if (typeof window === 'undefined') return null;

  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;

    let cached;
    try {
      cached = JSON.parse(raw);
    } catch {
      window.localStorage.removeItem(key);
      return null;
    }

    const age = Date.now() - cached?.cachedAt;
    if (!cached || typeof cached.cachedAt !== 'number' ||
      !Object.prototype.hasOwnProperty.call(cached, 'data') ||
      age < 0 || age >= PUBLIC_CACHE_STALE_MAX_AGE_MS) {
      window.localStorage.removeItem(key);
      return null;
    }

    return cached;
  } catch (error) {
    warnCacheStorageUnavailable(error);
    return null;
  }
}

function readPublicCache(key, resource) {
  const cached = readStoredPublicCache(key);
  if (!cached) return null;

  if (Date.now() - cached.cachedAt >= PUBLIC_CACHE_TTL_MS[resource]) {
    try {
      window.localStorage.removeItem(key);
    } catch (error) {
      warnCacheStorageUnavailable(error);
    }
    return null;
  }

  return cached.data;
}

export function getPublicApiCache(endpoint, params = {}) {
  const normalizedPath = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  if (getPublicResource(normalizedPath) === null) return null;

  const key = `${PUBLIC_CACHE_PREFIX}${API_BASE_URL}${normalizedPath}${buildQueryString(params)}`;
  return readStoredPublicCache(key)?.data ?? null;
}

function writePublicCache(key, data) {
  if (typeof window === 'undefined') return;

  try {
    window.localStorage.setItem(key, JSON.stringify({ cachedAt: Date.now(), data }));
  } catch (error) {
    warnCacheStorageUnavailable(error);
  }
}

function invalidatePublicCache(resource) {
  if (typeof window === 'undefined') return;

  const keyPrefix = `${PUBLIC_CACHE_PREFIX}${API_BASE_URL}/api/${resource}`;
  try {
    for (let index = window.localStorage.length - 1; index >= 0; index -= 1) {
      const key = window.localStorage.key(index);
      if (key?.startsWith(keyPrefix)) window.localStorage.removeItem(key);
    }
  } catch (error) {
    warnCacheStorageUnavailable(error);
  }
}

function updateBackendConnectionStatus(status) {
  if (backendConnectionStatus === status) return;
  backendConnectionStatus = status;
  connectionStatusListeners.forEach((listener) => listener());
}

export function getBackendConnectionStatus() {
  return backendConnectionStatus;
}

export function subscribeToBackendConnectionStatus(listener) {
  connectionStatusListeners.add(listener);
  return () => connectionStatusListeners.delete(listener);
}

/**
 * Structured error thrown for failed API requests.
 */
export class ApiError extends Error {
  constructor(message, status = 500, data = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

/**
 * Serialize a plain object into a URL query string, omitting null/undefined/empty values.
 */
export function buildQueryString(params = {}) {
  const searchParams = new URLSearchParams();

  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue;
    searchParams.append(key, String(value));
  }

  const query = searchParams.toString();
  return query ? `?${query}` : '';
}

/**
 * Convert a plain object (possibly containing a File/Blob or arrays) into FormData
 * for multipart/form-data endpoints (e.g. products, categories, gallery).
 */
export function toFormData(payload) {
  if (payload instanceof FormData) return payload;

  const formData = new FormData();

  for (const [key, value] of Object.entries(payload || {})) {
    if (value === undefined) continue;

    if (value === null) {
      formData.append(key, '');
    } else if (value instanceof File || value instanceof Blob) {
      formData.append(key, value);
    } else if (Array.isArray(value)) {
      formData.append(key, JSON.stringify(value));
    } else if (typeof value === 'boolean' || typeof value === 'number') {
      formData.append(key, String(value));
    } else {
      formData.append(key, value);
    }
  }

  return formData;
}

/**
 * Core fetch wrapper configured for Frosty Pearls backend:
 * - Includes Better Auth session cookies (`credentials: 'include'`)
 * - Handles JSON and FormData payloads automatically
 * - Throws `ApiError` on HTTP or API-level failures
 */
export async function apiRequest(endpoint, options = {}) {
  const {
    method = 'GET',
    params,
    body,
    headers = {},
    signal,
    credentials = 'include',
    ...rest
  } = options;

  const normalizedPath = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  const url = `${API_BASE_URL}${normalizedPath}${buildQueryString(params)}`;
  const publicResource = getPublicResource(normalizedPath);
  const isPublicCacheableGet =
    String(method).toUpperCase() === 'GET' &&
    publicResource !== null &&
    credentials === 'include';
  const publicCacheKey = isPublicCacheableGet ? `${PUBLIC_CACHE_PREFIX}${url}` : null;

  if (publicCacheKey && !signal?.aborted) {
    const cachedData = readPublicCache(publicCacheKey, publicResource);
    if (cachedData !== null) return cachedData;
  }

  const requestHeaders = { ...headers };
  let requestBody = body;

  if (body instanceof FormData) {
    // Let the browser set Content-Type with the multipart boundary
    delete requestHeaders['Content-Type'];
  } else if (body !== undefined && body !== null && typeof body === 'object') {
    requestHeaders['Content-Type'] = requestHeaders['Content-Type'] || 'application/json';
    requestBody = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(url, {
      method,
      headers: requestHeaders,
      body: requestBody,
      credentials,
      signal,
      ...rest,
    });
  } catch (err) {
    if (err?.name === 'AbortError') throw err;
    updateBackendConnectionStatus('unavailable');
    throw new ApiError('Network error. Unable to reach the server.', 0, null);
  }

  let data = null;
  const contentType = response.headers.get('content-type') || '';
  const isGatewayFailure =
    [502, 504].includes(response.status) ||
    (response.status === 503 && !contentType.includes('application/json'));
  updateBackendConnectionStatus(isGatewayFailure ? 'unavailable' : 'available');

  if (response.status !== 204 && contentType.includes('application/json')) {
    data = await response.json().catch(() => null);
  }

  if (!response.ok || (data && data.success === false)) {
    const message =
      data?.message ||
      data?.error ||
      `Request failed with status ${response.status}`;
    throw new ApiError(message, response.status, data);
  }

  if (publicCacheKey) {
    writePublicCache(publicCacheKey, data);
  } else if (String(method).toUpperCase() !== 'GET' && publicResource !== null) {
    invalidatePublicCache(publicResource);
  }

  return data;
}

export const apiClient = {
  get: (endpoint, options = {}) =>
    apiRequest(endpoint, { ...options, method: 'GET' }),

  post: (endpoint, body, options = {}) =>
    apiRequest(endpoint, { ...options, method: 'POST', body }),

  patch: (endpoint, body, options = {}) =>
    apiRequest(endpoint, { ...options, method: 'PATCH', body }),

  put: (endpoint, body, options = {}) =>
    apiRequest(endpoint, { ...options, method: 'PUT', body }),

  delete: (endpoint, options = {}) =>
    apiRequest(endpoint, { ...options, method: 'DELETE' }),
};

