import { betterAuth, APIError } from 'better-auth';
import { env } from './env.js';
import { pool, query } from './db.js';
import { sendPasswordResetEmail } from '../services/email.service.js';

if (!env.auth.secret) {
  throw new Error(
    '[AUTH ERROR] Missing required environment variable: BETTER_AUTH_SECRET'
  );
}

export const auth = betterAuth({
  secret: env.auth.secret,
  baseURL: env.auth.baseUrl,
  basePath: '/api/auth',
  trustedOrigins: [env.frontendUrl],
  database: pool,
  emailAndPassword: {
    enabled: true,
    disableSignUp: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
    revokeSessionsOnPasswordReset: true,
    resetPasswordTokenExpiresIn: 60 * 15, // 15 minutes
    sendResetPassword: async ({ user, token }) => {
      const resetUrl = new URL(env.auth.resetPasswordRedirectUrl);
      resetUrl.searchParams.set('token', token);

      await sendPasswordResetEmail({
        to: user.email,
        name: user.name,
        resetUrl: resetUrl.toString(),
      });
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 30, // 30 days
    updateAge: 60 * 60 * 24, // Refresh once per day
  },
  advanced: {
    useSecureCookies: env.isProduction,
    ipAddress: {
      ipAddressHeaders: ['x-fp-client-ip'],
    },
    defaultCookieAttributes: {
      httpOnly: true,
      sameSite: env.isProduction ? 'none' : 'lax',
      secure: env.isProduction,
    },
  },
  databaseHooks: {
    session: {
      create: {
        before: async (session) => {
          const { rows } = await query(
            'SELECT is_active FROM admins WHERE auth_user_id = $1 LIMIT 1;',
            [session.userId]
          );

          if (rows.length === 0 || !rows[0].is_active) {
            throw new APIError('FORBIDDEN', {
              message: 'Your administrator account is inactive or not authorized.',
            });
          }
        },
      },
    },
  },
});

