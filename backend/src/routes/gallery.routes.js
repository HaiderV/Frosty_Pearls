import { Router } from 'express';
import { requireAuth, requireActiveAdmin, requireAdmin } from '../middleware/auth.middleware.js';
import { optionalImageUpload } from '../middleware/optionalUpload.middleware.js';
import { publicApiLimiter } from '../middleware/rateLimiter.js';
import {
  listPublicGalleryImages,
  listAdminGalleryImages,
  adminGetGalleryImage,
  adminCreateGalleryImage,
  adminUpdateGalleryImage,
  adminDeleteGalleryImage,
} from '../controllers/gallery.controller.js';

const router = Router();

const requireActiveAdminChain = [requireAuth, requireActiveAdmin, requireAdmin];

// ─── ADMIN routes ─────────────────────────────────────────────────────
router.get('/admin', requireActiveAdminChain, listAdminGalleryImages);
router.get('/admin/:id', requireActiveAdminChain, adminGetGalleryImage);
router.post('/', requireActiveAdminChain, optionalImageUpload, adminCreateGalleryImage);
router.patch('/:id', requireActiveAdminChain, optionalImageUpload, adminUpdateGalleryImage);
router.delete('/:id', requireActiveAdminChain, adminDeleteGalleryImage);

// ─── PUBLIC routes ────────────────────────────────────────────────────
router.get('/', publicApiLimiter, listPublicGalleryImages);

export default router;

