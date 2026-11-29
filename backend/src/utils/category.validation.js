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

export function generateSlug(name) {
  const slug = name
    .toString()
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120);

  if (!slug) {
    throw createHttpError('Category name must contain at least one alphanumeric character.', 400);
  }
  return slug;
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

export function parseAdminListQuery(query) {
  const page = parsePaginationParam(query.page, 1, 1000);
  const limit = parsePaginationParam(query.limit, 20, 100);
  const offset = (page - 1) * limit;

  let active = null;
  if (query.active !== undefined && query.active !== '') {
    active = parseBoolean(query.active, 'active');
  }

  let parent = null;
  if (query.parent !== undefined && query.parent !== '') {
    const rawParent = typeof query.parent === 'string' ? query.parent.trim() : '';
    if (rawParent.toLowerCase() === 'null' || rawParent.toLowerCase() === 'none') {
      parent = 'NULL';
    } else if (isValidUUID(rawParent)) {
      parent = rawParent;
    } else {
      throw createHttpError('parent filter must be a valid UUID or "null".', 400);
    }
  }

  return {
    search: typeof query.search === 'string' ? query.search.trim().slice(0, 200) : null,
    active,
    parent,
    page,
    limit,
    offset,
  };
}

export function validateCreateCategory(body) {
  const { name, description, parent_category_id } = body;

  if (typeof name !== 'string' || name.trim().length === 0) {
    throw createHttpError('Category name is required.', 400);
  }
  if (name.trim().length > 100) {
    throw createHttpError('Category name must not exceed 100 characters.', 400);
  }

  if (description !== undefined && description !== null) {
    if (typeof description !== 'string') {
      throw createHttpError('Description must be a string.', 400);
    }
    if (description.length > 5000) {
      throw createHttpError('Description must not exceed 5000 characters.', 400);
    }
  }

  let parsedParentId = null;
  if (parent_category_id !== undefined && parent_category_id !== null && parent_category_id !== '') {
    if (!isValidUUID(parent_category_id)) {
      throw createHttpError('parent_category_id must be a valid UUID.', 400);
    }
    parsedParentId = parent_category_id.trim();
  }

  let is_active = true;
  let sort_order = 0;

  if (body.is_active !== undefined) {
    is_active = parseBoolean(body.is_active, 'is_active');
  }

  if (body.sort_order !== undefined && body.sort_order !== null && body.sort_order !== '') {
    if (typeof body.sort_order === 'boolean' || !/^-?\d+$/.test(String(body.sort_order).trim())) {
      throw createHttpError('sort_order must be a valid integer.', 400);
    }
    sort_order = Number.parseInt(body.sort_order, 10);
  }

  return {
    name: name.trim(),
    description: description !== undefined && description !== null ? description.trim() : null,
    parent_category_id: parsedParentId,
    is_active,
    sort_order,
  };
}

export function validateUpdateCategory(body, { hasFile = false } = {}) {
  const allowed = ['name', 'description', 'parent_category_id', 'is_active', 'sort_order'];
  const result = {};

  for (const key of Object.keys(body || {})) {
    if (!allowed.includes(key)) continue;
    result[key] = body[key];
  }

  if (Object.keys(result).length === 0) {
    if (hasFile) return result;
    throw createHttpError('No valid updatable fields provided.', 400);
  }

  if (result.name !== undefined) {
    if (typeof result.name !== 'string' || result.name.trim().length === 0) {
      throw createHttpError('Category name must be a non-empty string.', 400);
    }
    if (result.name.trim().length > 100) {
      throw createHttpError('Category name must not exceed 100 characters.', 400);
    }
    result.name = result.name.trim();
  }

  if (result.description !== undefined && result.description !== null) {
    if (typeof result.description !== 'string') {
      throw createHttpError('Description must be a string.', 400);
    }
    if (result.description.length > 5000) {
      throw createHttpError('Description must not exceed 5000 characters.', 400);
    }
    result.description = result.description.trim();
  }

  if (result.parent_category_id !== undefined) {
    if (result.parent_category_id === null || result.parent_category_id === '') {
      result.parent_category_id = null;
    } else if (!isValidUUID(result.parent_category_id)) {
      throw createHttpError('parent_category_id must be a valid UUID.', 400);
    } else {
      result.parent_category_id = result.parent_category_id.trim();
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

