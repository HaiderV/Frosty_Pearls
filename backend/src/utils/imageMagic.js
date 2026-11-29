/**
 * Magic-byte (file signature) validation for uploaded images.
 *
 * Validates that a buffer's leading bytes match the actual file format,
 * preventing MIME-type spoofing attacks where a non-image file is uploaded
 * with an image MIME type.
 *
 * Supported formats: JPEG, PNG, WebP
 */

/**
 * Check whether `buffer` starts with the given sequence of byte values.
 * @param {Buffer} buffer
 * @param {number[]} bytes
 * @returns {boolean}
 */
function startsWith(buffer, bytes) {
  if (buffer.length < bytes.length) return false;
  for (let i = 0; i < bytes.length; i++) {
    if (buffer[i] !== bytes[i]) return false;
  }
  return true;
}

/**
 * Detect whether a buffer contains a valid JPEG image.
 * JPEG signature: FF D8 FF
 * @param {Buffer} buf
 * @returns {boolean}
 */
function isJpeg(buf) {
  return startsWith(buf, [0xff, 0xd8, 0xff]);
}

/**
 * Detect whether a buffer contains a valid PNG image.
 * PNG signature: 89 50 4E 47 0D 0A 1A 0A
 * @param {Buffer} buf
 * @returns {boolean}
 */
function isPng(buf) {
  return startsWith(buf, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
}

/**
 * Detect whether a buffer contains a valid WebP image.
 * WebP signature: bytes 0–3 = "RIFF", bytes 8–11 = "WEBP"
 * @param {Buffer} buf
 * @returns {boolean}
 */
function isWebp(buf) {
  if (buf.length < 12) return false;
  const riff = buf.slice(0, 4).toString('ascii');
  const webp = buf.slice(8, 12).toString('ascii');
  return riff === 'RIFF' && webp === 'WEBP';
}

/**
 * Validate that a buffer's magic bytes match the declared MIME type.
 *
 * Returns `true` if:
 * - `mimetype` is `image/jpeg` and the buffer has a JPEG signature.
 * - `mimetype` is `image/png` and the buffer has a PNG signature.
 * - `mimetype` is `image/webp` and the buffer has a WebP signature.
 *
 * Returns `false` otherwise (mismatch or unrecognised MIME type).
 *
 * @param {Buffer} buffer  - Raw file bytes.
 * @param {string} mimetype - Declared MIME type (e.g. 'image/jpeg').
 * @returns {boolean}
 */
export function validateImageMagicBytes(buffer, mimetype) {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) return false;

  switch (mimetype) {
    case 'image/jpeg':
      return isJpeg(buffer);
    case 'image/png':
      return isPng(buffer);
    case 'image/webp':
      return isWebp(buffer);
    default:
      return false;
  }
}

