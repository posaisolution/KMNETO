import { env } from '@/lib/env';
import { mercadoPagoClient } from '@/lib/mercadopago/client';
import { prisma } from '@/lib/prisma';

import type { ActivarDeps } from './activar';

/** Production wiring for the activate/cancel subscription core. */
export function buildActivarDeps(): ActivarDeps {
  return {
    mp: mercadoPagoClient,
    trialDays: env.PRO_TRIAL_DAYS,
    async saveSubscription(userId, data) {
      await prisma.user.update({ where: { id: userId }, data });
    },
    async markCancelRequested(userId, data) {
      await prisma.user.update({ where: { id: userId }, data });
    },
  };
}
