import { Router } from 'express';
import { requireAuth, requireActiveAdmin, requireAdmin } from '../middleware/auth.middleware.js';
import { publicApiLimiter, publicReviewSubmissionLimiter } from '../middleware/rateLimiter.js';
import {
  listPublicReviews,
  createPublicReview,
  listAdminReviews,
  adminGetReview,
  adminCreateReview,
  adminUpdateReview,
  adminDeleteReview,
} from '../controllers/review.controller.js';

const router = Router();

const requireActiveAdminChain = [requireAuth, requireActiveAdmin, requireAdmin];

// ─── ADMIN routes ─────────────────────────────────────────────────────
router.get('/admin', requireActiveAdminChain, listAdminReviews);
router.get('/admin/:id', requireActiveAdminChain, adminGetReview);
router.post('/admin', requireActiveAdminChain, adminCreateReview);
router.patch('/:id', requireActiveAdminChain, adminUpdateReview);
router.delete('/:id', requireActiveAdminChain, adminDeleteReview);

// ─── PUBLIC routes ────────────────────────────────────────────────────
router.get('/', publicApiLimiter, listPublicReviews);
router.post('/', publicReviewSubmissionLimiter, createPublicReview);

export default router;

