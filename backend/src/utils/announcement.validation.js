const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function createHttpError(message, statusCode) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

export function isValidUUID(val) {
  return typeof val === 'string' && UUID_REGEX.test(val.trim());
}

function parseBoolean(val, fieldName) {
  if (typeof val === 'boolean') return val;
  if (val === 'true') return true;
  if (val === 'false') return false;
  throw createHttpError(`${fieldName} must be a boolean value.`, 400);
}

function parsePaginationParam(val, defaultVal, max) {
  if (val === undefined || val === null || val === '') return defaultVal;
  const n = Number.parseInt(val, 10);
  if (!Number.isFinite(n) || n < 1) return defaultVal;
  return Math.min(n, max);
}

function parseNullableDate(val, fieldName) {
  if (val === null || val === '') return null;
  if (typeof val !== 'string' && !(val instanceof Date)) {
    throw createHttpError(`${fieldName} must be a valid ISO date string or null.`, 400);
  }
  const date = val instanceof Date ? val : new Date(val.trim());
  if (Number.isNaN(date.getTime())) {
    throw createHttpError(`${fieldName} must be a valid date.`, 400);
  }
  return date.toISOString();
}

function parseNullableCtaUrl(val) {
  if (val === null || val === '') return null;
  if (typeof val !== 'string') {
    throw createHttpError('cta_url must be a string or null.', 400);
  }
  const trimmed = val.trim();
  if (trimmed.length > 2000) {
    throw createHttpError('cta_url must not exceed 2000 characters.', 400);
  }
  if (trimmed.startsWith('/')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      throw new Error('Invalid protocol');
    }
    return trimmed;
  } catch {
    throw createHttpError('cta_url must be a valid http(s) URL or relative path starting with "/".', 400);
  }
}

export function assertValidDateRange(startAt, expiresAt) {
  if (startAt !== null && startAt !== undefined && expiresAt !== null && expiresAt !== undefined) {
    const startMs = new Date(startAt).getTime();
    const endMs = new Date(expiresAt).getTime();
    if (endMs <= startMs) {
      throw createHttpError('expires_at must be later than start_at.', 400);
    }
  }
}

export function parsePublicListQuery(query) {
  const page = parsePaginationParam(query.page, 1, 1000);
  const limit = parsePaginationParam(query.limit, 20, 100);
  const offset = (page - 1) * limit;

  return { page, limit, offset };
}

export function parseAdminListQuery(query) {
  const page = parsePaginationParam(query.page, 1, 1000);
  const limit = parsePaginationParam(query.limit, 20, 100);
  const offset = (page - 1) * limit;

  let active = null;
  if (query.active !== undefined && query.active !== '') {
    active = parseBoolean(query.active, 'active');
  }

  return {
    search: typeof query.search === 'string' ? query.search.trim().slice(0, 200) : null,
    active,
    page,
    limit,
    offset,
  };
}

export function validateCreateAnnouncement(body) {
  const { title, message, cta_label, cta_url, is_active, start_at, expires_at, sort_order } = body || {};

  if (typeof title !== 'string' || title.trim().length === 0) {
    throw createHttpError('Announcement title is required.', 400);
  }
  if (title.trim().length > 150) {
    throw createHttpError('Announcement title must not exceed 150 characters.', 400);
  }

  if (typeof message !== 'string' || message.trim().length === 0) {
    throw createHttpError('Announcement message is required.', 400);
  }
  if (message.length > 5000) {
    throw createHttpError('Announcement message must not exceed 5000 characters.', 400);
  }

  let parsedCtaLabel = null;
  if (cta_label !== undefined && cta_label !== null && cta_label !== '') {
    if (typeof cta_label !== 'string' || cta_label.trim().length > 100) {
      throw createHttpError('cta_label must be a string with max 100 characters.', 400);
    }
    parsedCtaLabel = cta_label.trim();
  }

  const parsedCtaUrl = cta_url !== undefined ? parseNullableCtaUrl(cta_url) : null;
  const parsedIsActive = is_active !== undefined ? parseBoolean(is_active, 'is_active') : false;
  const parsedStartAt = start_at !== undefined ? parseNullableDate(start_at, 'start_at') : null;
  const parsedExpiresAt = expires_at !== undefined ? parseNullableDate(expires_at, 'expires_at') : null;

  assertValidDateRange(parsedStartAt, parsedExpiresAt);

  let parsedSortOrder = 0;
  if (sort_order !== undefined && sort_order !== null && sort_order !== '') {
    if (typeof sort_order === 'boolean' || !/^-?\d+$/.test(String(sort_order).trim())) {
      throw createHttpError('sort_order must be a valid integer.', 400);
    }
    parsedSortOrder = Number.parseInt(sort_order, 10);
  }

  return {
    title: title.trim(),
    message: message.trim(),
    cta_label: parsedCtaLabel,
    cta_url: parsedCtaUrl,
    is_active: parsedIsActive,
    start_at: parsedStartAt,
    expires_at: parsedExpiresAt,
    sort_order: parsedSortOrder,
  };
}

export function validateUpdateAnnouncement(body) {
  const allowed = [
    'title',
    'message',
    'cta_label',
    'cta_url',
    'is_active',
    'start_at',
    'expires_at',
    'sort_order',
  ];
  const result = {};

  for (const key of Object.keys(body || {})) {
    if (!allowed.includes(key)) continue;
    result[key] = body[key];
  }

  if (Object.keys(result).length === 0) {
    throw createHttpError('No valid updatable fields provided.', 400);
  }

  if (result.title !== undefined) {
    if (typeof result.title !== 'string' || result.title.trim().length === 0) {
      throw createHttpError('Announcement title must be a non-empty string.', 400);
    }
    if (result.title.trim().length > 150) {
      throw createHttpError('Announcement title must not exceed 150 characters.', 400);
    }
    result.title = result.title.trim();
  }

  if (result.message !== undefined) {
    if (typeof result.message !== 'string' || result.message.trim().length === 0) {
      throw createHttpError('Announcement message must be a non-empty string.', 400);
    }
    if (result.message.length > 5000) {
      throw createHttpError('Announcement message must not exceed 5000 characters.', 400);
    }
    result.message = result.message.trim();
  }

  if (result.cta_label !== undefined) {
    if (result.cta_label === null || result.cta_label === '') {
      result.cta_label = null;
    } else if (typeof result.cta_label !== 'string' || result.cta_label.trim().length > 100) {
      throw createHttpError('cta_label must be a string with max 100 characters.', 400);
    } else {
      result.cta_label = result.cta_label.trim();
    }
  }

  if (result.cta_url !== undefined) {
    result.cta_url = parseNullableCtaUrl(result.cta_url);
  }

  if (result.is_active !== undefined) {
    result.is_active = parseBoolean(result.is_active, 'is_active');
  }

  if (result.start_at !== undefined) {
    result.start_at = parseNullableDate(result.start_at, 'start_at');
  }

  if (result.expires_at !== undefined) {
    result.expires_at = parseNullableDate(result.expires_at, 'expires_at');
  }

  if (result.sort_order !== undefined) {
    if (
      result.sort_order === null ||
      result.sort_order === '' ||
      typeof result.sort_order === 'boolean' ||
      !/^-?\d+$/.test(String(result.sort_order).trim())
    ) {
      throw createHttpError('sort_order must be a valid integer.', 400);
    }
    result.sort_order = Number.parseInt(result.sort_order, 10);
  }

  return result;
}

