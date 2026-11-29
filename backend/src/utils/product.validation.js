const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function createHttpError(message, statusCode) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

export function isValidUUID(val) {
  return typeof val === 'string' && UUID_REGEX.test(val.trim());
}

export function generateSlug(name) {
  return name
    .toString()
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 180);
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

  return {
    categorySlug: typeof query.category === 'string' ? query.category.trim() : null,
    featured: query.featured !== undefined ? query.featured === 'true' : null,
    available: query.available !== undefined ? query.available === 'true' : null,
    search: typeof query.search === 'string' ? query.search.trim().slice(0, 200) : null,
    page,
    limit,
    offset,
  };
}

export function parseAdminListQuery(query) {
  const page = parsePaginationParam(query.page, 1, 1000);
  const limit = parsePaginationParam(query.limit, 20, 100);
  const offset = (page - 1) * limit;

  return {
    categorySlug: typeof query.category === 'string' ? query.category.trim() : null,
    featured: query.featured !== undefined && query.featured !== '' ? query.featured === 'true' : null,
    available: query.available !== undefined && query.available !== '' ? query.available === 'true' : null,
    active: query.active !== undefined && query.active !== '' ? query.active === 'true' : null,
    search: typeof query.search === 'string' ? query.search.trim().slice(0, 200) : null,
    page,
    limit,
    offset,
  };
}

export function validateCreateProduct(body) {
  const { name, category_id, description, price, price_label, price_tag, tags } = body;

  if (typeof name !== 'string' || name.trim().length === 0) {
    throw createHttpError('Product name is required.', 400);
  }
  if (name.trim().length > 150) {
    throw createHttpError('Product name must not exceed 150 characters.', 400);
  }

  if (!isValidUUID(category_id)) {
    throw createHttpError('A valid category_id (UUID) is required.', 400);
  }

  if (description !== undefined && description !== null) {
    if (typeof description !== 'string') {
      throw createHttpError('Description must be a string.', 400);
    }
    if (description.length > 5000) {
      throw createHttpError('Description must not exceed 5000 characters.', 400);
    }
  }

  let parsedPrice = null;
  if (price !== undefined && price !== null && price !== '') {
    parsedPrice = Number(price);
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      throw createHttpError('Price must be a valid non-negative number.', 400);
    }
  }

  if (price_label !== undefined && price_label !== null) {
    if (typeof price_label !== 'string' || price_label.length > 100) {
      throw createHttpError('price_label must be a string with max 100 characters.', 400);
    }
  }

  if (price_tag !== undefined && price_tag !== null) {
    if (typeof price_tag !== 'string' || price_tag.length > 100) {
      throw createHttpError('price_tag must be a string with max 100 characters.', 400);
    }
  }

  let parsedTags = [];
  if (tags !== undefined && tags !== null) {
    let rawTags = tags;
    if (typeof rawTags === 'string') {
      try {
        rawTags = JSON.parse(rawTags);
      } catch {
        throw createHttpError('tags must be a valid JSON array of strings.', 400);
      }
    }
    if (!Array.isArray(rawTags)) {
      throw createHttpError('tags must be an array of strings.', 400);
    }
    for (const t of rawTags) {
      if (typeof t !== 'string') {
        throw createHttpError('Each tag must be a string.', 400);
      }
    }
    parsedTags = rawTags.map((t) => t.trim()).filter(Boolean);
  }

  let is_available = true;
  let is_active = true;
  let is_featured = false;
  let sort_order = 0;

  if (body.is_available !== undefined) is_available = parseBoolean(body.is_available, 'is_available');
  if (body.is_active !== undefined) is_active = parseBoolean(body.is_active, 'is_active');
  if (body.is_featured !== undefined) is_featured = parseBoolean(body.is_featured, 'is_featured');

  if (body.sort_order !== undefined && body.sort_order !== null && body.sort_order !== '') {
    sort_order = Number.parseInt(body.sort_order, 10);
    if (!Number.isFinite(sort_order)) {
      throw createHttpError('sort_order must be a valid integer.', 400);
    }
  }

  return {
    name: name.trim(),
    category_id: category_id.trim(),
    description: description?.trim() ?? null,
    price: parsedPrice,
    price_label: price_label?.trim() ?? null,
    price_tag: price_tag?.trim() ?? null,
    tags: parsedTags,
    is_available,
    is_active,
    is_featured,
    sort_order,
  };
}

export function validateUpdateProduct(body) {
  const allowed = ['name', 'category_id', 'description', 'price', 'price_label', 'price_tag', 'tags', 'is_available', 'is_active', 'is_featured', 'sort_order'];
  const result = {};

  for (const key of Object.keys(body)) {
    if (!allowed.includes(key)) continue;
    result[key] = body[key];
  }

  if (Object.keys(result).length === 0) {
    throw createHttpError('No valid updatable fields provided.', 400);
  }

  if (result.name !== undefined) {
    if (typeof result.name !== 'string' || result.name.trim().length === 0) {
      throw createHttpError('Product name must be a non-empty string.', 400);
    }
    if (result.name.trim().length > 150) {
      throw createHttpError('Product name must not exceed 150 characters.', 400);
    }
    result.name = result.name.trim();
  }

  if (result.category_id !== undefined) {
    if (!isValidUUID(result.category_id)) {
      throw createHttpError('category_id must be a valid UUID.', 400);
    }
    result.category_id = result.category_id.trim();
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

  if (result.price !== undefined && result.price !== null && result.price !== '') {
    const p = Number(result.price);
    if (!Number.isFinite(p) || p < 0) {
      throw createHttpError('Price must be a valid non-negative number.', 400);
    }
    result.price = p;
  } else if (result.price === null || result.price === '') {
    result.price = null;
  }

  if (result.price_label !== undefined && result.price_label !== null) {
    if (typeof result.price_label !== 'string' || result.price_label.length > 100) {
      throw createHttpError('price_label must be a string with max 100 characters.', 400);
    }
    result.price_label = result.price_label.trim();
  }

  if (result.price_tag !== undefined && result.price_tag !== null) {
    if (typeof result.price_tag !== 'string' || result.price_tag.length > 100) {
      throw createHttpError('price_tag must be a string with max 100 characters.', 400);
    }
    result.price_tag = result.price_tag.trim();
  }

  if (result.tags !== undefined) {
    let rawTags = result.tags;
    if (typeof rawTags === 'string') {
      try {
        rawTags = JSON.parse(rawTags);
      } catch {
        throw createHttpError('tags must be a valid JSON array of strings.', 400);
      }
    }
    if (!Array.isArray(rawTags)) {
      throw createHttpError('tags must be an array of strings.', 400);
    }
    for (const t of rawTags) {
      if (typeof t !== 'string') {
        throw createHttpError('Each tag must be a string.', 400);
      }
    }
    result.tags = rawTags.map((t) => t.trim()).filter(Boolean);
  }

  for (const boolField of ['is_available', 'is_active', 'is_featured']) {
    if (result[boolField] !== undefined) {
      result[boolField] = parseBoolean(result[boolField], boolField);
    }
  }

  if (result.sort_order !== undefined && result.sort_order !== null && result.sort_order !== '') {
    const s = Number.parseInt(result.sort_order, 10);
    if (!Number.isFinite(s)) {
      throw createHttpError('sort_order must be a valid integer.', 400);
    }
    result.sort_order = s;
  }

  return result;
}

export function validateBooleanField(val, fieldName) {
  const parsed = parseBoolean(val, fieldName);
  return parsed;
}

