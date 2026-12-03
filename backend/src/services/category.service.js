import { query, pool } from '../config/db.js';
import { uploadImage, deleteImage } from './cloudinary.service.js';
import { generateSlug, isValidUUID } from '../utils/category.validation.js';

function createHttpError(message, statusCode) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

async function generateUniqueSlug(client, name, excludeId = null) {
  const base = generateSlug(name);
  let candidate = base;
  let attempt = 0;

  while (attempt < 20) {
    const params = excludeId ? [candidate, excludeId] : [candidate];
    const sql = excludeId
      ? 'SELECT 1 FROM categories WHERE slug = $1 AND id <> $2 LIMIT 1;'
      : 'SELECT 1 FROM categories WHERE slug = $1 LIMIT 1;';

    const { rows } = await client.query(sql, params);
    if (rows.length === 0) return candidate;

    attempt++;
    const suffix = `-${attempt}`;
    candidate = `${base.slice(0, 120 - suffix.length)}${suffix}`;
  }

  throw createHttpError('Could not generate a unique slug for this category name.', 409);
}

async function validateParentCategory(client, { categoryId = null, parentCategoryId, targetIsActive }) {
  if (parentCategoryId === null || parentCategoryId === undefined) return;

  if (categoryId && parentCategoryId === categoryId) {
    throw createHttpError('A category cannot be its own parent.', 400);
  }

  const { rows } = await client.query(
    'SELECT id, is_active FROM categories WHERE id = $1 LIMIT 1;',
    [parentCategoryId]
  );

  if (rows.length === 0) {
    throw createHttpError('Parent category not found.', 400);
  }

  if (targetIsActive && !rows[0].is_active) {
    throw createHttpError('Parent category must be active.', 400);
  }

  if (categoryId) {
    const cycleCheck = await client.query(
      `WITH RECURSIVE ancestors AS (
         SELECT id, parent_category_id
         FROM categories
         WHERE id = $1
         UNION ALL
         SELECT c.id, c.parent_category_id
         FROM categories c
         INNER JOIN ancestors a ON c.id = a.parent_category_id
       )
       SELECT 1 FROM ancestors WHERE id = $2 LIMIT 1;`,
      [parentCategoryId, categoryId]
    );

    if (cycleCheck.rows.length > 0) {
      throw createHttpError('Circular parent-child relationship is not allowed.', 400);
    }
  }
}

async function ensureNoDependencies(client, categoryId) {
  const { rows: productRows } = await client.query(
    'SELECT COUNT(*)::int AS cnt FROM products WHERE category_id = $1;',
    [categoryId]
  );
  if (productRows[0].cnt > 0) {
    throw createHttpError(
      'Cannot deactivate category because products still reference it.',
      409
    );
  }

  const { rows: childRows } = await client.query(
    'SELECT COUNT(*)::int AS cnt FROM categories WHERE parent_category_id = $1;',
    [categoryId]
  );
  if (childRows[0].cnt > 0) {
    throw createHttpError(
      'Cannot deactivate category because child categories still reference it.',
      409
    );
  }
}

// ─────────────────────────── PUBLIC QUERIES ───────────────────────────

export async function getPublicCategories() {
  const { rows } = await query(
    `SELECT
       c.id, c.name, c.slug, c.description, c.image_url,
       c.parent_category_id,
       p.name AS parent_category_name,
       p.slug AS parent_category_slug,
       c.sort_order, c.created_at, c.updated_at
     FROM categories c
     LEFT JOIN categories p ON c.parent_category_id = p.id AND p.is_active = true
     WHERE c.is_active = true
     ORDER BY c.sort_order ASC, c.name ASC;`
  );
  return rows;
}

export async function getPublicCategoryByIdentifier(identifier) {
  const isUUID = isValidUUID(identifier);
  const sql = `
    SELECT
      c.id, c.name, c.slug, c.description, c.image_url,
      c.parent_category_id,
      p.name AS parent_category_name,
      p.slug AS parent_category_slug,
      c.sort_order, c.created_at, c.updated_at
    FROM categories c
    LEFT JOIN categories p ON c.parent_category_id = p.id AND p.is_active = true
    WHERE c.is_active = true AND ${isUUID ? 'c.id = $1' : 'c.slug = $1'}
    LIMIT 1;
  `;
  const { rows } = await query(sql, [identifier]);
  return rows[0] || null;
}

// ─────────────────────────── ADMIN QUERIES ────────────────────────────

export async function getAdminCategories(filters) {
  const { search, active, parent, limit, offset } = filters;

  const conditions = [];
  const params = [];

  if (search) {
    params.push(`%${search}%`);
    conditions.push(`c.name ILIKE $${params.length}`);
  }

  if (active !== null) {
    params.push(active);
    conditions.push(`c.is_active = $${params.length}`);
  }

  if (parent === 'NULL') {
    conditions.push('c.parent_category_id IS NULL');
  } else if (parent !== null) {
    params.push(parent);
    conditions.push(`c.parent_category_id = $${params.length}`);
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const countSql = `
    SELECT COUNT(*)::int AS total
    FROM categories c
    ${where};
  `;

  const listSql = `
    SELECT
      c.id, c.name, c.slug, c.description, c.image_url, c.cloudinary_public_id,
      c.parent_category_id,
      p.name AS parent_category_name,
      p.slug AS parent_category_slug,
      c.is_active, c.sort_order, c.created_at, c.updated_at
    FROM categories c
    LEFT JOIN categories p ON c.parent_category_id = p.id
    ${where}
    ORDER BY c.sort_order ASC, c.name ASC
    LIMIT $${params.length + 1} OFFSET $${params.length + 2};
  `;

  const [countRes, listRes] = await Promise.all([
    query(countSql, params),
    query(listSql, [...params, limit, offset]),
  ]);

  return {
    total: countRes.rows[0].total,
    categories: listRes.rows,
  };
}

export async function getAdminCategoryById(id) {
  if (!isValidUUID(id)) throw createHttpError('Invalid category ID.', 400);

  const { rows } = await query(
    `SELECT
       c.id, c.name, c.slug, c.description, c.image_url, c.cloudinary_public_id,
       c.parent_category_id,
       p.name AS parent_category_name,
       p.slug AS parent_category_slug,
       c.is_active, c.sort_order, c.created_at, c.updated_at
     FROM categories c
     LEFT JOIN categories p ON c.parent_category_id = p.id
     WHERE c.id = $1
     LIMIT 1;`,
    [id]
  );
  return rows[0] || null;
}

// ─────────────────────────── CREATE ───────────────────────────────────

export async function createCategory(fields, imageFile) {
  const { name, description, parent_category_id, is_active, sort_order } = fields;

  let imageUrl = null;
  let cloudinaryPublicId = null;

  if (imageFile) {
    const uploaded = await uploadImage({
      buffer: imageFile.buffer,
      mimetype: imageFile.mimetype,
      size: imageFile.size,
      originalname: imageFile.originalname,
      folder: 'categories',
    });
    imageUrl = uploaded.secureUrl;
    cloudinaryPublicId = uploaded.publicId;
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    await validateParentCategory(client, {
      parentCategoryId: parent_category_id,
      targetIsActive: is_active,
    });

    const slug = await generateUniqueSlug(client, name);

    const { rows } = await client.query(
      `INSERT INTO categories
         (name, slug, description, image_url, cloudinary_public_id,
          parent_category_id, is_active, sort_order)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *;`,
      [
        name,
        slug,
        description ?? null,
        imageUrl,
        cloudinaryPublicId,
        parent_category_id ?? null,
        is_active,
        sort_order,
      ]
    );

    await client.query('COMMIT');
    return rows[0];
  } catch (err) {
    await client.query('ROLLBACK');
    if (cloudinaryPublicId) {
      await deleteImage(cloudinaryPublicId).catch((e) =>
        console.error('[CLOUDINARY] Failed to clean up image after failed insert:', e.message)
      );
    }
    throw err;
  } finally {
    client.release();
  }
}

// ─────────────────────────── UPDATE ───────────────────────────────────

export async function updateCategory(id, fields, imageFile) {
  if (!isValidUUID(id)) throw createHttpError('Invalid category ID.', 400);

  const existing = await getAdminCategoryById(id);
  if (!existing) throw createHttpError('Category not found.', 404);

  const client = await pool.connect();
  let newPublicId = null;

  try {
    await client.query('BEGIN');

    const effectiveIsActive =
      fields.is_active !== undefined ? fields.is_active : existing.is_active;
    const effectiveParentId =
      fields.parent_category_id !== undefined
        ? fields.parent_category_id
        : existing.parent_category_id;

    if (
      (fields.parent_category_id !== undefined && fields.parent_category_id !== null) ||
      (fields.is_active === true && effectiveParentId !== null)
    ) {
      await validateParentCategory(client, {
        categoryId: id,
        parentCategoryId: effectiveParentId,
        targetIsActive: effectiveIsActive,
      });
    }

    if (existing.is_active && fields.is_active === false) {
      await ensureNoDependencies(client, id);
    }

    const setClauses = [];
    const params = [];

    const updatable = ['name', 'description', 'parent_category_id', 'is_active', 'sort_order'];
    for (const col of updatable) {
      if (fields[col] !== undefined) {
        params.push(fields[col]);
        setClauses.push(`${col} = $${params.length}`);
      }
    }

    if (fields.name !== undefined && fields.name !== existing.name) {
      const newSlug = await generateUniqueSlug(client, fields.name, id);
      params.push(newSlug);
      setClauses.push(`slug = $${params.length}`);
    }

    if (imageFile) {
      const uploaded = await uploadImage({
        buffer: imageFile.buffer,
        mimetype: imageFile.mimetype,
        size: imageFile.size,
        originalname: imageFile.originalname,
        folder: 'categories',
      });
      newPublicId = uploaded.publicId;
      params.push(uploaded.secureUrl);
      setClauses.push(`image_url = $${params.length}`);
      params.push(uploaded.publicId);
      setClauses.push(`cloudinary_public_id = $${params.length}`);
    }

    if (setClauses.length === 0) {
      await client.query('ROLLBACK');
      throw createHttpError('No valid updatable fields provided.', 400);
    }

    params.push(id);
    setClauses.push('updated_at = NOW()');

    const { rows } = await client.query(
      `UPDATE categories SET ${setClauses.join(', ')} WHERE id = $${params.length} RETURNING *;`,
      params
    );

    if (rows.length === 0) {
      await client.query('ROLLBACK');
      throw createHttpError('Category not found.', 404);
    }

    await client.query('COMMIT');

    const oldPublicId = existing.cloudinary_public_id;
    if (imageFile && oldPublicId) {
      await deleteImage(oldPublicId).catch((e) =>
        console.error('[CLOUDINARY] Failed to delete old category image:', e.message)
      );
    }

    return rows[0];
  } catch (err) {
    await client.query('ROLLBACK');
    if (newPublicId) {
      await deleteImage(newPublicId).catch((e) =>
        console.error('[CLOUDINARY] Failed to clean up new image after failed update:', e.message)
      );
    }
    throw err;
  } finally {
    client.release();
  }
}

// ─────────────────────────── HARD DELETE ──────────────────────────────

export async function softDeleteCategory(id) {
  if (!isValidUUID(id)) throw createHttpError('Invalid category ID.', 400);

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const { rows: existingRows } = await client.query(
      'SELECT id FROM categories WHERE id = $1 LIMIT 1;',
      [id]
    );
    if (existingRows.length === 0) {
      throw createHttpError('Category not found.', 404);
    }

    await ensureNoDependencies(client, id);

    const { rows } = await client.query(
      'DELETE FROM categories WHERE id = $1 RETURNING id, name, cloudinary_public_id;',
      [id]
    );

    await client.query('COMMIT');

    const deleted = rows[0];
    if (deleted.cloudinary_public_id) {
      await deleteImage(deleted.cloudinary_public_id).catch((e) =>
        console.error('[CLOUDINARY] Failed to delete category image:', e.message)
      );
    }

    return { id: deleted.id, name: deleted.name };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

