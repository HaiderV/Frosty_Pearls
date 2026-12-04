const rawBaseUrl =
  import.meta.env.VITE_BACKEND_URL ||
  import.meta.env.VITE_API_URL ||
  'http://localhost:5000';

export const API_BASE_URL = rawBaseUrl.replace(/\/+$/, '');

let backendConnectionStatus = 'unknown';
const connectionStatusListeners = new Set();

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

