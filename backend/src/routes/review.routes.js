import { Router } from 'express';
import { requireAuth, requireActiveAdmin, requireAdmin } from '../middleware/auth.middleware.js';
import {
  listPublicReviews,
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
router.post('/', requireActiveAdminChain, adminCreateReview);
router.patch('/:id', requireActiveAdminChain, adminUpdateReview);
router.delete('/:id', requireActiveAdminChain, adminDeleteReview);

// ─── PUBLIC routes ────────────────────────────────────────────────────
router.get('/', listPublicReviews);

export default router;

