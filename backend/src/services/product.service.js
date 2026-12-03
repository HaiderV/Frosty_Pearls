import { query, pool } from '../config/db.js';
import { uploadImage, deleteImage } from './cloudinary.service.js';
import { generateSlug, isValidUUID } from '../utils/product.validation.js';

function createHttpError(message, statusCode) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

async function ensureCategoryExists(client, categoryId) {
  const { rows } = await client.query(
    'SELECT id FROM categories WHERE id = $1 AND is_active = true LIMIT 1;',
    [categoryId]
  );
  if (rows.length === 0) {
    throw createHttpError(
      'Category not found or is inactive. Use a valid active category_id.',
      400
    );
  }
}

async function generateUniqueSlug(client, name, excludeId = null) {
  const base = generateSlug(name);
  let candidate = base;
  let attempt = 0;

  while (attempt < 20) {
    const params = excludeId
      ? [candidate, excludeId]
      : [candidate];
    const sql = excludeId
      ? 'SELECT 1 FROM products WHERE slug = $1 AND id <> $2 LIMIT 1;'
      : 'SELECT 1 FROM products WHERE slug = $1 LIMIT 1;';

    const { rows } = await client.query(sql, params);
    if (rows.length === 0) return candidate;

    attempt++;
    candidate = `${base}-${attempt}`;
  }

  throw createHttpError('Could not generate a unique slug for this product name.', 409);
}

// ─────────────────────────── PUBLIC QUERIES ───────────────────────────

export async function getPublicProducts(filters) {
  const { categorySlug, featured, available, search, limit, offset } = filters;

  const conditions = ['p.is_active = true', 'c.is_active = true'];
  const params = [];

  if (categorySlug) {
    params.push(categorySlug);
    conditions.push(`c.slug = $${params.length}`);
  }

  if (featured !== null) {
    params.push(featured);
    conditions.push(`p.is_featured = $${params.length}`);
  }

  if (available !== null) {
    params.push(available);
    conditions.push(`p.is_available = $${params.length}`);
  }

  if (search) {
    params.push(`%${search}%`);
    conditions.push(
      `(p.name ILIKE $${params.length} OR p.description ILIKE $${params.length})`
    );
  }

  const where = `WHERE ${conditions.join(' AND ')}`;

  const countSql = `
    SELECT COUNT(*) ::int AS total
    FROM products p
    LEFT JOIN categories c ON p.category_id = c.id
    ${where};
  `;

  const listSql = `
    SELECT
      p.id, p.category_id, c.name AS category_name, c.slug AS category_slug,
      p.name, p.slug, p.description, p.price, p.price_label, p.price_tag,
      p.image_url, p.tags, p.is_available, p.is_featured, p.sort_order, p.created_at, p.updated_at
    FROM products p
    LEFT JOIN categories c ON p.category_id = c.id
    ${where}
    ORDER BY p.sort_order ASC, p.name ASC
    LIMIT $${params.length + 1} OFFSET $${params.length + 2};
  `;

  const [countRes, listRes] = await Promise.all([
    query(countSql, params),
    query(listSql, [...params, limit, offset]),
  ]);

  return {
    total: countRes.rows[0].total,
    products: listRes.rows,
  };
}

export async function getPublicProductByIdentifier(identifier) {
  const isUUID = isValidUUID(identifier);
  const sql = `
    SELECT
      p.id, p.category_id, c.name AS category_name, c.slug AS category_slug,
      p.name, p.slug, p.description, p.price, p.price_label, p.price_tag,
      p.image_url, p.tags, p.is_available, p.is_featured, p.sort_order, p.created_at, p.updated_at
    FROM products p
    LEFT JOIN categories c ON p.category_id = c.id
    WHERE p.is_active = true AND c.is_active = true AND ${isUUID ? 'p.id = $1' : 'p.slug = $1'}
    LIMIT 1;
  `;
  const { rows } = await query(sql, [identifier]);
  return rows[0] || null;
}

// ─────────────────────────── ADMIN QUERIES ────────────────────────────

export async function getAdminProducts(filters) {
  const { categorySlug, featured, available, active, search, limit, offset } = filters;

  const conditions = [];
  const params = [];

  if (categorySlug) {
    params.push(categorySlug);
    conditions.push(`c.slug = $${params.length}`);
  }

  if (featured !== null) {
    params.push(featured);
    conditions.push(`p.is_featured = $${params.length}`);
  }

  if (available !== null) {
    params.push(available);
    conditions.push(`p.is_available = $${params.length}`);
  }

  if (active !== null) {
    params.push(active);
    conditions.push(`p.is_active = $${params.length}`);
  }

  if (search) {
    params.push(`%${search}%`);
    conditions.push(
      `(p.name ILIKE $${params.length} OR p.description ILIKE $${params.length})`
    );
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const countSql = `
    SELECT COUNT(*) ::int AS total
    FROM products p
    LEFT JOIN categories c ON p.category_id = c.id
    ${where};
  `;

  const listSql = `
    SELECT
      p.id, p.category_id, c.name AS category_name, c.slug AS category_slug,
      p.name, p.slug, p.description, p.price, p.price_label, p.price_tag,
      p.image_url, p.cloudinary_public_id, p.tags,
      p.is_available, p.is_active, p.is_featured, p.sort_order, p.created_at, p.updated_at
    FROM products p
    LEFT JOIN categories c ON p.category_id = c.id
    ${where}
    ORDER BY p.sort_order ASC, p.name ASC
    LIMIT $${params.length + 1} OFFSET $${params.length + 2};
  `;

  const [countRes, listRes] = await Promise.all([
    query(countSql, params),
    query(listSql, [...params, limit, offset]),
  ]);

  return { total: countRes.rows[0].total, products: listRes.rows };
}

export async function getAdminProductById(id) {
  if (!isValidUUID(id)) throw createHttpError('Invalid product ID.', 400);
  const { rows } = await query(
    `SELECT
       p.id, p.category_id, c.name AS category_name, c.slug AS category_slug,
       p.name, p.slug, p.description, p.price, p.price_label, p.price_tag,
       p.image_url, p.cloudinary_public_id, p.tags,
       p.is_available, p.is_active, p.is_featured, p.sort_order, p.created_at, p.updated_at
     FROM products p
     LEFT JOIN categories c ON p.category_id = c.id
     WHERE p.id = $1 LIMIT 1;`,
    [id]
  );
  return rows[0] || null;
}

// ─────────────────────────── CREATE ───────────────────────────────────

export async function createProduct(fields, imageFile) {
  const { name, category_id, description, price, price_label, price_tag, tags,
    is_available, is_active, is_featured, sort_order } = fields;

  let imageUrl = null;
  let cloudinaryPublicId = null;

  // Upload image first (before DB write) so we can roll back cleanly if needed
  if (imageFile) {
    const uploaded = await uploadImage({
      buffer: imageFile.buffer,
      mimetype: imageFile.mimetype,
      size: imageFile.size,
      originalname: imageFile.originalname,
      folder: 'products',
    });
    imageUrl = uploaded.secureUrl;
    cloudinaryPublicId = uploaded.publicId;
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await ensureCategoryExists(client, category_id);
    const slug = await generateUniqueSlug(client, name);

    const { rows } = await client.query(
      `INSERT INTO products
         (category_id, name, slug, description, price, price_label, price_tag,
          image_url, cloudinary_public_id, tags,
          is_available, is_active, is_featured, sort_order)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
       RETURNING *;`,
      [category_id, name, slug, description ?? null, price, price_label ?? null, price_tag ?? null,
       imageUrl, cloudinaryPublicId, tags, is_available, is_active, is_featured, sort_order]
    );

    await client.query('COMMIT');
    return rows[0];
  } catch (err) {
    await client.query('ROLLBACK');
    // If DB insert failed but we already uploaded an image, clean it up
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

export async function updateProduct(id, fields, imageFile) {
  if (!isValidUUID(id)) throw createHttpError('Invalid product ID.', 400);

  // Fetch the current product to get the existing public_id for cleanup
  const existing = await getAdminProductById(id);
  if (!existing) throw createHttpError('Product not found.', 404);

  const client = await pool.connect();
  let newPublicId = null;

  try {
    await client.query('BEGIN');

    if (fields.category_id) {
      await ensureCategoryExists(client, fields.category_id);
    }

    const setClauses = [];
    const params = [];

    const updatable = ['name', 'category_id', 'description', 'price', 'price_label', 'price_tag',
      'tags', 'is_available', 'is_active', 'is_featured', 'sort_order'];

    for (const col of updatable) {
      if (fields[col] !== undefined) {
        params.push(col === 'tags' ? JSON.stringify(fields[col]) : fields[col]);
        setClauses.push(`${col} = $${params.length}${col === 'tags' ? '::text[]' : ''}`);
      }
    }

    // If name is changing, regenerate slug
    if (fields.name) {
      const newSlug = await generateUniqueSlug(client, fields.name, id);
      params.push(newSlug);
      setClauses.push(`slug = $${params.length}`);
    }

    // Handle image replacement
    if (imageFile) {
      const uploaded = await uploadImage({
        buffer: imageFile.buffer,
        mimetype: imageFile.mimetype,
        size: imageFile.size,
        originalname: imageFile.originalname,
        folder: 'products',
      });
      newPublicId = uploaded.publicId;
      params.push(uploaded.secureUrl);
      setClauses.push(`image_url = $${params.length}`);
      params.push(uploaded.publicId);
      setClauses.push(`cloudinary_public_id = $${params.length}`);
    }

    if (setClauses.length === 0) {
      await client.query('ROLLBACK');
      throw createHttpError('No updatable fields provided.', 400);
    }

    params.push(id);
    setClauses.push('updated_at = NOW()');

    const { rows } = await client.query(
      `UPDATE products SET ${setClauses.join(', ')} WHERE id = $${params.length} RETURNING *;`,
      params
    );

    if (rows.length === 0) {
      await client.query('ROLLBACK');
      throw createHttpError('Product not found.', 404);
    }

    await client.query('COMMIT');

    // DB succeeded — now safely delete the OLD image if it was replaced
    const oldPublicId = existing.cloudinary_public_id;
    if (imageFile && oldPublicId) {
      await deleteImage(oldPublicId).catch((e) =>
        console.error('[CLOUDINARY] Failed to delete old product image:', e.message)
      );
    }

    return rows[0];
  } catch (err) {
    await client.query('ROLLBACK');
    // DB failed — clean up the new image we just uploaded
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

export async function softDeleteProduct(id) {
  if (!isValidUUID(id)) throw createHttpError('Invalid product ID.', 400);

  const { rows } = await query(
    `DELETE FROM products WHERE id = $1 RETURNING id, name, cloudinary_public_id;`,
    [id]
  );

  if (rows.length === 0) throw createHttpError('Product not found.', 404);

  const deleted = rows[0];
  if (deleted.cloudinary_public_id) {
    await deleteImage(deleted.cloudinary_public_id).catch((e) =>
      console.error('[CLOUDINARY] Failed to delete product image:', e.message)
    );
  }

  return { id: deleted.id, name: deleted.name };
}

// ─────────────────────────── FIELD TOGGLES ────────────────────────────

export async function setProductAvailability(id, isAvailable) {
  if (!isValidUUID(id)) throw createHttpError('Invalid product ID.', 400);

  const { rows } = await query(
    `UPDATE products SET is_available = $1, updated_at = NOW() WHERE id = $2 AND is_active = true RETURNING id, name, is_available;`,
    [isAvailable, id]
  );

  if (rows.length === 0) throw createHttpError('Active product not found.', 404);
  return rows[0];
}

export async function setProductFeatured(id, isFeatured) {
  if (!isValidUUID(id)) throw createHttpError('Invalid product ID.', 400);

  const { rows } = await query(
    `UPDATE products SET is_featured = $1, updated_at = NOW() WHERE id = $2 AND is_active = true RETURNING id, name, is_featured;`,
    [isFeatured, id]
  );

  if (rows.length === 0) throw createHttpError('Active product not found.', 404);
  return rows[0];
}

