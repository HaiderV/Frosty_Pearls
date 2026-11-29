import {
  getPublicCategories,
  getPublicCategoryByIdentifier,
  getAdminCategories,
  getAdminCategoryById,
  createCategory,
  updateCategory,
  softDeleteCategory,
} from '../services/category.service.js';

import {
  parseAdminListQuery,
  validateCreateCategory,
  validateUpdateCategory,
} from '../utils/category.validation.js';

function paginate(total, page, limit) {
  return {
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit),
  };
}

// ─── PUBLIC ───────────────────────────────────────────────────────────

export async function listPublicCategories(req, res) {
  const categories = await getPublicCategories();

  res.status(200).json({
    success: true,
    message: 'Categories fetched successfully.',
    data: categories,
  });
}

export async function getPublicCategory(req, res) {
  const { identifier } = req.params;
  const category = await getPublicCategoryByIdentifier(identifier);

  if (!category) {
    return res.status(404).json({ success: false, message: 'Category not found.' });
  }

  res.status(200).json({ success: true, data: category });
}

// ─── ADMIN ────────────────────────────────────────────────────────────

export async function listAdminCategories(req, res) {
  const filters = parseAdminListQuery(req.query);
  const { total, categories } = await getAdminCategories(filters);

  res.status(200).json({
    success: true,
    message: 'Categories fetched successfully.',
    data: categories,
    pagination: paginate(total, filters.page, filters.limit),
  });
}

export async function adminGetCategory(req, res) {
  const category = await getAdminCategoryById(req.params.id);
  if (!category) {
    return res.status(404).json({ success: false, message: 'Category not found.' });
  }
  res.status(200).json({ success: true, data: category });
}

export async function adminCreateCategory(req, res) {
  const fields = validateCreateCategory(req.body || {});
  const category = await createCategory(fields, req.file || null);

  res.status(201).json({
    success: true,
    message: 'Category created successfully.',
    data: category,
  });
}

export async function adminUpdateCategory(req, res) {
  const fields = validateUpdateCategory(req.body || {}, { hasFile: Boolean(req.file) });
  const category = await updateCategory(req.params.id, fields, req.file || null);

  res.status(200).json({
    success: true,
    message: 'Category updated successfully.',
    data: category,
  });
}

export async function adminDeleteCategory(req, res) {
  const result = await softDeleteCategory(req.params.id);

  res.status(200).json({
    success: true,
    message: 'Category deactivated (soft deleted) successfully.',
    data: result,
  });
}

