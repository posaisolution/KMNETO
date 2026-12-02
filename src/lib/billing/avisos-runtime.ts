// Production wiring of the billing notices: real mailer + Prisma persistence.
// Kept apart from avisos.ts so the logic there stays injectable and DB-free.

import { sendAccessLostEmail, sendPaymentFailedEmail } from '@/lib/email';
import { env } from '@/lib/env';
import { prisma } from '@/lib/prisma';

import { avisarAccesoPerdido, avisarPagoFallido, type AvisosDeps } from './avisos';
import type { ProcesarUser } from './procesar-notificacion';

const ACCESS_LOST_BATCH = 200;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

export const avisosDeps: AvisosDeps = {
  sendPaymentFailed: sendPaymentFailedEmail,
  sendAccessLost: sendAccessLostEmail,
  async markNotice(userId, key) {
    await prisma.user.update({ where: { id: userId }, data: { lastBillingNotice: key } });
  },
};

/** Fields the webhook/recovery user lookups must select for payment-failed notices. */
export const procesarUserSelect = {
  id: true,
  paidUntil: true,
  cancelRequestedAt: true,
  lastPaymentAt: true,
  email: true,
  lastBillingNotice: true,
} as const;

export async function notifyPaymentFailed(user: ProcesarUser, key: string): Promise<void> {
  await avisarPagoFallido(
    { id: user.id, email: user.email, lastBillingNotice: user.lastBillingNotice },
    key,
    avisosDeps,
  );
}

/** Daily cron hook: notifies users whose Pro (grace included) ended. Returns emails sent. */
export async function enviarAvisosAccesoPerdido(now: Date): Promise<number> {
  const cutoff = new Date(now.getTime() - env.PRO_GRACE_DAYS * MS_PER_DAY);
  const users = await prisma.user.findMany({
    where: { deletedAt: null, paidUntil: { not: null, lt: cutoff } },
    select: { id: true, email: true, paidUntil: true, lastBillingNotice: true, deletedAt: true },
    // Most recent expiries first, so long-notified old users never starve new ones.
    orderBy: { paidUntil: 'desc' },
    take: ACCESS_LOST_BATCH,
  });

  let sent = 0;
  for (const user of users) {
    if (await avisarAccesoPerdido(user, now, env.PRO_GRACE_DAYS, avisosDeps)) sent += 1;
  }
  return sent;
}
