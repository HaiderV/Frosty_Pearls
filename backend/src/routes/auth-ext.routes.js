/**
 * auth-ext.routes.js
 *
 * Extended authentication endpoints that wrap or supplement Better Auth.
 * These routes are intentionally kept separate from Better Auth's own
 * /api/auth/* handler so we can add pre-checks without modifying auth.js.
 */

import { Router } from 'express';
import { query } from '../config/db.js';
import { env } from '../config/env.js';

const router = Router();

/**
 * POST /api/auth-ext/forgot-password
 *
 * Validates that the submitted email belongs to an active admin account
 * before forwarding to Better Auth's password-reset flow.
 *
 * Returns 400 with a user-friendly message when the email is not registered
 * as an active admin, so the Forgot Password page can show a field error
 * instead of the neutral "check your inbox" confirmation.
 *
 * Security note: We intentionally reveal "email not found" here because:
 *   - Admin accounts are invite-only (sign-up is disabled)
 *   - The admin portal is not public-facing
 *   - Enumerating valid admin emails is not a meaningful attack surface
 *     for this use case
 */
router.post('/forgot-password', async (req, res) => {
  const { email, redirectTo } = req.body ?? {};

  // Basic presence / type check
  if (!email || typeof email !== 'string') {
    return res.status(400).json({
      success: false,
      message: 'Email address is required.',
    });
  }

  const normalizedEmail = email.trim().toLowerCase();

  // Check whether this email belongs to an active admin
  let emailExists = false;
  try {
    const { rows } = await query(
      `SELECT u.id
         FROM "user" u
         JOIN admins a ON a.auth_user_id = u.id
        WHERE LOWER(u.email) = $1
          AND a.is_active = true
        LIMIT 1;`,
      [normalizedEmail]
    );
    emailExists = rows.length > 0;
  } catch (dbError) {
    console.error('[auth-ext] DB error during email pre-check:', dbError.message);
    return res.status(500).json({
      success: false,
      message: 'Something went wrong. Please try again.',
    });
  }

  if (!emailExists) {
    return res.status(400).json({
      success: false,
      message: 'The entered email is invalid.',
    });
  }

  // Email is valid — forward to Better Auth's password-reset endpoint
  const resetRedirectTo =
    redirectTo ?? `${env.frontendUrl}/admin/reset-password`;

  try {
    const baUrl = `${env.auth.baseUrl}/api/auth/request-password-reset`;
    const response = await fetch(baUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: normalizedEmail, redirectTo: resetRedirectTo }),
    });

    // Better Auth always returns 200 for valid request-password-reset calls;
    // surface any unexpected error codes as a generic failure.
    if (!response.ok) {
      const errorText = await response.text().catch(() => '');
      console.error(
        `[auth-ext] Better Auth returned ${response.status} for password reset:`,
        errorText.slice(0, 200)
      );
      return res.status(502).json({
        success: false,
        message: 'Something went wrong. Please try again.',
      });
    }

    return res.status(200).json({ success: true });
  } catch (fetchError) {
    console.error('[auth-ext] Failed to reach Better Auth for password reset:', fetchError.message);
    return res.status(502).json({
      success: false,
      message: 'Something went wrong. Please try again.',
    });
  }
});

export default router;

