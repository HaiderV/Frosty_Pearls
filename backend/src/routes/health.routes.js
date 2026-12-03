import { Router } from 'express';
import {
  getHealth,
  getDbHealth,
  getCloudinaryHealth,
} from '../controllers/health.controller.js';

const router = Router();

router.get('/', getHealth);
router.get('/db', getDbHealth);
router.get('/cloudinary', getCloudinaryHealth);

export default router;

