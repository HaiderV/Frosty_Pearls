const CLOUDINARY_UPLOAD_PATH = /^https?:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\//;

export function getOptimizedCloudinaryImageUrl(url, width = 900) {
  if (typeof url !== 'string' || !CLOUDINARY_UPLOAD_PATH.test(url)) return url;

  const safeWidth = Math.min(2400, Math.max(100, Math.round(Number(width) || 900)));
  return url.replace(
    '/image/upload/',
    `/image/upload/f_auto,q_auto:good,c_limit,w_${safeWidth}/`
  );
}
