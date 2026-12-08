import crypto from 'node:crypto';
import path from 'node:path';
import {
  S3Client,
  PutObjectCommand,
  DeleteObjectCommand,
  HeadBucketCommand,
} from '@aws-sdk/client-s3';
import { env } from '../config/env.js';
import { validateImageMagicBytes } from '../utils/imageMagic.js';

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

const MIME_TO_EXT = Object.freeze({
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
});

let defaultS3Client = null;

/**
 * Returns a shared S3Client configured with the AWS SDK default credential provider chain
 * (uses the attached EC2 IAM role in production without static keys).
 */
export function getS3Client() {
  if (!defaultS3Client) {
    defaultS3Client = new S3Client({ region: env.aws.region });
  }
  return defaultS3Client;
}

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

/**
 * Checks whether an S3 object key belongs to one of the allowed application folders
 * and contains no path traversal segments.
 */
export function isValidS3Key(key) {
  if (typeof key !== 'string') return false;
  const trimmed = key.trim();
  if (!trimmed || trimmed.includes('..') || trimmed.startsWith('/')) return false;
  return ALLOWED_FOLDERS.some((folder) => trimmed.startsWith(`${folder}/`) && trimmed.length > folder.length + 1);
}

/**
 * Checks whether a URL points to a Cloudinary-hosted asset.
 */
export function isCloudinaryUrl(url) {
  if (typeof url !== 'string' || !url.trim()) return false;
  try {
    const parsed = new URL(url.trim());
    return parsed.hostname === 'res.cloudinary.com' || parsed.hostname.endsWith('.cloudinary.com');
  } catch {
    return false;
  }
}

/**
 * Extracts the S3 object key from a CloudFront image URL.
 * Returns null for Cloudinary URLs, empty values, or any URL outside the configured CloudFront origin.
 */
export function extractS3KeyFromUrl(imageUrl, cloudfrontUrl = env.aws.cloudfrontUrl) {
  if (typeof imageUrl !== 'string' || !imageUrl.trim()) return null;
  if (typeof cloudfrontUrl !== 'string' || !cloudfrontUrl.trim()) return null;
  if (isCloudinaryUrl(imageUrl)) return null;

  try {
    const parsedImage = new URL(imageUrl.trim());
    const parsedCdn = new URL(cloudfrontUrl.trim());

    if (parsedImage.origin !== parsedCdn.origin) {
      return null;
    }

    const cdnBasePath = parsedCdn.pathname.replace(/\/+$/, '');
    let keyPath = parsedImage.pathname;

    if (cdnBasePath && keyPath.startsWith(cdnBasePath)) {
      keyPath = keyPath.slice(cdnBasePath.length);
    }

    const decodedKey = decodeURIComponent(keyPath).replace(/^\/+/, '');
    return isValidS3Key(decodedKey) ? decodedKey : null;
  } catch {
    return null;
  }
}

function assertS3Configured(bucketName, cloudfrontUrl) {
  if (!bucketName) {
    throw createHttpError('S3_BUCKET_NAME is not configured.', 500);
  }
  if (!cloudfrontUrl) {
    throw createHttpError('CLOUDFRONT_URL is not configured.', 500);
  }
}

/**
 * Validates an image buffer and uploads it privately to S3, returning its CloudFront URL and S3 key.
 */
export async function uploadImage(
  { buffer, mimetype, size, originalname, folder = 'gallery' },
  {
    client = getS3Client(),
    bucketName = env.aws.s3BucketName,
    cloudfrontUrl = env.aws.cloudfrontUrl,
  } = {}
) {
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

  assertS3Configured(bucketName, cloudfrontUrl);

  const ext = MIME_TO_EXT[mimetype];
  const key = `${folder}/${buildUniqueSlug(originalname)}${ext}`;
  const normalizedCdnUrl = cloudfrontUrl.replace(/\/+$/, '');

  try {
    await client.send(
      new PutObjectCommand({
        Bucket: bucketName,
        Key: key,
        Body: buffer,
        ContentType: mimetype,
        CacheControl: 'public, max-age=31536000, immutable',
      })
    );

    return {
      secureUrl: `${normalizedCdnUrl}/${key}`,
      publicId: key,
      key,
      bytes: fileSize,
      contentType: mimetype,
      assetFolder: folder,
    };
  } catch (error) {
    if (error.statusCode) throw error;
    console.error('[S3] Image upload failed:', error.message);
    throw createHttpError('Failed to upload image.', 502);
  }
}

/**
 * Deletes an S3 object by key.
 * Legacy Cloudinary public IDs (e.g. "frosty-pearls/...") are safely skipped without calling S3.
 */
export async function deleteImage(
  keyOrPublicId,
  {
    client = getS3Client(),
    bucketName = env.aws.s3BucketName,
  } = {}
) {
  if (typeof keyOrPublicId !== 'string' || keyOrPublicId.trim() === '') {
    throw createHttpError('A valid S3 object key is required.', 400);
  }

  const trimmedKey = keyOrPublicId.trim();

  if (trimmedKey.includes('..')) {
    throw createHttpError('Invalid S3 object key.', 400);
  }

  // Legacy Cloudinary public IDs start with "frosty-pearls/..." and must not be sent to S3
  if (!isValidS3Key(trimmedKey)) {
    return {
      deleted: false,
      skipped: true,
      reason: 'non-s3-key',
      publicId: trimmedKey,
    };
  }

  if (!bucketName) {
    throw createHttpError('S3_BUCKET_NAME is not configured.', 500);
  }

  try {
    await client.send(
      new DeleteObjectCommand({
        Bucket: bucketName,
        Key: trimmedKey,
      })
    );

    return {
      deleted: true,
      result: 'ok',
      publicId: trimmedKey,
      key: trimmedKey,
    };
  } catch (error) {
    if (error.statusCode) throw error;
    console.error('[S3] Image deletion failed:', error.message);
    throw createHttpError('Failed to delete image.', 502);
  }
}

/**
 * Deletes an S3 object if the provided URL belongs to the configured CloudFront distribution.
 * Safely skips Cloudinary URLs, null/empty values, and external URLs.
 */
export async function deleteImageByUrl(
  imageUrl,
  {
    client = getS3Client(),
    bucketName = env.aws.s3BucketName,
    cloudfrontUrl = env.aws.cloudfrontUrl,
  } = {}
) {
  const key = extractS3KeyFromUrl(imageUrl, cloudfrontUrl);
  if (!key) {
    return {
      deleted: false,
      skipped: true,
      reason: 'non-cloudfront-url',
    };
  }

  return deleteImage(key, { client, bucketName });
}

/**
 * Checks S3 bucket connectivity using HeadBucketCommand.
 */
export async function checkS3Health({
  client = getS3Client(),
  bucketName = env.aws.s3BucketName,
} = {}) {
  if (!bucketName) {
    throw createHttpError('S3_BUCKET_NAME is not configured.', 500);
  }
  await client.send(new HeadBucketCommand({ Bucket: bucketName }));
  return { connected: true, bucket: bucketName, region: env.aws.region };
}
