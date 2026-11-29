import {
  getPublicGalleryImages,
  getAdminGalleryImages,
  getAdminGalleryImageById,
  createGalleryImage,
  updateGalleryImage,
  softDeleteGalleryImage,
} from '../services/gallery.service.js';

import {
  parsePublicListQuery,
  parseAdminListQuery,
  validateCreateGalleryImage,
  validateUpdateGalleryImage,
} from '../utils/gallery.validation.js';

function paginate(total, page, limit) {
  return {
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit),
  };
}

// ─── PUBLIC ───────────────────────────────────────────────────────────

export async function listPublicGalleryImages(req, res) {
  const filters = parsePublicListQuery(req.query);
  const { total, images } = await getPublicGalleryImages(filters);

  res.status(200).json({
    success: true,
    message: 'Gallery images fetched successfully.',
    data: images,
    pagination: paginate(total, filters.page, filters.limit),
  });
}

// ─── ADMIN ────────────────────────────────────────────────────────────

export async function listAdminGalleryImages(req, res) {
  const filters = parseAdminListQuery(req.query);
  const { total, images } = await getAdminGalleryImages(filters);

  res.status(200).json({
    success: true,
    message: 'Gallery images fetched successfully.',
    data: images,
    pagination: paginate(total, filters.page, filters.limit),
  });
}

export async function adminGetGalleryImage(req, res) {
  const image = await getAdminGalleryImageById(req.params.id);
  if (!image) {
    return res.status(404).json({ success: false, message: 'Gallery image not found.' });
  }
  res.status(200).json({ success: true, data: image });
}

export async function adminCreateGalleryImage(req, res) {
  const fields = validateCreateGalleryImage(req.body || {});
  const image = await createGalleryImage(fields, req.file || null);

  res.status(201).json({
    success: true,
    message: 'Gallery image uploaded successfully.',
    data: image,
  });
}

export async function adminUpdateGalleryImage(req, res) {
  const fields = validateUpdateGalleryImage(req.body || {}, { hasFile: Boolean(req.file) });
  const image = await updateGalleryImage(req.params.id, fields, req.file || null);

  res.status(200).json({
    success: true,
    message: 'Gallery image updated successfully.',
    data: image,
  });
}

export async function adminDeleteGalleryImage(req, res) {
  const result = await softDeleteGalleryImage(req.params.id);

  res.status(200).json({
    success: true,
    message: 'Gallery image deactivated (soft deleted) successfully.',
    data: result,
  });
}

