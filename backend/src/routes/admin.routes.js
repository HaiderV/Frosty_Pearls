import { Router } from 'express';
import {
  requireAuth,
  requireActiveAdmin,
  requireAdmin,
} from '../middleware/auth.middleware.js';
import {
  getMyAdminProfile,
  getAllAdmins,
  createAdmin,
  setAdminStatus,
} from '../controllers/admin.controller.js';

const router = Router();

// All /api/admin routes require an authenticated, active admin
router.use(requireAuth, requireActiveAdmin, requireAdmin);

router.get('/me', getMyAdminProfile);
router.get('/accounts', getAllAdmins);
router.post('/accounts', createAdmin);
router.patch('/accounts/:id/status', setAdminStatus);

export default router;
