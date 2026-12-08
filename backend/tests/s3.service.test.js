import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { PutObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';

// Provide minimal required env vars before importing env-dependent modules
process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = 'postgresql://user:pass@localhost:5432/testdb';
process.env.FRONTEND_URL = 'https://frosty-pearls.vercel.app';
process.env.BETTER_AUTH_SECRET = 'test-secret-at-least-32-characters-long';
process.env.AWS_REGION = 'ap-south-1';
process.env.S3_BUCKET_NAME = 'frosty-pearls-media-53';
process.env.CLOUDFRONT_URL = 'https://d123test.cloudfront.net';

const {
  uploadImage,
  deleteImage,
  deleteImageByUrl,
  extractS3KeyFromUrl,
  isCloudinaryUrl,
  isValidS3Key,
} = await import('../src/services/s3.service.js');

// Minimal valid WebP header: "RIFF" + 4 bytes + "WEBP"
const VALID_WEBP_BUFFER = Buffer.from([
  0x52, 0x49, 0x46, 0x46,
  0x24, 0x00, 0x00, 0x00,
  0x57, 0x45, 0x42, 0x50,
  0x56, 0x50, 0x38, 0x20,
]);

// Minimal valid PNG header
const VALID_PNG_BUFFER = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
  0x00, 0x00, 0x00, 0x0d,
]);

function createMockS3Client() {
  const sentCommands = [];
  return {
    sentCommands,
    async send(command) {
      sentCommands.push(command);
      return {};
    },
  };
}

describe('s3.service', () => {
  it('uploads valid image privately to S3 and returns CloudFront URL', async () => {
    const mockClient = createMockS3Client();

    const result = await uploadImage(
      {
        buffer: VALID_WEBP_BUFFER,
        mimetype: 'image/webp',
        size: VALID_WEBP_BUFFER.length,
        originalname: 'Apricot Souffle.webp',
        folder: 'products',
      },
      { client: mockClient }
    );

    assert.equal(mockClient.sentCommands.length, 1);
    const cmd = mockClient.sentCommands[0];
    assert.ok(cmd instanceof PutObjectCommand);
    assert.equal(cmd.input.Bucket, 'frosty-pearls-media-53');
    assert.equal(cmd.input.ContentType, 'image/webp');
    assert.equal(cmd.input.ACL, undefined);
    assert.match(cmd.input.Key, /^products\/apricot-souffle-\d+-[a-f0-9]+\.webp$/);

    assert.equal(result.key, cmd.input.Key);
    assert.equal(result.publicId, cmd.input.Key);
    assert.equal(result.secureUrl, `https://d123test.cloudfront.net/${cmd.input.Key}`);
  });

  it('rejects spoofed MIME types that fail magic-byte validation', async () => {
    const mockClient = createMockS3Client();

    await assert.rejects(
      () =>
        uploadImage(
          {
            buffer: Buffer.from('<?php echo "hack"; ?>'),
            mimetype: 'image/png',
            size: 21,
            originalname: 'evil.png',
            folder: 'gallery',
          },
          { client: mockClient }
        ),
      { statusCode: 400 }
    );

    assert.equal(mockClient.sentCommands.length, 0);
  });

  it('deletes valid S3 keys via DeleteObjectCommand', async () => {
    const mockClient = createMockS3Client();

    const res = await deleteImage('gallery/my-photo-123.png', { client: mockClient });

    assert.equal(res.deleted, true);
    assert.equal(mockClient.sentCommands.length, 1);
    assert.ok(mockClient.sentCommands[0] instanceof DeleteObjectCommand);
    assert.equal(mockClient.sentCommands[0].input.Bucket, 'frosty-pearls-media-53');
    assert.equal(mockClient.sentCommands[0].input.Key, 'gallery/my-photo-123.png');
  });

  it('skips legacy Cloudinary public IDs without calling S3', async () => {
    const mockClient = createMockS3Client();

    const res = await deleteImage('frosty-pearls/products/legacy-item-123', {
      client: mockClient,
    });

    assert.equal(res.deleted, false);
    assert.equal(res.skipped, true);
    assert.equal(mockClient.sentCommands.length, 0);
  });

  it('extracts S3 key only from configured CloudFront URLs', () => {
    assert.equal(
      extractS3KeyFromUrl('https://d123test.cloudfront.net/announcements/sale-123.webp'),
      'announcements/sale-123.webp'
    );
    assert.equal(
      extractS3KeyFromUrl('https://res.cloudinary.com/demo/image/upload/v1/frosty-pearls/announcements/old.jpg'),
      null
    );
    assert.equal(
      extractS3KeyFromUrl('https://evil.example.com/announcements/sale-123.webp'),
      null
    );
    assert.equal(
      extractS3KeyFromUrl('https://d123test.cloudfront.net/announcements/../secret.txt'),
      null
    );
  });

  it('deleteImageByUrl deletes CloudFront announcement URLs and skips Cloudinary URLs', async () => {
    const mockClient = createMockS3Client();

    const cfRes = await deleteImageByUrl(
      'https://d123test.cloudfront.net/announcements/promo-123.png',
      { client: mockClient }
    );
    assert.equal(cfRes.deleted, true);
    assert.equal(mockClient.sentCommands.length, 1);
    assert.equal(mockClient.sentCommands[0].input.Key, 'announcements/promo-123.png');

    const cldRes = await deleteImageByUrl(
      'https://res.cloudinary.com/demo/image/upload/v1/frosty-pearls/announcements/old.png',
      { client: mockClient }
    );
    assert.equal(cldRes.deleted, false);
    assert.equal(cldRes.skipped, true);
    assert.equal(mockClient.sentCommands.length, 1);
  });

  it('detects Cloudinary URLs and valid S3 keys accurately', () => {
    assert.equal(isCloudinaryUrl('https://res.cloudinary.com/abc/image/upload/test.jpg'), true);
    assert.equal(isCloudinaryUrl('https://d123test.cloudfront.net/products/test.jpg'), false);
    assert.equal(isValidS3Key('categories/ice-cream-1.webp'), true);
    assert.equal(isValidS3Key('frosty-pearls/categories/ice-cream-1.webp'), false);
  });

  it('uploads PNG buffer to categories folder', async () => {
    const mockClient = createMockS3Client();
    const res = await uploadImage(
      {
        buffer: VALID_PNG_BUFFER,
        mimetype: 'image/png',
        size: VALID_PNG_BUFFER.length,
        originalname: 'cat.png',
        folder: 'categories',
      },
      { client: mockClient }
    );
    assert.match(res.key, /^categories\/cat-\d+-[a-f0-9]+\.png$/);
  });
});
