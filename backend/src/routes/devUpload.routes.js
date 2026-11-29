import { Router } from 'express';
import { uploadSingleImage } from '../middleware/upload.middleware.js';
import { uploadImage } from '../services/cloudinary.service.js';

const router = Router();

// Temporary development-only endpoint for testing Cloudinary uploads
router.post('/', uploadSingleImage, async (req, res) => {
  const uploaded = await uploadImage({
    buffer: req.file.buffer,
    mimetype: req.file.mimetype,
    size: req.file.size,
    originalname: req.file.originalname,
    folder: 'gallery',
  });

  res.status(201).json({
    success: true,
    message: 'Test image uploaded successfully',
    data: uploaded,
  });
});

export default router;

