import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { toNodeHandler } from 'better-auth/node';
import { env } from './config/env.js';
import { auth } from './config/auth.js';
import { requestLogger } from './middleware/requestLogger.js';
import { apiLimiter, authSensitiveLimiter } from './middleware/rateLimiter.js';
import { notFoundHandler } from './middleware/notFound.js';
import { errorHandler } from './middleware/errorHandler.js';
import healthRoutes from './routes/health.routes.js';
import adminRoutes from './routes/admin.routes.js';
import productRoutes from './routes/product.routes.js';
import categoryRoutes from './routes/category.routes.js';
import announcementRoutes from './routes/announcement.routes.js';
import galleryRoutes from './routes/gallery.routes.js';
import reviewRoutes from './routes/review.routes.js';
import settingsRoutes from './routes/settings.routes.js';
import dashboardRoutes from './routes/dashboard.routes.js';
import devUploadRoutes from './routes/devUpload.routes.js';
import authExtRoutes from './routes/auth-ext.routes.js';

const app = express();

// Configure proxy trust before rate limiters (false locally; numeric hop count e.g. 1 behind a reverse proxy)
app.set('trust proxy', env.trustProxy);

// Security headers
app.use(helmet());

// CORS configured with explicit origin and credentials support for Better Auth cookies
app.use(
  cors({
    origin: env.frontendUrl,
    credentials: true,
  })
);

// Development request logging
app.use(requestLogger);

// Stricter rate limiting on sensitive auth endpoints (login & password reset)
app.use('/api/auth/sign-in', authSensitiveLimiter);
app.use('/api/auth/request-password-reset', authSensitiveLimiter);
app.use('/api/auth/forget-password', authSensitiveLimiter);
app.use('/api/auth/reset-password', authSensitiveLimiter);
app.use('/api/auth-ext/forgot-password', authSensitiveLimiter);

app.use('/api/auth', (req, _res, next) => {
  req.headers['x-fp-client-ip'] = req.ip;
  next();
});

// Better Auth handler MUST be mounted before body parsers (express.json / urlencoded)
app.all('/api/auth/*splat', toNodeHandler(auth));

// General API rate limiting
app.use('/api', apiLimiter);

// Body parsers
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// Application routes
app.use('/api/health', healthRoutes);
app.use('/api/auth-ext', authExtRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/products', productRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/announcements', announcementRoutes);
app.use('/api/gallery', galleryRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/admin/dashboard', dashboardRoutes);
if (!env.isProduction) {
  app.use('/api/dev/upload-test', devUploadRoutes);
}

app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Frosty Pearls backend server is running',
    environment: env.nodeEnv,
  });
});

// 404 and centralized error handling
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
