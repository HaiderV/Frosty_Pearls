import { Router } from 'express';
import {
  getHealth,
  getDbHealth,
  getStorageHealth,
  getCloudinaryHealth,
} from '../controllers/health.controller.js';
import { publicApiLimiter } from '../middleware/rateLimiter.js';

const router = Router();

router.get('/', publicApiLimiter, getHealth);
router.get('/db', publicApiLimiter, getDbHealth);
router.get('/storage', publicApiLimiter, getStorageHealth);
router.get('/cloudinary', publicApiLimiter, getCloudinaryHealth);

export default router;

