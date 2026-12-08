import crypto from 'node:crypto';
import path from 'node:path';
import cloudinary from '../config/cloudinary.js';
import { validateImageMagicBytes } from '../utils/imageMagic.js';

export const CLOUDINARY_ROOT_FOLDER = 'frosty-pearls';
export const ALLOWED_FOLDERS = Object.freeze([
  'products',
  'categories',
  'gallery',
  'announcements',
]);
export const ALLOWED_IMAGE_MIME_TYPES = Object.freeze([
  'image/jpeg',
  'image/png',
  'image/webp',
]);
export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

function createHttpError(message, statusCode) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

function buildUniqueSlug(originalname = 'image') {
  const baseName = path.basename(originalname, path.extname(originalname));
  const sanitized = baseName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);

  const uniqueSuffix = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
  return `${sanitized || 'image'}-${uniqueSuffix}`;
}

export async function uploadImage({
  buffer,
  mimetype,
  size,
  originalname,
  folder = 'gallery',
}) {
  if (!ALLOWED_FOLDERS.includes(folder)) {
    throw createHttpError(
      `Invalid upload folder. Allowed folders: ${ALLOWED_FOLDERS.join(', ')}`,
      400
    );
  }

  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    throw createHttpError('Image file is required and cannot be empty.', 400);
  }

  if (!ALLOWED_IMAGE_MIME_TYPES.includes(mimetype)) {
    throw createHttpError(
      'Invalid file type. Only JPEG, PNG, and WebP images are allowed.',
      400
    );
  }

  // Magic-byte check: verify actual file content matches the declared MIME type.
  // Prevents MIME-spoofing attacks (e.g. a PHP script uploaded as image/png).
  if (!validateImageMagicBytes(buffer, mimetype)) {
    throw createHttpError(
      'File content does not match a supported image format.',
      400
    );
  }

  const fileSize = size ?? buffer.length;
  if (fileSize > MAX_IMAGE_SIZE_BYTES) {
    throw createHttpError('Image file size exceeds the 5 MB limit.', 400);
  }

  const assetFolder = `${CLOUDINARY_ROOT_FOLDER}/${folder}`;
  const publicId = `${assetFolder}/${buildUniqueSlug(originalname)}`;

  try {
    const result = await new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          resource_type: 'image',
          public_id: publicId,
          asset_folder: assetFolder,
          overwrite: false,
        },
        (error, uploadResult) => {
          if (error) reject(error);
          else resolve(uploadResult);
        }
      );

      uploadStream.end(buffer);
    });

    return {
      secureUrl: result.secure_url,
      publicId: result.public_id,
      width: result.width,
      height: result.height,
      format: result.format,
      bytes: result.bytes,
      assetFolder: result.asset_folder || assetFolder,
    };
  } catch (error) {
    console.error('[CLOUDINARY] Image upload failed:', error.message);
    throw createHttpError('Failed to upload image.', 502);
  }
}

export async function deleteImage(publicId) {
  if (typeof publicId !== 'string' || publicId.trim() === '') {
    throw createHttpError('A valid Cloudinary public ID is required.', 400);
  }

  const trimmedId = publicId.trim();

  // Enforce project namespace to prevent arbitrary asset deletion
  if (trimmedId.includes('..') || !trimmedId.startsWith(`${CLOUDINARY_ROOT_FOLDER}/`)) {
    throw createHttpError(
      `Invalid public ID. Must belong to ${CLOUDINARY_ROOT_FOLDER}/`,
      400
    );
  }

  try {
    const result = await cloudinary.uploader.destroy(trimmedId, {
      resource_type: 'image',
      invalidate: true,
    });

    if (result?.result === 'not found') {
      return {
        deleted: false,
        result: 'not found',
        publicId: trimmedId,
      };
    }

    if (result?.result === 'ok') {
      return {
        deleted: true,
        result: 'ok',
        publicId: trimmedId,
      };
    }

    throw new Error(`Unexpected Cloudinary destroy result: ${result?.result || 'unknown'}`);
  } catch (error) {
    if (error.statusCode) throw error;
    console.error('[CLOUDINARY] Image deletion failed:', error.message);
    throw createHttpError('Failed to delete image.', 502);
  }
}

export function extractCloudinaryPublicId(imageUrl) {
  if (typeof imageUrl !== 'string' || !imageUrl.trim()) return null;

  try {
    const parsed = new URL(imageUrl.trim());
    if (
      parsed.hostname !== 'res.cloudinary.com' &&
      !parsed.hostname.endsWith('.cloudinary.com')
    ) {
      return null;
    }

    const uploadMarker = '/upload/';
    const uploadIdx = parsed.pathname.indexOf(uploadMarker);
    if (uploadIdx === -1) return null;

    let assetPath = parsed.pathname.slice(uploadIdx + uploadMarker.length);
    assetPath = assetPath.replace(/^v\d+\//, '');
    assetPath = decodeURIComponent(assetPath).replace(/\.[^/.]+$/, '');

    if (
      !assetPath ||
      assetPath.includes('..') ||
      !assetPath.startsWith(`${CLOUDINARY_ROOT_FOLDER}/`)
    ) {
      return null;
    }

    return assetPath;
  } catch {
    return null;
  }
}

export async function deleteImageByUrl(imageUrl) {
  const publicId = extractCloudinaryPublicId(imageUrl);
  if (!publicId) {
    return { deleted: false, skipped: true };
  }
  return deleteImage(publicId);
}

