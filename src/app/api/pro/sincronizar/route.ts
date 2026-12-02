import { NextResponse } from 'next/server';

import { auth } from '@/lib/auth';
import { env } from '@/lib/env';
import { notifyPaymentFailed, procesarUserSelect } from '@/lib/billing/avisos-runtime';
import { recuperarPagos } from '@/lib/billing/recuperar-pagos';
import { sincronizarUsuario, type SincronizarDeps } from '@/lib/billing/sincronizar';
import { mercadoPagoClient } from '@/lib/mercadopago/client';
import { prisma } from '@/lib/prisma';

const NO_STORE = { 'Cache-Control': 'no-store' } as const;

function buildDeps(): SincronizarDeps {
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

/** The client may send a preapproval id; it is never used, only compared to the stored one. */
async function readClientPreapprovalId(request: Request): Promise<string | null> {
  try {
    const body: unknown = await request.json();
    if (body && typeof body === 'object') {
      const value = (body as Record<string, unknown>).preapprovalId;
      if (typeof value === 'string') return value;
    }
  } catch {
    // No body or invalid JSON: nothing to compare.
  }
  return null;
}

/** Syncs ONLY the session user's own subscription with Mercado Pago. */
export async function POST(request: Request): Promise<Response> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401, headers: NO_STORE });
  }

  try {
    const result = await sincronizarUsuario({
      userId,
      clientPreapprovalId: await readClientPreapprovalId(request),
      deps: buildDeps(),
    });

    if (!result.ok) {
      return result.reason === 'not_found'
        ? NextResponse.json({ error: 'unauthorized' }, { status: 401, headers: NO_STORE })
        : NextResponse.json({ error: 'bad_request' }, { status: 400, headers: NO_STORE });
    }

    return NextResponse.json(
      result.syncError ? { ...result.state, syncError: true } : result.state,
      { headers: NO_STORE },
    );
  } catch {
    // Deliberately no details: errors may carry emails or tokens.
    return NextResponse.json({ error: 'unavailable' }, { status: 503, headers: NO_STORE });
  }
}
