import multer from 'multer';
import {
  ALLOWED_IMAGE_MIME_TYPES,
  MAX_IMAGE_SIZE_BYTES,
} from '../services/cloudinary.service.js';

const storage = multer.memoryStorage();

const upload = multer({
  storage,
  limits: {
    fileSize: MAX_IMAGE_SIZE_BYTES,
    files: 1,
  },
  fileFilter: (req, file, cb) => {
    if (!ALLOWED_IMAGE_MIME_TYPES.includes(file.mimetype)) {
      const err = new Error(
        'Invalid file type. Only JPEG, PNG, and WebP images are allowed.'
      );
      err.statusCode = 400;
      return cb(err);
    }
    cb(null, true);
  },
});

const handleSingleUpload = upload.single('image');

export function uploadSingleImage(req, res, next) {
  handleSingleUpload(req, res, (err) => {
    if (err) {
      if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          err.message = 'Image file size exceeds the 5 MB limit.';
        }
        err.statusCode = 400;
      } else if (!err.statusCode) {
        err.statusCode = 400;
      }
      return next(err);
    }

    if (!req.file) {
      const missingErr = new Error(
        "Image file is required under form field 'image'."
      );
      missingErr.statusCode = 400;
      return next(missingErr);
    }

    next();
  });
}

