const ALLOWED_SETTING_KEYS = Object.freeze(['show_prices']);

function createHttpError(message, statusCode) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

function parseBoolean(val, fieldName) {
  if (typeof val === 'boolean') return val;
  if (val === 'true') return true;
  if (val === 'false') return false;
  throw createHttpError(`${fieldName} must be a boolean value.`, 400);
}

export function validateUpdateSettings(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw createHttpError('Request body must be a JSON object.', 400);
  }

  const keys = Object.keys(body);
  if (keys.length === 0) {
    throw createHttpError('No settings provided to update.', 400);
  }

  const unknownKeys = keys.filter((k) => !ALLOWED_SETTING_KEYS.includes(k));
  if (unknownKeys.length > 0) {
    throw createHttpError(
      `Unknown setting key(s): ${unknownKeys.join(', ')}.`,
      400
    );
  }

  return {
    show_prices: parseBoolean(body.show_prices, 'show_prices'),
  };
}

