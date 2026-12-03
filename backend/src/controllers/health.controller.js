import { env } from '../config/env.js';
import { testDatabaseConnection } from '../config/db.js';
import cloudinary from '../config/cloudinary.js';

export function getHealth(req, res) {
  res.status(200).json({
    success: true,
    message: 'Frosty Pearls backend is running',
    environment: env.nodeEnv,
  });
}

export async function getDbHealth(req, res) {
  try {
    const row = await testDatabaseConnection();

    res.status(200).json({
      success: true,
      message: 'Database connection successful',
      database: {
        connected: true,
        currentTime: row.current_time,
      },
    });
  } catch (error) {
    console.error('[DB HEALTH] Database connection check failed:', error.code || error.message);

    res.status(503).json({
      success: false,
      message: 'Database connection failed',
    });
  }
}

export async function getCloudinaryHealth(req, res) {
  try {
    await cloudinary.api.ping();

    res.status(200).json({
      success: true,
      message: 'Cloudinary connection successful',
      cloudinary: { connected: true },
    });
  } catch (error) {
    console.error(
      '[CLOUDINARY HEALTH] Connection check failed:',
      error.http_code || error.name || 'unknown error'
    );

    res.status(503).json({
      success: false,
      message: 'Cloudinary connection failed',
      cloudinary: { connected: false },
    });
  }
}

