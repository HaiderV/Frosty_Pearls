import { Router } from 'express';
import { requireAuth, requireActiveAdmin, requireAdmin } from '../middleware/auth.middleware.js';
import { optionalImageUpload } from '../middleware/optionalUpload.middleware.js';
import { publicApiLimiter } from '../middleware/rateLimiter.js';
import {
  listPublicProducts,
  getPublicProduct,
  listAdminProducts,
  adminGetProduct,
  adminCreateProduct,
  adminUpdateProduct,
  adminDeleteProduct,
  adminSetAvailability,
  adminSetFeatured,
} from '../controllers/product.controller.js';

const router = Router();

const requireActiveAdminChain = [requireAuth, requireActiveAdmin, requireAdmin];

// ─── ADMIN routes — must be declared BEFORE the /:identifier wildcard ─
router.get('/admin', requireActiveAdminChain, listAdminProducts);
router.get('/admin/:id', requireActiveAdminChain, adminGetProduct);
router.post('/', requireActiveAdminChain, optionalImageUpload, adminCreateProduct);
router.patch('/:id', requireActiveAdminChain, optionalImageUpload, adminUpdateProduct);
router.delete('/:id', requireActiveAdminChain, adminDeleteProduct);
router.patch('/:id/availability', requireActiveAdminChain, adminSetAvailability);
router.patch('/:id/featured', requireActiveAdminChain, adminSetFeatured);

// ─── PUBLIC routes ────────────────────────────────────────────────────
router.get('/', publicApiLimiter, listPublicProducts);
router.get('/:identifier', publicApiLimiter, getPublicProduct);

export default router;

