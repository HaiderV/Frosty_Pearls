import { Router } from 'express';
import { requireAuth, requireActiveAdmin, requireAdmin } from '../middleware/auth.middleware.js';
import {
  fetchPublicSettings,
  fetchAdminSettings,
  adminUpdateSettings,
} from '../controllers/settings.controller.js';

const router = Router();

const requireActiveAdminChain = [requireAuth, requireActiveAdmin, requireAdmin];

// ─── ADMIN routes ─────────────────────────────────────────────────────
router.get('/admin', requireActiveAdminChain, fetchAdminSettings);
router.patch('/admin', requireActiveAdminChain, adminUpdateSettings);

// ─── PUBLIC route ─────────────────────────────────────────────────────
router.get('/', fetchPublicSettings);

export default router;

