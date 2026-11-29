import {
  getPublicReviews,
  getAdminReviews,
  getAdminReviewById,
  createReview,
  updateReview,
  softDeleteReview,
} from '../services/review.service.js';

import {
  parsePublicListQuery,
  parseAdminListQuery,
  validateCreateReview,
  validateUpdateReview,
} from '../utils/review.validation.js';

function paginate(total, page, limit) {
  return {
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit),
  };
}

// ─── PUBLIC ───────────────────────────────────────────────────────────

export async function listPublicReviews(req, res) {
  const filters = parsePublicListQuery(req.query);
  const { total, reviews } = await getPublicReviews(filters);

  res.status(200).json({
    success: true,
    message: 'Reviews fetched successfully.',
    data: reviews,
    pagination: paginate(total, filters.page, filters.limit),
  });
}

// ─── ADMIN ────────────────────────────────────────────────────────────

export async function listAdminReviews(req, res) {
  const filters = parseAdminListQuery(req.query);
  const { total, reviews } = await getAdminReviews(filters);

  res.status(200).json({
    success: true,
    message: 'Reviews fetched successfully.',
    data: reviews,
    pagination: paginate(total, filters.page, filters.limit),
  });
}

export async function adminGetReview(req, res) {
  const review = await getAdminReviewById(req.params.id);
  if (!review) {
    return res.status(404).json({ success: false, message: 'Review not found.' });
  }
  res.status(200).json({ success: true, data: review });
}

export async function adminCreateReview(req, res) {
  const fields = validateCreateReview(req.body);
  const review = await createReview(fields);

  res.status(201).json({
    success: true,
    message: 'Review created successfully.',
    data: review,
  });
}

export async function adminUpdateReview(req, res) {
  const fields = validateUpdateReview(req.body);
  const review = await updateReview(req.params.id, fields);

  res.status(200).json({
    success: true,
    message: 'Review updated successfully.',
    data: review,
  });
}

export async function adminDeleteReview(req, res) {
  const result = await softDeleteReview(req.params.id);

  res.status(200).json({
    success: true,
    message: 'Review unpublished (soft deleted) successfully.',
    data: result,
  });
}

