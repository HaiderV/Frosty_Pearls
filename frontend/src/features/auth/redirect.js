const ADMIN_HOME = '/admin';

/**
 * Only ever redirect to an internal /admin path.
 * Blocks external URLs, protocol-relative URLs and the auth screens
 * themselves so a crafted `state.from` cannot become an open redirect.
 */
export function resolveAdminRedirect(from) {
    if (typeof from !== 'string') return ADMIN_HOME;

    const target = from.trim();

    if (!target.startsWith('/admin')) return ADMIN_HOME;
    if (target.startsWith('//')) return ADMIN_HOME;
    if (target.includes('\\')) return ADMIN_HOME;
    if (target.startsWith('/admin/login')) return ADMIN_HOME;
    if (target.startsWith('/admin/forgot-password')) return ADMIN_HOME;
    if (target.startsWith('/admin/reset-password')) return ADMIN_HOME;

    return target;
}

export { ADMIN_HOME };
