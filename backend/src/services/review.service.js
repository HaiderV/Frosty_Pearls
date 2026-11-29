import { query } from '../config/db.js';
import { isValidUUID } from '../utils/review.validation.js';

function createHttpError(message, statusCode) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

// ─────────────────────────── PUBLIC QUERIES ───────────────────────────

export async function getPublicReviews({ featured, limit, offset }) {
  const conditions = ['is_published = true'];
  const params = [];

  if (featured !== null) {
    params.push(featured);
    conditions.push(`is_featured = $${params.length}`);
  }

  const where = `WHERE ${conditions.join(' AND ')}`;

  const countSql = `
    SELECT COUNT(*)::int AS total
    FROM reviews
    ${where};
  `;

  const listSql = `
    SELECT
      id, customer_name, review_text, rating, source,
      is_featured, sort_order, created_at, updated_at
    FROM reviews
    ${where}
    ORDER BY is_featured DESC, sort_order ASC, created_at DESC
    LIMIT $${params.length + 1} OFFSET $${params.length + 2};
  `;

  const [countRes, listRes] = await Promise.all([
    query(countSql, params),
    query(listSql, [...params, limit, offset]),
  ]);

  return {
    total: countRes.rows[0].total,
    reviews: listRes.rows,
  };
}

// ─────────────────────────── ADMIN QUERIES ────────────────────────────

export async function getAdminReviews(filters) {
  const { search, published, featured, rating, source, limit, offset } = filters;

  const conditions = [];
  const params = [];

  if (search) {
    params.push(`%${search}%`);
    conditions.push(`(customer_name ILIKE $${params.length} OR review_text ILIKE $${params.length})`);
  }

  if (published !== null) {
    params.push(published);
    conditions.push(`is_published = $${params.length}`);
  }

  if (featured !== null) {
    params.push(featured);
    conditions.push(`is_featured = $${params.length}`);
  }

  if (rating !== null) {
    params.push(rating);
    conditions.push(`rating = $${params.length}`);
  }

  if (source !== null) {
    params.push(source);
    conditions.push(`source = $${params.length}`);
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const countSql = `
    SELECT COUNT(*)::int AS total
    FROM reviews
    ${where};
  `;

  const listSql = `
    SELECT
      id, customer_name, review_text, rating, source, external_review_id,
      is_published, is_featured, sort_order, created_at, updated_at
    FROM reviews
    ${where}
    ORDER BY is_featured DESC, sort_order ASC, created_at DESC
    LIMIT $${params.length + 1} OFFSET $${params.length + 2};
  `;

  const [countRes, listRes] = await Promise.all([
    query(countSql, params),
    query(listSql, [...params, limit, offset]),
  ]);

  return {
    total: countRes.rows[0].total,
    reviews: listRes.rows,
  };
}

export async function getAdminReviewById(id) {
  if (!isValidUUID(id)) throw createHttpError('Invalid review ID.', 400);

  const { rows } = await query(
    `SELECT
       id, customer_name, review_text, rating, source, external_review_id,
       is_published, is_featured, sort_order, created_at, updated_at
     FROM reviews
     WHERE id = $1
     LIMIT 1;`,
    [id]
  );
  return rows[0] || null;
}

// ─────────────────────────── CREATE ───────────────────────────────────

export async function createReview(fields) {
  const {
    customer_name,
    review_text,
    rating,
    source,
    external_review_id,
    is_published,
    is_featured,
    sort_order,
  } = fields;

  const { rows } = await query(
    `INSERT INTO reviews
       (customer_name, review_text, rating, source, external_review_id,
        is_published, is_featured, sort_order)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     RETURNING *;`,
    [
      customer_name,
      review_text,
      rating,
      source,
      external_review_id,
      is_published,
      is_featured,
      sort_order,
    ]
  );

  return rows[0];
}

// ─────────────────────────── UPDATE ───────────────────────────────────

export async function updateReview(id, fields) {
  if (!isValidUUID(id)) throw createHttpError('Invalid review ID.', 400);

  const setClauses = [];
  const params = [];

  const updatable = [
    'customer_name',
    'review_text',
    'rating',
    'source',
    'external_review_id',
    'is_published',
    'is_featured',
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
    `UPDATE reviews SET ${setClauses.join(', ')} WHERE id = $${params.length} RETURNING *;`,
    params
  );

  if (rows.length === 0) throw createHttpError('Review not found.', 404);
  return rows[0];
}

// ─────────────────────────── SOFT DELETE ──────────────────────────────

export async function softDeleteReview(id) {
  if (!isValidUUID(id)) throw createHttpError('Invalid review ID.', 400);

  const { rows } = await query(
    `UPDATE reviews
     SET is_published = false, updated_at = NOW()
     WHERE id = $1
     RETURNING id, customer_name, is_published;`,
    [id]
  );

  if (rows.length === 0) throw createHttpError('Review not found.', 404);
  return rows[0];
}

