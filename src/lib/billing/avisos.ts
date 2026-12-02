// Billing notice emails (payment failed / access lost) with persistent dedupe.
// The mailer is injected so the logic is testable. Everything here is fail-open:
// a failing email never throws to the webhook or the cron.
//
// Dedupe: User.lastBillingNotice stores the key of the last notice sent. A notice
// is sent only when its key differs, and the key is stored after the send attempt
// resolved (if the mailer throws nothing is stored, so a later run can retry).

import { tienePro } from './acceso';

export interface AvisosDeps {
  sendPaymentFailed(to: string): Promise<void>;
  sendAccessLost(to: string): Promise<void>;
  markNotice(userId: string, key: string): Promise<void>;
}

export interface AvisoUser {
  id: string;
  email: string | null | undefined;
  lastBillingNotice: string | null | undefined;
  deletedAt?: Date | null;
}

export function clavePagoFallido(args: {
  paymentId: string | null | undefined;
  status: string;
  date: Date | null;
}): string {
  if (args.paymentId) return `payment-failed:${args.paymentId}`;
  return `payment-failed:${args.status}:${args.date ? args.date.toISOString() : 'unknown'}`;
}

export function claveAccesoPerdido(paidUntil: Date): string {
  return `access-lost:${paidUntil.toISOString()}`;
}

function hasRealEmail(user: AvisoUser): user is AvisoUser & { email: string } {
  const email = user.email?.trim();
  return !!email && email.includes('@') && !user.deletedAt;
}

async function enviarUnaVez(
  user: AvisoUser,
  key: string,
  send: (to: string) => Promise<void>,
  deps: AvisosDeps,
): Promise<boolean> {
  if (!hasRealEmail(user)) return false;
  if (user.lastBillingNotice === key) return false;

  try {
    await send(user.email.trim());
  } catch {
    return false;
  }

  try {
    await deps.markNotice(user.id, key);
  } catch {
    // Worst case the user gets the same notice again on the next trigger.
  }
  return true;
}

/** Returns true when an email was sent. Never throws. */
export function avisarPagoFallido(user: AvisoUser, key: string, deps: AvisosDeps): Promise<boolean> {
  return enviarUnaVez(user, key, (to) => deps.sendPaymentFailed(to), deps);
}

/**
 * Sends the access-lost notice when the user had paid once and no longer has Pro
 * (grace included), once per paidUntil. Never emails users who never paid.
 */
export function avisarAccesoPerdido(
  user: AvisoUser & { paidUntil: Date | null },
  now: Date,
  graceDays: number,
  deps: AvisosDeps,
): Promise<boolean> {
  if (!user.paidUntil || tienePro({ paidUntil: user.paidUntil }, now, graceDays)) {
    return Promise.resolve(false);
  }
  return enviarUnaVez(user, claveAccesoPerdido(user.paidUntil), (to) => deps.sendAccessLost(to), deps);
}
