import { query } from '../config/db.js';

function createHttpError(message, statusCode) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

export async function getPublicSettings() {
  const { rows } = await query(
    `SELECT show_prices, updated_at
     FROM site_settings
     WHERE id = 1
     LIMIT 1;`
  );

  if (rows.length === 0) {
    throw createHttpError('Site settings are not initialized.', 404);
  }

  return rows[0];
}

export async function getAdminSettings() {
  const { rows } = await query(
    `SELECT id, show_prices, updated_at
     FROM site_settings
     WHERE id = 1
     LIMIT 1;`
  );

  if (rows.length === 0) {
    throw createHttpError('Site settings are not initialized.', 404);
  }

  return rows[0];
}

export async function updateAdminSettings(fields) {
  const { rows } = await query(
    `UPDATE site_settings
     SET show_prices = $1, updated_at = NOW()
     WHERE id = 1
     RETURNING id, show_prices, updated_at;`,
    [fields.show_prices]
  );

  if (rows.length === 0) {
    throw createHttpError('Site settings are not initialized.', 404);
  }

  return rows[0];
}

