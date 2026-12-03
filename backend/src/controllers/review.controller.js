import {
  getPublicReviews,
  getAdminReviews,
  getAdminReviewById,
  createReview,
  updateReview,
  deleteReview,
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

export async function createPublicReview(req, res) {
  const fields = validateCreateReview({
    customer_name: req.body?.customer_name,
    review_text: req.body?.review_text,
    rating: req.body?.rating,
    source: 'manual',
    external_review_id: null,
    is_published: true,
    is_featured: false,
    sort_order: 0,
  });
  const review = await createReview(fields);

  res.status(201).json({
    success: true,
    message: 'Review submitted and published successfully.',
    data: review,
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
  const result = await deleteReview(req.params.id);

  res.status(200).json({
    success: true,
    message: 'Review deleted successfully.',
    data: result,
  });
}

