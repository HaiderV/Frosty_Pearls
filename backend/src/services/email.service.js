import emailjs from '@emailjs/nodejs';
import { Resend } from 'resend';
import { env } from '../config/env.js';

let resendClient = null;

function getResendClient() {
  const missing = [];
  if (!env.email.resendApiKey) missing.push('RESEND_API_KEY');
  if (!env.email.from) missing.push('EMAIL_FROM');

  if (missing.length > 0) {
    throw new Error(
      `[EMAIL ERROR] Missing required Resend environment variable(s): ${missing.join(', ')}`
    );
  }

  if (!resendClient) {
    resendClient = new Resend(env.email.resendApiKey);
  }

  return resendClient;
}

function getEmailJsConfig() {
  const { serviceId, templateId, publicKey, privateKey } = env.email.emailjs;
  const missing = [];

  if (!serviceId) missing.push('EMAILJS_SERVICE_ID');
  if (!templateId) missing.push('EMAILJS_TEMPLATE_ID');
  if (!publicKey) missing.push('EMAILJS_PUBLIC_KEY');
  if (!privateKey) missing.push('EMAILJS_PRIVATE_KEY');

  if (missing.length > 0) {
    throw new Error(
      `[EMAIL ERROR] Missing required EmailJS environment variable(s): ${missing.join(', ')}`
    );
  }

  return { serviceId, templateId, publicKey, privateKey };
}

async function sendWithResend({ to, subject, html, text }) {
  const resend = getResendClient();

  const { data, error } = await resend.emails.send({
    from: env.email.from,
    to,
    subject,
    html,
    text,
  });

  if (error) {
    console.error('[EMAIL] Resend delivery failed:', error.message || error.name || 'Unknown error');
    throw new Error('Failed to send email.');
  }

  return { provider: 'resend', id: data?.id || null };
}

async function sendWithEmailJs({ to, templateParams }) {
  const { serviceId, templateId, publicKey, privateKey } = getEmailJsConfig();

  const payload = {
    to_email: to,
    from_name: env.email.from || 'Frosty Pearls',
    shop_name: 'Frosty Pearls',
    ...templateParams,
  };

  try {
    const response = await emailjs.send(serviceId, templateId, payload, {
      publicKey,
      privateKey,
    });

    return {
      provider: 'emailjs',
      status: response?.status ?? 200,
    };
  } catch (error) {
    const status = error?.status ? ` (status ${error.status})` : '';
    const detail = error?.text || error?.message || 'Unknown error';
    console.error(`[EMAIL] EmailJS delivery failed${status}: ${detail}`);
    throw new Error('Failed to send email.');
  }
}

export async function sendEmail({ to, subject, html, text, templateParams }) {
  if (env.email.provider === 'resend') {
    return sendWithResend({ to, subject, html, text });
  }

  return sendWithEmailJs({
    to,
    templateParams: templateParams || {
      to_email: to,
      subject,
      message: text || '',
    },
  });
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
      <p>This link is valid for 15 minutes and can only be used once. If you did not request a password reset, you can safely ignore this email.</p>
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
    'This link is valid for 15 minutes and can only be used once. If you did not request this, you can safely ignore this email.',
  ].join('\n');

  const templateParams = {
    to_email: to,
    to_name: safeName,
    shop_name: 'Frosty Pearls',
    from_name: env.email.from || 'Frosty Pearls',
    reset_url: resetUrl,
    expires_in: '15 minutes',
    security_notice:
      'If you did not request a password reset, you can safely ignore this email.',
  };

  const result = await sendEmail({
    to,
    subject: 'Reset your Frosty Pearls Admin password',
    html,
    text,
    templateParams,
  });

  console.log(
    `[EMAIL] Password reset email dispatched via ${result.provider}${result.id ? ` (id: ${result.id})` : ''}.`
  );
  return result;
}
