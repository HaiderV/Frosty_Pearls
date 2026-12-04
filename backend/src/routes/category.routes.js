import { Router } from 'express';
import { requireAuth, requireActiveAdmin, requireAdmin } from '../middleware/auth.middleware.js';
import { optionalImageUpload } from '../middleware/optionalUpload.middleware.js';
import { publicApiLimiter } from '../middleware/rateLimiter.js';
import {
  listPublicCategories,
  getPublicCategory,
  listAdminCategories,
  adminGetCategory,
  adminCreateCategory,
  adminUpdateCategory,
  adminDeleteCategory,
} from '../controllers/category.controller.js';

const router = Router();

const requireActiveAdminChain = [requireAuth, requireActiveAdmin, requireAdmin];

// ─── ADMIN routes — must be declared BEFORE the /:identifier wildcard ─
router.get('/admin', requireActiveAdminChain, listAdminCategories);
router.get('/admin/:id', requireActiveAdminChain, adminGetCategory);
router.post('/', requireActiveAdminChain, optionalImageUpload, adminCreateCategory);
router.patch('/:id', requireActiveAdminChain, optionalImageUpload, adminUpdateCategory);
router.delete('/:id', requireActiveAdminChain, adminDeleteCategory);

// ─── PUBLIC routes ────────────────────────────────────────────────────
router.get('/', publicApiLimiter, listPublicCategories);
router.get('/:identifier', publicApiLimiter, getPublicCategory);

export default router;

