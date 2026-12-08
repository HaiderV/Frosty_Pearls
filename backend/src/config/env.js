import dotenv from 'dotenv';

dotenv.config();

const REQUIRED_ENV_VARS = ['DATABASE_URL', 'FRONTEND_URL', 'BETTER_AUTH_SECRET'];

const missingVars = REQUIRED_ENV_VARS.filter((key) => {
  const value = process.env[key];
  return !value || value.trim() === '';
});

if (missingVars.length > 0) {
  console.error(
    `[ENV ERROR] Missing required environment variable(s): ${missingVars.join(', ')}`
  );
  process.exit(1);
}

const authSecret = process.env.BETTER_AUTH_SECRET.trim();
if (authSecret.length < 32) {
  console.error(
    '[ENV ERROR] BETTER_AUTH_SECRET must be at least 32 characters long.'
  );
  process.exit(1);
}

const parsedPort = Number.parseInt(process.env.PORT || '5000', 10);
if (Number.isNaN(parsedPort) || parsedPort <= 0) {
  console.error('[ENV ERROR] PORT must be a valid positive number.');
  process.exit(1);
}

const ALLOWED_EMAIL_PROVIDERS = ['emailjs', 'resend'];
const rawEmailProvider = process.env.EMAIL_PROVIDER?.trim().toLowerCase() || 'emailjs';
if (!ALLOWED_EMAIL_PROVIDERS.includes(rawEmailProvider)) {
  console.error(
    `[ENV ERROR] EMAIL_PROVIDER must be one of: ${ALLOWED_EMAIL_PROVIDERS.join(', ')}`
  );
  process.exit(1);
}

const nodeEnv = process.env.NODE_ENV?.trim() || 'development';
const isProduction = nodeEnv === 'production';

const emailProviderVars =
  rawEmailProvider === 'emailjs'
    ? [
        'EMAILJS_SERVICE_ID',
        'EMAILJS_TEMPLATE_ID',
        'EMAILJS_PUBLIC_KEY',
        'EMAILJS_PRIVATE_KEY',
      ]
    : ['RESEND_API_KEY', 'EMAIL_FROM'];

if (isProduction) {
  const prodRequired = [
    ...emailProviderVars,
    'AWS_REGION',
    'S3_BUCKET_NAME',
    'CLOUDFRONT_URL',
  ];
  const missingProd = prodRequired.filter((key) => {
    const value = process.env[key];
    return !value || value.trim() === '';
  });

  if (missingProd.length > 0) {
    console.error(
      `[ENV ERROR] Missing required production environment variable(s): ${missingProd.join(', ')}`
    );
    process.exit(1);
  }
} else {
  const missingDevEmail = emailProviderVars.filter((key) => {
    const value = process.env[key];
    return !value || value.trim() === '';
  });

  if (missingDevEmail.length > 0) {
    console.warn(
      `[ENV WARN] Missing ${rawEmailProvider} variable(s): ${missingDevEmail.join(', ')}. Password-reset emails will fail until configured.`
    );
  }

  const missingDevS3 = ['S3_BUCKET_NAME', 'CLOUDFRONT_URL'].filter((key) => {
    const value = process.env[key];
    return !value || value.trim() === '';
  });

  if (missingDevS3.length > 0) {
    console.warn(
      `[ENV WARN] Missing S3/CloudFront variable(s): ${missingDevS3.join(', ')}. Image uploads will fail until configured.`
    );
  }
}

function parseTrustProxy(raw) {
  if (raw === undefined || raw === null || raw.trim() === '') {
    return false;
  }

  const val = raw.trim();
  const lower = val.toLowerCase();

  if (lower === 'false' || lower === '0') {
    return false;
  }

  if (lower === 'true') {
    console.error(
      '[ENV ERROR] TRUST_PROXY=true is not allowed because it trusts arbitrary forwarding headers. Use a numeric hop count (e.g. 1), "loopback", or explicit proxy IP/CIDR.'
    );
    process.exit(1);
  }

  if (/^\d+$/.test(val)) {
    const hops = Number.parseInt(val, 10);
    if (hops < 1 || hops > 10) {
      console.error('[ENV ERROR] TRUST_PROXY hop count must be between 1 and 10 (or 0/false to disable).');
      process.exit(1);
    }
    return hops;
  }

  if (['loopback', 'linklocal', 'uniquelocal'].includes(lower)) {
    return lower;
  }

  if (val.includes(',')) {
    return val.split(',').map((s) => s.trim()).filter(Boolean);
  }

  return val;
}

const trustProxy = parseTrustProxy(process.env.TRUST_PROXY);
const frontendUrl = process.env.FRONTEND_URL.trim().replace(/\/+$/, '');
const appUrl = (
  process.env.BETTER_AUTH_URL?.trim() ||
  process.env.APP_URL?.trim() ||
  `http://localhost:${parsedPort}`
).replace(/\/+$/, '');

const cloudfrontUrl = (process.env.CLOUDFRONT_URL?.trim() || '').replace(/\/+$/, '');
if (cloudfrontUrl) {
  try {
    const parsedCf = new URL(cloudfrontUrl);
    if (!['https:', 'http:'].includes(parsedCf.protocol)) {
      throw new Error('Invalid protocol');
    }
  } catch {
    console.error('[ENV ERROR] CLOUDFRONT_URL must be a valid http(s) URL.');
    process.exit(1);
  }
}

export const env = Object.freeze({
  port: parsedPort,
  nodeEnv,
  isProduction,
  trustProxy,
  frontendUrl,
  appUrl,
  databaseUrl: process.env.DATABASE_URL.trim(),
  aws: Object.freeze({
    region: process.env.AWS_REGION?.trim() || 'ap-south-1',
    s3BucketName: process.env.S3_BUCKET_NAME?.trim() || '',
    cloudfrontUrl,
  }),
  cloudinary: Object.freeze({
    cloudName: process.env.CLOUDINARY_CLOUD_NAME?.trim() || '',
    apiKey: process.env.CLOUDINARY_API_KEY?.trim() || '',
    apiSecret: process.env.CLOUDINARY_API_SECRET?.trim() || '',
  }),
  auth: Object.freeze({
    secret: authSecret,
    baseUrl: appUrl,
    resetPasswordRedirectUrl:
      process.env.RESET_PASSWORD_REDIRECT_URL?.trim() ||
      `${frontendUrl}/admin/reset-password`,
  }),
  email: Object.freeze({
    provider: rawEmailProvider,
    from: process.env.EMAIL_FROM?.trim() || 'Frosty Pearls',
    resendApiKey: process.env.RESEND_API_KEY?.trim() || '',
    emailjs: Object.freeze({
      serviceId: process.env.EMAILJS_SERVICE_ID?.trim() || '',
      templateId: process.env.EMAILJS_TEMPLATE_ID?.trim() || '',
      publicKey: process.env.EMAILJS_PUBLIC_KEY?.trim() || '',
      privateKey: process.env.EMAILJS_PRIVATE_KEY?.trim() || '',
    }),
  }),
});
