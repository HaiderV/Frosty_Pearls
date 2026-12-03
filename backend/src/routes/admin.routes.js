import { Router } from 'express';
import {
  requireAuth,
  requireActiveAdmin,
  requireAdmin,
  requireOwner,
} from '../middleware/auth.middleware.js';
import {
  getMyAdminProfile,
  getAllAdmins,
  createAdmin,
  setAdminStatus,
  deleteAdmin,
  deactivateMyAccount,
} from '../controllers/admin.controller.js';

const router = Router();

// All /api/admin routes require an authenticated, active admin or owner
router.use(requireAuth, requireActiveAdmin, requireAdmin);

router.get('/me', getMyAdminProfile);
router.post('/me/deactivate', deactivateMyAccount);
router.get('/accounts', getAllAdmins);
router.post('/accounts', requireOwner, createAdmin);
router.patch('/accounts/:id/status', requireOwner, setAdminStatus);
router.delete('/accounts/:id', requireOwner, deleteAdmin);

export default router;
