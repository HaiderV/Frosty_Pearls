import { query } from '../config/db.js';
import { isValidUUID, assertValidDateRange } from '../utils/announcement.validation.js';

function createHttpError(message, statusCode) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

const PUBLIC_WINDOW_WHERE = `
  is_active = true
  AND (start_at IS NULL OR start_at <= NOW())
  AND (expires_at IS NULL OR expires_at > NOW())
`;

// ─────────────────────────── PUBLIC QUERIES ───────────────────────────

export async function getPublicAnnouncements({ limit, offset }) {
  const countSql = `
    SELECT COUNT(*)::int AS total
    FROM announcements
    WHERE ${PUBLIC_WINDOW_WHERE};
  `;

  const listSql = `
    SELECT
      id, title, message, cta_label, cta_url,
      start_at, expires_at, sort_order, created_at, updated_at
    FROM announcements
    WHERE ${PUBLIC_WINDOW_WHERE}
    ORDER BY sort_order ASC, created_at DESC
    LIMIT $1 OFFSET $2;
  `;

  const [countRes, listRes] = await Promise.all([
    query(countSql),
    query(listSql, [limit, offset]),
  ]);

  return {
    total: countRes.rows[0].total,
    announcements: listRes.rows,
  };
}

export async function getPublicAnnouncementById(id) {
  if (!isValidUUID(id)) throw createHttpError('Invalid announcement ID.', 400);

  const { rows } = await query(
    `SELECT
       id, title, message, cta_label, cta_url,
       start_at, expires_at, sort_order, created_at, updated_at
     FROM announcements
     WHERE id = $1 AND ${PUBLIC_WINDOW_WHERE}
     LIMIT 1;`,
    [id]
  );
  return rows[0] || null;
}

// ─────────────────────────── ADMIN QUERIES ────────────────────────────

export async function getAdminAnnouncements(filters) {
  const { search, active, limit, offset } = filters;

  const conditions = [];
  const params = [];

  if (search) {
    params.push(`%${search}%`);
    conditions.push(`(title ILIKE $${params.length} OR message ILIKE $${params.length})`);
  }

  if (active !== null) {
    params.push(active);
    conditions.push(`is_active = $${params.length}`);
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const countSql = `
    SELECT COUNT(*)::int AS total
    FROM announcements
    ${where};
  `;

  const listSql = `
    SELECT
      id, title, message, cta_label, cta_url,
      is_active, start_at, expires_at, sort_order, created_at, updated_at
    FROM announcements
    ${where}
    ORDER BY sort_order ASC, created_at DESC
    LIMIT $${params.length + 1} OFFSET $${params.length + 2};
  `;

  const [countRes, listRes] = await Promise.all([
    query(countSql, params),
    query(listSql, [...params, limit, offset]),
  ]);

  return {
    total: countRes.rows[0].total,
    announcements: listRes.rows,
  };
}

export async function getAdminAnnouncementById(id) {
  if (!isValidUUID(id)) throw createHttpError('Invalid announcement ID.', 400);

  const { rows } = await query(
    `SELECT
       id, title, message, cta_label, cta_url,
       is_active, start_at, expires_at, sort_order, created_at, updated_at
     FROM announcements
     WHERE id = $1
     LIMIT 1;`,
    [id]
  );
  return rows[0] || null;
}

// ─────────────────────────── CREATE ───────────────────────────────────

export async function createAnnouncement(fields) {
  const {
    title,
    message,
    cta_label,
    cta_url,
    is_active,
    start_at,
    expires_at,
    sort_order,
  } = fields;

  const { rows } = await query(
    `INSERT INTO announcements
       (title, message, cta_label, cta_url, is_active, start_at, expires_at, sort_order)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     RETURNING *;`,
    [title, message, cta_label, cta_url, is_active, start_at, expires_at, sort_order]
  );

  return rows[0];
}

// ─────────────────────────── UPDATE ───────────────────────────────────

export async function updateAnnouncement(id, fields) {
  if (!isValidUUID(id)) throw createHttpError('Invalid announcement ID.', 400);

  const existing = await getAdminAnnouncementById(id);
  if (!existing) throw createHttpError('Announcement not found.', 404);

  const effectiveStartAt = fields.start_at !== undefined ? fields.start_at : existing.start_at;
  const effectiveExpiresAt = fields.expires_at !== undefined ? fields.expires_at : existing.expires_at;
  assertValidDateRange(effectiveStartAt, effectiveExpiresAt);

  const setClauses = [];
  const params = [];

  const updatable = [
    'title',
    'message',
    'cta_label',
    'cta_url',
    'is_active',
    'start_at',
    'expires_at',
    'sort_order',
  ];

  for (const col of updatable) {
    if (fields[col] !== undefined) {
      params.push(fields[col]);
      setClauses.push(`${col} = $${params.length}`);
    }
  }

  params.push(id);
  setClauses.push('updated_at = NOW()');

  const { rows } = await query(
    `UPDATE announcements SET ${setClauses.join(', ')} WHERE id = $${params.length} RETURNING *;`,
    params
  );

  return rows[0];
}

// ─────────────────────────── SOFT DELETE ──────────────────────────────

export async function softDeleteAnnouncement(id) {
  if (!isValidUUID(id)) throw createHttpError('Invalid announcement ID.', 400);

  const { rows } = await query(
    `UPDATE announcements
     SET is_active = false, updated_at = NOW()
     WHERE id = $1
     RETURNING id, title, is_active;`,
    [id]
  );

  if (rows.length === 0) throw createHttpError('Announcement not found.', 404);
  return rows[0];
}

