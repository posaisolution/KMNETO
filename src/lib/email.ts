import { Resend } from 'resend';

import { env } from './env';
import { messages } from './i18n/messages';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildResetEmailHtml(resetUrl: string): string {
  return `
    <div style="font-family: system-ui, -apple-system, Segoe UI, sans-serif; color: #0f172a; line-height: 1.6;">
      <h2 style="margin: 0 0 12px;">Restablece tu contraseña</h2>
      <p>Recibimos una solicitud para cambiar la contraseña de tu cuenta de KmNeto.</p>
      <p>
        <a href="${resetUrl}" style="display: inline-block; background: #0e7c4a; color: #ffffff; padding: 12px 20px; border-radius: 8px; text-decoration: none; font-weight: 600;">
          Crear contraseña nueva
        </a>
      </p>
      <p style="color: #475569; font-size: 14px;">El enlace vence en 1 hora. Si no fuiste tú, ignora este correo.</p>
    </div>
  `;
}

/**
 * Sends the password reset email. Never throws: a failing email must not
 * break the reset flow (the user can request another link).
 */
export async function sendPasswordResetEmail(to: string, resetUrl: string): Promise<void> {
  if (!env.RESEND_API_KEY) {
    if (process.env.NODE_ENV !== 'production') {
      console.warn(`[email] RESEND_API_KEY is not set. Reset link for ${to}: ${resetUrl}`);
    }
    return;
  }

  try {
    const resend = new Resend(env.RESEND_API_KEY);
    await resend.emails.send({
      from: env.EMAIL_FROM,
      to,
      subject: 'Restablece tu contraseña de KmNeto',
      html: buildResetEmailHtml(resetUrl),
    });
  } catch (error) {
    console.error('sendPasswordResetEmail failed:', error);
  }
}

interface NoticeCopy {
  title: string;
  body: string;
  cta: string;
}

function buildNoticeEmailHtml(copy: NoticeCopy, url: string): string {
  return `
    <div style="font-family: system-ui, -apple-system, Segoe UI, sans-serif; color: #0f172a; line-height: 1.6;">
      <h2 style="margin: 0 0 12px;">${escapeHtml(copy.title)}</h2>
      <p>${escapeHtml(copy.body)}</p>
      <p>
        <a href="${escapeHtml(url)}" style="display: inline-block; background: #0e7c4a; color: #ffffff; padding: 12px 20px; border-radius: 8px; text-decoration: none; font-weight: 600;">
          ${escapeHtml(copy.cta)}
        </a>
      </p>
    </div>
  `;
}

export function buildPaymentFailedEmailHtml(url: string): string {
  return buildNoticeEmailHtml(messages.plan.emails.paymentFailed, url);
}

export function buildAccessLostEmailHtml(url: string): string {
  return buildNoticeEmailHtml(messages.plan.emails.accessLost, url);
}

/** Fail-open send shared by the billing notices: never throws, never logs secrets. */
async function sendNotice(to: string, subject: string, html: string, link: string): Promise<void> {
  if (!env.RESEND_API_KEY) {
    if (process.env.NODE_ENV !== 'production') {
      console.warn(`[email] RESEND_API_KEY is not set. Notice "${subject}" for ${to} (link: ${link})`);
    }
    return;
  }

  try {
    const resend = new Resend(env.RESEND_API_KEY);
    await resend.emails.send({ from: env.EMAIL_FROM, to, subject, html });
  } catch (error) {
    console.error('billing notice email failed:', error);
  }
}

/** Tells the user a Pro payment failed. Never throws. */
export async function sendPaymentFailedEmail(to: string): Promise<void> {
  const url = `${env.APP_URL}/dashboard/cuenta`;
  await sendNotice(to, messages.plan.emails.paymentFailed.subject, buildPaymentFailedEmailHtml(url), url);
}

/** Tells the user Pro access ended (data is kept). Never throws. */
export async function sendAccessLostEmail(to: string): Promise<void> {
  const url = `${env.APP_URL}/pro`;
  await sendNotice(to, messages.plan.emails.accessLost.subject, buildAccessLostEmailHtml(url), url);
}
