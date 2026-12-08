'use server';

import { auth } from '@/lib/auth';
import { cancelarSuscripcion, iniciarSuscripcion } from '@/lib/billing/activar';
import { buildActivarDeps } from '@/lib/billing/activar-runtime';
import { prisma } from '@/lib/prisma';

export type ActivarProResult =
  | { ok: true; kind: 'redirect'; url: string }
  | { ok: true; kind: 'already-active'; status: string }
  | { ok: false; reason: 'auth' | 'notfound' | 'error' };

export type CancelarProResult =
  | { ok: true }
  | { ok: false; reason: 'auth' | 'notfound' | 'error' };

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

    const result = await iniciarSuscripcion({ user, deps: buildActivarDeps() });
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
      deps: buildActivarDeps(),
      now: new Date(),
    });
    return result.kind === 'canceled' ? { ok: true } : { ok: false, reason: 'error' };
  } catch (error) {
    console.error('cancelarSuscripcionAction failed:', error);
    return { ok: false, reason: 'error' };
  }
}
