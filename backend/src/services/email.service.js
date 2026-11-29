import { Resend } from 'resend';
import { env } from '../config/env.js';

let resendClient = null;

function getResendClient() {
  const missing = [];
  if (!env.email.resendApiKey) missing.push('RESEND_API_KEY');
  if (!env.email.from) missing.push('EMAIL_FROM');

  if (missing.length > 0) {
    throw new Error(
      `[EMAIL ERROR] Missing required email environment variable(s): ${missing.join(', ')}`
    );
  }

  if (!resendClient) {
    resendClient = new Resend(env.email.resendApiKey);
  }

  return resendClient;
}

export async function sendEmail({ to, subject, html, text }) {
  const resend = getResendClient();

  const { data, error } = await resend.emails.send({
    from: env.email.from,
    to,
    subject,
    html,
    text,
  });

  if (error) {
    console.error('[EMAIL] Delivery failed:', error.message || error.name || 'Unknown error');
    throw new Error('Failed to send email.');
  }

  return data;
}

export async function sendPasswordResetEmail({ to, name, resetUrl }) {
  const safeName = name ? String(name).replace(/[<>&"]/g, '') : 'Administrator';

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; color: #1f2937;">
      <h2 style="color: #0f172a;">Frosty Pearls — Password Reset</h2>
      <p>Hello ${safeName},</p>
      <p>We received a request to reset the password for your Frosty Pearls administrator account.</p>
      <p style="margin: 24px 0;">
        <a href="${resetUrl}" style="background-color: #0f172a; color: #ffffff; padding: 12px 20px; text-decoration: none; border-radius: 6px; display: inline-block;">
          Reset Password
        </a>
      </p>
      <p>This link is valid for a limited time and can only be used once. If you did not request a password reset, you can safely ignore this email.</p>
      <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 24px 0;" />
      <p style="font-size: 12px; color: #6b7280;">Frosty Pearls Admin Security</p>
    </div>
  `;

  const text = [
    'Frosty Pearls — Password Reset',
    '',
    `Hello ${safeName},`,
    'We received a request to reset the password for your Frosty Pearls administrator account.',
    `Reset your password using this link: ${resetUrl}`,
    '',
    'This link is valid for a limited time and can only be used once. If you did not request this, you can safely ignore this email.',
  ].join('\n');

  const data = await sendEmail({
    to,
    subject: 'Reset your Frosty Pearls Admin password',
    html,
    text,
  });

  console.log(`[EMAIL] Password reset email dispatched (id: ${data?.id || 'n/a'}).`);
  return data;
}

