import type { Prisma } from '@/generated/prisma/client';
import { procesarNotificacion } from '@/lib/billing/procesar-notificacion';
import { env } from '@/lib/env';
import { mercadoPagoClient } from '@/lib/mercadopago/client';
import { handleMercadoPagoWebhook, type WebhookDeps } from '@/lib/mercadopago/webhook-handler';
import { prisma } from '@/lib/prisma';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const userSelect = {
  id: true,
  paidUntil: true,
  cancelRequestedAt: true,
  lastPaymentAt: true,
} as const;

function buildDeps(): WebhookDeps {
  return {
    // Read at request time so a rotated secret needs no rebuild.
    secret: process.env.MP_WEBHOOK_SECRET ?? env.MP_WEBHOOK_SECRET,

    async register({ resourceId, type, payload }) {
      const row = await prisma.mpNotification.upsert({
        where: { resourceId_type: { resourceId, type } },
        create: { resourceId, type, payload: payload as Prisma.InputJsonValue },
        update: {},
        select: { processedAt: true },
      });
      return { processedAt: row.processedAt };
    },

    async finish({ resourceId, type, result, processed }) {
      await prisma.mpNotification.update({
        where: { resourceId_type: { resourceId, type } },
        data: { result, ...(processed ? { processedAt: new Date() } : {}) },
      });
    },

    process: (type, resourceId) =>
      procesarNotificacion({
        type,
        resourceId,
        now: new Date(),
        deps: {
          mp: mercadoPagoClient,
          findUserByPreapprovalId: (mpPreapprovalId) =>
            prisma.user.findFirst({
              where: { mpPreapprovalId, deletedAt: null },
              select: userSelect,
            }),
          findUserById: (id) =>
            prisma.user.findFirst({ where: { id, deletedAt: null }, select: userSelect }),
          async updateUser(userId, data) {
            await prisma.user.update({ where: { id: userId }, data });
          },
        },
      }),
  };
}

export async function POST(request: Request): Promise<Response> {
  return handleMercadoPagoWebhook(request, buildDeps());
}
