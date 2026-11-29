import { v2 as cloudinary } from 'cloudinary';
import { env } from './env.js';

const missingCloudinaryVars = [];
if (!env.cloudinary.cloudName) missingCloudinaryVars.push('CLOUDINARY_CLOUD_NAME');
if (!env.cloudinary.apiKey) missingCloudinaryVars.push('CLOUDINARY_API_KEY');
if (!env.cloudinary.apiSecret) missingCloudinaryVars.push('CLOUDINARY_API_SECRET');

if (missingCloudinaryVars.length > 0) {
  throw new Error(
    `[CLOUDINARY ERROR] Missing required environment variable(s): ${missingCloudinaryVars.join(', ')}`
  );
}

cloudinary.config({
  cloud_name: env.cloudinary.cloudName,
  api_key: env.cloudinary.apiKey,
  api_secret: env.cloudinary.apiSecret,
  secure: true,
});

export { cloudinary };
export default cloudinary;

