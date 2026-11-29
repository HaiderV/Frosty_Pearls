const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const VALID_SOURCES = Object.freeze(['manual', 'google']);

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

function parseRating(val) {
  if (val === undefined || val === null || val === '' || typeof val === 'boolean') {
    throw createHttpError('rating must be an integer between 1 and 5.', 400);
  }
  if (!/^-?\d+$/.test(String(val).trim())) {
    throw createHttpError('rating must be an integer between 1 and 5.', 400);
  }
  const n = Number.parseInt(val, 10);
  if (n < 1 || n > 5) {
    throw createHttpError('rating must be an integer between 1 and 5.', 400);
  }
  return n;
}

function parseSource(val) {
  if (typeof val !== 'string' || !VALID_SOURCES.includes(val.trim())) {
    throw createHttpError(`source must be one of: ${VALID_SOURCES.join(', ')}.`, 400);
  }
  return val.trim();
}

export function parsePublicListQuery(query) {
  const page = parsePaginationParam(query.page, 1, 1000);
  const limit = parsePaginationParam(query.limit, 20, 100);
  const offset = (page - 1) * limit;

  let featured = null;
  if (query.featured !== undefined && query.featured !== '') {
    featured = parseBoolean(query.featured, 'featured');
  }

  return { featured, page, limit, offset };
}

export function parseAdminListQuery(query) {
  const page = parsePaginationParam(query.page, 1, 1000);
  const limit = parsePaginationParam(query.limit, 20, 100);
  const offset = (page - 1) * limit;

  let published = null;
  if (query.published !== undefined && query.published !== '') {
    published = parseBoolean(query.published, 'published');
  }

  let featured = null;
  if (query.featured !== undefined && query.featured !== '') {
    featured = parseBoolean(query.featured, 'featured');
  }

  let rating = null;
  if (query.rating !== undefined && query.rating !== '') {
    rating = parseRating(query.rating);
  }

  let source = null;
  if (query.source !== undefined && query.source !== '') {
    source = parseSource(query.source);
  }

  return {
    search: typeof query.search === 'string' ? query.search.trim().slice(0, 200) : null,
    published,
    featured,
    rating,
    source,
    page,
    limit,
    offset,
  };
}

export function validateCreateReview(body) {
  const {
    customer_name,
    review_text,
    rating,
    source,
    external_review_id,
    is_published,
    is_featured,
    sort_order,
  } = body || {};

  if (typeof customer_name !== 'string' || customer_name.trim().length === 0) {
    throw createHttpError('customer_name is required.', 400);
  }
  if (customer_name.trim().length > 100) {
    throw createHttpError('customer_name must not exceed 100 characters.', 400);
  }

  if (typeof review_text !== 'string' || review_text.trim().length === 0) {
    throw createHttpError('review_text is required.', 400);
  }
  if (review_text.length > 5000) {
    throw createHttpError('review_text must not exceed 5000 characters.', 400);
  }

  const parsedRating = parseRating(rating);
  const parsedSource = source !== undefined && source !== null && source !== '' ? parseSource(source) : 'manual';

  let parsedExternalId = null;
  if (external_review_id !== undefined && external_review_id !== null && external_review_id !== '') {
    if (typeof external_review_id !== 'string' || external_review_id.trim().length > 255) {
      throw createHttpError('external_review_id must be a string with max 255 characters.', 400);
    }
    parsedExternalId = external_review_id.trim();
  }

  const parsedIsPublished =
    is_published !== undefined ? parseBoolean(is_published, 'is_published') : false;
  const parsedIsFeatured =
    is_featured !== undefined ? parseBoolean(is_featured, 'is_featured') : false;

  let parsedSortOrder = 0;
  if (sort_order !== undefined && sort_order !== null && sort_order !== '') {
    if (typeof sort_order === 'boolean' || !/^-?\d+$/.test(String(sort_order).trim())) {
      throw createHttpError('sort_order must be a valid integer.', 400);
    }
    parsedSortOrder = Number.parseInt(sort_order, 10);
  }

  return {
    customer_name: customer_name.trim(),
    review_text: review_text.trim(),
    rating: parsedRating,
    source: parsedSource,
    external_review_id: parsedExternalId,
    is_published: parsedIsPublished,
    is_featured: parsedIsFeatured,
    sort_order: parsedSortOrder,
  };
}

export function validateUpdateReview(body) {
  const allowed = [
    'customer_name',
    'review_text',
    'rating',
    'source',
    'external_review_id',
    'is_published',
    'is_featured',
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

  if (result.customer_name !== undefined) {
    if (typeof result.customer_name !== 'string' || result.customer_name.trim().length === 0) {
      throw createHttpError('customer_name must be a non-empty string.', 400);
    }
    if (result.customer_name.trim().length > 100) {
      throw createHttpError('customer_name must not exceed 100 characters.', 400);
    }
    result.customer_name = result.customer_name.trim();
  }

  if (result.review_text !== undefined) {
    if (typeof result.review_text !== 'string' || result.review_text.trim().length === 0) {
      throw createHttpError('review_text must be a non-empty string.', 400);
    }
    if (result.review_text.length > 5000) {
      throw createHttpError('review_text must not exceed 5000 characters.', 400);
    }
    result.review_text = result.review_text.trim();
  }

  if (result.rating !== undefined) {
    result.rating = parseRating(result.rating);
  }

  if (result.source !== undefined) {
    result.source = parseSource(result.source);
  }

  if (result.external_review_id !== undefined) {
    if (result.external_review_id === null || result.external_review_id === '') {
      result.external_review_id = null;
    } else if (
      typeof result.external_review_id !== 'string' ||
      result.external_review_id.trim().length > 255
    ) {
      throw createHttpError('external_review_id must be a string with max 255 characters.', 400);
    } else {
      result.external_review_id = result.external_review_id.trim();
    }
  }

  if (result.is_published !== undefined) {
    result.is_published = parseBoolean(result.is_published, 'is_published');
  }

  if (result.is_featured !== undefined) {
    result.is_featured = parseBoolean(result.is_featured, 'is_featured');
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

