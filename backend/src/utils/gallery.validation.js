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

export function validateCreateGalleryImage(body) {
  const { title, description, is_active, sort_order } = body || {};

  let parsedTitle = null;
  if (title !== undefined && title !== null && title !== '') {
    if (typeof title !== 'string') {
      throw createHttpError('Title must be a string.', 400);
    }
    if (title.trim().length > 150) {
      throw createHttpError('Title must not exceed 150 characters.', 400);
    }
    parsedTitle = title.trim();
  }

  let parsedDescription = null;
  if (description !== undefined && description !== null && description !== '') {
    if (typeof description !== 'string') {
      throw createHttpError('Description must be a string.', 400);
    }
    if (description.length > 5000) {
      throw createHttpError('Description must not exceed 5000 characters.', 400);
    }
    parsedDescription = description.trim();
  }

  const parsedIsActive = is_active !== undefined ? parseBoolean(is_active, 'is_active') : true;

  let parsedSortOrder = 0;
  if (sort_order !== undefined && sort_order !== null && sort_order !== '') {
    if (typeof sort_order === 'boolean' || !/^-?\d+$/.test(String(sort_order).trim())) {
      throw createHttpError('sort_order must be a valid integer.', 400);
    }
    parsedSortOrder = Number.parseInt(sort_order, 10);
  }

  return {
    title: parsedTitle,
    description: parsedDescription,
    is_active: parsedIsActive,
    sort_order: parsedSortOrder,
  };
}

export function validateUpdateGalleryImage(body, { hasFile = false } = {}) {
  const allowed = ['title', 'description', 'is_active', 'sort_order'];
  const result = {};

  for (const key of Object.keys(body || {})) {
    if (!allowed.includes(key)) continue;
    result[key] = body[key];
  }

  if (Object.keys(result).length === 0) {
    if (hasFile) return result;
    throw createHttpError('No valid updatable fields provided.', 400);
  }

  if (result.title !== undefined) {
    if (result.title === null || result.title === '') {
      result.title = null;
    } else if (typeof result.title !== 'string') {
      throw createHttpError('Title must be a string.', 400);
    } else if (result.title.trim().length > 150) {
      throw createHttpError('Title must not exceed 150 characters.', 400);
    } else {
      result.title = result.title.trim();
    }
  }

  if (result.description !== undefined) {
    if (result.description === null || result.description === '') {
      result.description = null;
    } else if (typeof result.description !== 'string') {
      throw createHttpError('Description must be a string.', 400);
    } else if (result.description.length > 5000) {
      throw createHttpError('Description must not exceed 5000 characters.', 400);
    } else {
      result.description = result.description.trim();
    }
  }

  if (result.is_active !== undefined) {
    result.is_active = parseBoolean(result.is_active, 'is_active');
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

