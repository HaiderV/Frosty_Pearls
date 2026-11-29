import { Router } from 'express';
import { requireAuth, requireActiveAdmin, requireAdmin } from '../middleware/auth.middleware.js';
import {
  listPublicAnnouncements,
  getPublicAnnouncement,
  listAdminAnnouncements,
  adminGetAnnouncement,
  adminCreateAnnouncement,
  adminUpdateAnnouncement,
  adminDeleteAnnouncement,
} from '../controllers/announcement.controller.js';

const router = Router();

const requireActiveAdminChain = [requireAuth, requireActiveAdmin, requireAdmin];

// ─── ADMIN routes — must be declared BEFORE the /:id wildcard ─────────
router.get('/admin', requireActiveAdminChain, listAdminAnnouncements);
router.get('/admin/:id', requireActiveAdminChain, adminGetAnnouncement);
router.post('/', requireActiveAdminChain, adminCreateAnnouncement);
router.patch('/:id', requireActiveAdminChain, adminUpdateAnnouncement);
router.delete('/:id', requireActiveAdminChain, adminDeleteAnnouncement);

// ─── PUBLIC routes ────────────────────────────────────────────────────
router.get('/', listPublicAnnouncements);
router.get('/:id', getPublicAnnouncement);

export default router;

