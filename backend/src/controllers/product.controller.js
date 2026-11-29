import {
  getPublicProducts,
  getPublicProductByIdentifier,
  getAdminProducts,
  getAdminProductById,
  createProduct,
  updateProduct,
  softDeleteProduct,
  setProductAvailability,
  setProductFeatured,
} from '../services/product.service.js';

import {
  parsePublicListQuery,
  parseAdminListQuery,
  validateCreateProduct,
  validateUpdateProduct,
  validateBooleanField,
} from '../utils/product.validation.js';

function paginate(total, page, limit) {
  return {
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit),
  };
}

// ─── PUBLIC ───────────────────────────────────────────────────────────

export async function listPublicProducts(req, res) {
  const filters = parsePublicListQuery(req.query);
  const { total, products } = await getPublicProducts(filters);

  res.status(200).json({
    success: true,
    message: 'Products fetched successfully.',
    data: products,
    pagination: paginate(total, filters.page, filters.limit),
  });
}

export async function getPublicProduct(req, res) {
  const { identifier } = req.params;
  const product = await getPublicProductByIdentifier(identifier);

  if (!product) {
    return res.status(404).json({ success: false, message: 'Product not found.' });
  }

  res.status(200).json({ success: true, data: product });
}

// ─── ADMIN ────────────────────────────────────────────────────────────

export async function listAdminProducts(req, res) {
  const filters = parseAdminListQuery(req.query);
  const { total, products } = await getAdminProducts(filters);

  res.status(200).json({
    success: true,
    message: 'Products fetched successfully.',
    data: products,
    pagination: paginate(total, filters.page, filters.limit),
  });
}

export async function adminGetProduct(req, res) {
  const product = await getAdminProductById(req.params.id);
  if (!product) {
    return res.status(404).json({ success: false, message: 'Product not found.' });
  }
  res.status(200).json({ success: true, data: product });
}

export async function adminCreateProduct(req, res) {
  const fields = validateCreateProduct(req.body);
  const product = await createProduct(fields, req.file || null);

  res.status(201).json({
    success: true,
    message: 'Product created successfully.',
    data: product,
  });
}

export async function adminUpdateProduct(req, res) {
  const fields = validateUpdateProduct(req.body);
  const product = await updateProduct(req.params.id, fields, req.file || null);

  res.status(200).json({
    success: true,
    message: 'Product updated successfully.',
    data: product,
  });
}

export async function adminDeleteProduct(req, res) {
  const result = await softDeleteProduct(req.params.id);

  res.status(200).json({
    success: true,
    message: 'Product deactivated (soft deleted) successfully.',
    data: result,
  });
}

export async function adminSetAvailability(req, res) {
  const isAvailable = validateBooleanField(req.body?.isAvailable, 'isAvailable');
  const result = await setProductAvailability(req.params.id, isAvailable);

  res.status(200).json({
    success: true,
    message: `Product availability set to ${isAvailable}.`,
    data: result,
  });
}

export async function adminSetFeatured(req, res) {
  const isFeatured = validateBooleanField(req.body?.isFeatured, 'isFeatured');
  const result = await setProductFeatured(req.params.id, isFeatured);

  res.status(200).json({
    success: true,
    message: `Product featured status set to ${isFeatured}.`,
    data: result,
  });
}

