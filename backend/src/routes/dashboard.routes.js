import { Router } from 'express';
import { requireAuth, requireActiveAdmin, requireAdmin } from '../middleware/auth.middleware.js';
import { fetchDashboardStats } from '../controllers/dashboard.controller.js';

const router = Router();

const requireActiveAdminChain = [requireAuth, requireActiveAdmin, requireAdmin];

router.get('/stats', requireActiveAdminChain, fetchDashboardStats);

export default router;

