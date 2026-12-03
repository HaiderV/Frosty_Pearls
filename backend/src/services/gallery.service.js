import { query, pool } from '../config/db.js';
import { uploadImage, deleteImage } from './cloudinary.service.js';
import { isValidUUID } from '../utils/gallery.validation.js';

function createHttpError(message, statusCode) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

// ─────────────────────────── PUBLIC QUERIES ───────────────────────────

export async function getPublicGalleryImages({ limit, offset }) {
  const countSql = `
    SELECT COUNT(*)::int AS total
    FROM gallery_images
    WHERE is_active = true;
  `;

  const listSql = `
    SELECT
      id, image_url, title, description, sort_order, created_at, updated_at
    FROM gallery_images
    WHERE is_active = true
    ORDER BY sort_order ASC, created_at DESC
    LIMIT $1 OFFSET $2;
  `;

  const [countRes, listRes] = await Promise.all([
    query(countSql),
    query(listSql, [limit, offset]),
  ]);

  return {
    total: countRes.rows[0].total,
    images: listRes.rows,
  };
}

// ─────────────────────────── ADMIN QUERIES ────────────────────────────

export async function getAdminGalleryImages(filters) {
  const { search, active, limit, offset } = filters;

  const conditions = [];
  const params = [];

  if (search) {
    params.push(`%${search}%`);
    conditions.push(`(title ILIKE $${params.length} OR description ILIKE $${params.length})`);
  }

  if (active !== null) {
    params.push(active);
    conditions.push(`is_active = $${params.length}`);
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const countSql = `
    SELECT COUNT(*)::int AS total
    FROM gallery_images
    ${where};
  `;

  const listSql = `
    SELECT
      id, image_url, cloudinary_public_id, title, description,
      is_active, sort_order, created_at, updated_at
    FROM gallery_images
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
    images: listRes.rows,
  };
}

export async function getAdminGalleryImageById(id) {
  if (!isValidUUID(id)) throw createHttpError('Invalid gallery image ID.', 400);

  const { rows } = await query(
    `SELECT
       id, image_url, cloudinary_public_id, title, description,
       is_active, sort_order, created_at, updated_at
     FROM gallery_images
     WHERE id = $1
     LIMIT 1;`,
    [id]
  );
  return rows[0] || null;
}

// ─────────────────────────── CREATE ───────────────────────────────────

export async function createGalleryImage(fields, imageFile) {
  if (!imageFile) {
    throw createHttpError('Image file is required.', 400);
  }

  const { title, description, is_active, sort_order } = fields;

  const uploaded = await uploadImage({
    buffer: imageFile.buffer,
    mimetype: imageFile.mimetype,
    size: imageFile.size,
    originalname: imageFile.originalname,
    folder: 'gallery',
  });

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const { rows } = await client.query(
      `INSERT INTO gallery_images
         (image_url, cloudinary_public_id, title, description, is_active, sort_order)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *;`,
      [
        uploaded.secureUrl,
        uploaded.publicId,
        title ?? null,
        description ?? null,
        is_active,
        sort_order,
      ]
    );

    await client.query('COMMIT');
    return rows[0];
  } catch (err) {
    await client.query('ROLLBACK');
    await deleteImage(uploaded.publicId).catch((e) =>
      console.error('[CLOUDINARY] Failed to clean up gallery image after failed insert:', e.message)
    );
    throw err;
  } finally {
    client.release();
  }
}

// ─────────────────────────── UPDATE ───────────────────────────────────

export async function updateGalleryImage(id, fields, imageFile) {
  if (!isValidUUID(id)) throw createHttpError('Invalid gallery image ID.', 400);

  const existing = await getAdminGalleryImageById(id);
  if (!existing) throw createHttpError('Gallery image not found.', 404);

  let newPublicId = null;
  let newSecureUrl = null;

  if (imageFile) {
    const uploaded = await uploadImage({
      buffer: imageFile.buffer,
      mimetype: imageFile.mimetype,
      size: imageFile.size,
      originalname: imageFile.originalname,
      folder: 'gallery',
    });
    newPublicId = uploaded.publicId;
    newSecureUrl = uploaded.secureUrl;
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const setClauses = [];
    const params = [];

    const updatable = ['title', 'description', 'is_active', 'sort_order'];
    for (const col of updatable) {
      if (fields[col] !== undefined) {
        params.push(fields[col]);
        setClauses.push(`${col} = $${params.length}`);
      }
    }

    if (newSecureUrl && newPublicId) {
      params.push(newSecureUrl);
      setClauses.push(`image_url = $${params.length}`);
      params.push(newPublicId);
      setClauses.push(`cloudinary_public_id = $${params.length}`);
    }

    if (setClauses.length === 0) {
      await client.query('ROLLBACK');
      throw createHttpError('No valid updatable fields provided.', 400);
    }

    params.push(id);
    setClauses.push('updated_at = NOW()');

    const { rows } = await client.query(
      `UPDATE gallery_images SET ${setClauses.join(', ')} WHERE id = $${params.length} RETURNING *;`,
      params
    );

    if (rows.length === 0) {
      await client.query('ROLLBACK');
      throw createHttpError('Gallery image not found.', 404);
    }

    await client.query('COMMIT');

    if (imageFile && existing.cloudinary_public_id) {
      await deleteImage(existing.cloudinary_public_id).catch((e) =>
        console.error('[CLOUDINARY] Failed to delete old gallery image:', e.message)
      );
    }

    return rows[0];
  } catch (err) {
    await client.query('ROLLBACK');
    if (newPublicId) {
      await deleteImage(newPublicId).catch((e) =>
        console.error('[CLOUDINARY] Failed to clean up new gallery image after failed update:', e.message)
      );
    }
    throw err;
  } finally {
    client.release();
  }
}

// ─────────────────────────── HARD DELETE ──────────────────────────────

export async function softDeleteGalleryImage(id) {
  if (!isValidUUID(id)) throw createHttpError('Invalid gallery image ID.', 400);

  const { rows } = await query(
    `DELETE FROM gallery_images
     WHERE id = $1
     RETURNING id, title, cloudinary_public_id;`,
    [id]
  );

  if (rows.length === 0) throw createHttpError('Gallery image not found.', 404);

  const deleted = rows[0];
  if (deleted.cloudinary_public_id) {
    await deleteImage(deleted.cloudinary_public_id).catch((e) =>
      console.error('[CLOUDINARY] Failed to delete gallery image:', e.message)
    );
  }

  return { id: deleted.id, title: deleted.title };
}

