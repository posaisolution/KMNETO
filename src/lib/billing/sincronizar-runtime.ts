// Production wiring of the on-demand subscription sync (Prisma + Mercado Pago),
// shared by /api/pro/sincronizar and the Mi cuenta page.

import { env } from '@/lib/env';
import { mercadoPagoClient } from '@/lib/mercadopago/client';
import { prisma } from '@/lib/prisma';

import { notifyPaymentFailed, procesarUserSelect } from './avisos-runtime';
import { recuperarPagos } from './recuperar-pagos';
import type { SincronizarDeps } from './sincronizar';

export function buildSincronizarDeps(): SincronizarDeps {
  return {
    now: () => new Date(),
    graceDays: env.PRO_GRACE_DAYS,

    loadUser: (userId) =>
      prisma.user.findFirst({
        where: { id: userId, deletedAt: null },
        select: {
          id: true,
          mpPreapprovalId: true,
          subscriptionStatus: true,
          paidUntil: true,
          lastPaymentStatus: true,
          lastPaymentAt: true,
          cancelRequestedAt: true,
        },
      }),

    // Single atomic UPDATE ... WHERE: only one concurrent caller wins the slot.
    async claimSync(userId, now, minIntervalMs) {
      const { count } = await prisma.user.updateMany({
        where: {
          id: userId,
          deletedAt: null,
          OR: [{ lastSyncAt: null }, { lastSyncAt: { lt: new Date(now.getTime() - minIntervalMs) } }],
        },
        data: { lastSyncAt: now },
      });
      return count > 0;
    },

    getPreapproval: (id) => mercadoPagoClient.getPreapproval(id),

    async updateUser(userId, data) {
      await prisma.user.update({ where: { id: userId }, data });
    },

    recoverPayments: (preapprovalId, now) =>
      recuperarPagos({
        preapprovalId,
        now,
        deps: {
          mp: mercadoPagoClient,
          findUserByPreapprovalId: (mpPreapprovalId) =>
            prisma.user.findFirst({
              where: { mpPreapprovalId, deletedAt: null },
              select: procesarUserSelect,
            }),
          findUserById: (id) =>
            prisma.user.findFirst({ where: { id, deletedAt: null }, select: procesarUserSelect }),
          async updateUser(userId, data) {
            await prisma.user.update({ where: { id: userId }, data });
          },
          notifyPaymentFailed,
        },
      }),
  };
}
