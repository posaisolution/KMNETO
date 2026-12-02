import { buildCandidateWhere, handleCronRequest, type CronDeps } from '@/lib/billing/cron-handler';
import type { ProcesarUser } from '@/lib/billing/procesar-notificacion';
import { recuperarPagos } from '@/lib/billing/recuperar-pagos';
import { mercadoPagoClient } from '@/lib/mercadopago/client';
import { prisma } from '@/lib/prisma';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const procesarUserSelect = {
  id: true,
  paidUntil: true,
  cancelRequestedAt: true,
  lastPaymentAt: true,
} as const satisfies Record<keyof ProcesarUser, true>;

function buildDeps(): CronDeps {
  return {
    // Read at request time; unset means every request is rejected.
    secret: process.env.CRON_SECRET,
    now: () => new Date(),
    clock: () => Date.now(),

    findCandidates: ({ now, limit }) =>
      prisma.user.findMany({
        where: buildCandidateWhere(now),
        select: {
          id: true,
          mpPreapprovalId: true,
          subscriptionStatus: true,
          paidUntil: true,
          cancelRequestedAt: true,
        },
        orderBy: { paidUntil: { sort: 'asc', nulls: 'first' } },
        take: limit,
      }),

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
        },
      }),
  };
}

export async function GET(request: Request): Promise<Response> {
  return handleCronRequest(request, buildDeps());
}
