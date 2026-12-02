'use server';

import { auth } from '@/lib/auth';
import {
  cancelarSuscripcion,
  iniciarSuscripcion,
  type ActivarDeps,
} from '@/lib/billing/activar';
import { env } from '@/lib/env';
import { mercadoPagoClient } from '@/lib/mercadopago/client';
import { prisma } from '@/lib/prisma';

export type ActivarProResult =
  | { ok: true; kind: 'redirect'; url: string }
  | { ok: true; kind: 'already-active'; status: string }
  | { ok: false; reason: 'auth' | 'notfound' | 'error' };

export type CancelarProResult =
  | { ok: true }
  | { ok: false; reason: 'auth' | 'notfound' | 'error' };

function buildDeps(): ActivarDeps {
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

async function loadUser(userId: string) {
  return prisma.user.findFirst({
    where: { id: userId, deletedAt: null },
    select: { id: true, email: true, mpPreapprovalId: true },
  });
}

export async function activarProAction(): Promise<ActivarProResult> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return { ok: false, reason: 'auth' };

  try {
    const user = await loadUser(userId);
    if (!user) return { ok: false, reason: 'notfound' };

    const result = await iniciarSuscripcion({ user, deps: buildDeps() });
    if (result.kind === 'error') return { ok: false, reason: 'error' };
    return { ok: true, ...result };
  } catch (error) {
    console.error('activarProAction failed:', error);
    return { ok: false, reason: 'error' };
  }
}

export async function cancelarSuscripcionAction(): Promise<CancelarProResult> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return { ok: false, reason: 'auth' };

  try {
    const user = await loadUser(userId);
    if (!user) return { ok: false, reason: 'notfound' };

    const result = await cancelarSuscripcion({
      user,
      deps: buildDeps(),
      now: new Date(),
    });
    return result.kind === 'canceled' ? { ok: true } : { ok: false, reason: 'error' };
  } catch (error) {
    console.error('cancelarSuscripcionAction failed:', error);
    return { ok: false, reason: 'error' };
  }
}
