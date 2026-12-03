import { ApiError } from '../../services/apiClient';

const CONNECTION_ERROR = 'Connection error. Please check your internet connection.';

/**
 * Turn an ApiError into a short, non-technical message.
 * Never leaks stack traces, backend wording or status codes to the user.
 */
export function getAuthErrorMessage(error, fallback = 'Unable to sign in. Please try again.') {
    if (!(error instanceof ApiError)) return fallback;

    if (error.status === 0) return CONNECTION_ERROR;
    if (error.status === 401) return 'Invalid email or password.';
    if (error.status === 403) return 'Your admin account is inactive. Contact an administrator.';
    if (error.status === 429) return 'Too many attempts. Please wait a minute and try again.';
    if (error.status >= 500) return 'Something went wrong on our side. Please try again.';

    return fallback;
}

export { CONNECTION_ERROR };
