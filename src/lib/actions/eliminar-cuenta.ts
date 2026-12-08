'use server';

import { auth, signOut } from '@/lib/auth';
import { cancelarSuscripcion } from '@/lib/billing/activar';
import { buildActivarDeps } from '@/lib/billing/activar-runtime';
import { confirmaEliminacion } from '@/lib/eliminar-cuenta';
import { messages } from '@/lib/i18n/messages';
import { isCanceledStatus } from '@/lib/mercadopago/constants';
import { prisma } from '@/lib/prisma';

import type { AuthFormState } from './auth';

const copy = messages.plan.cuenta.eliminar;

/**
 * Hard-deletes the signed-in account. The Mercado Pago subscription is cancelled
 * FIRST; if that fails nothing is deleted. Periodo, Imprevisto, PerfilCarro and
 * PasswordResetToken all cascade from User (verified in prisma/schema.prisma).
 */
export async function eliminarCuentaAction(
  _prevState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return { error: messages.auth.errors.generic };

  if (!confirmaEliminacion(formData.get('confirmacion'))) {
    return { error: copy.confirmError };
  }

  try {
    const user = await prisma.user.findFirst({
      where: { id: userId, deletedAt: null },
      select: { id: true, email: true, mpPreapprovalId: true, subscriptionStatus: true },
    });
    if (!user) return { error: messages.auth.errors.generic };

    if (user.mpPreapprovalId && !isCanceledStatus(user.subscriptionStatus)) {
      const result = await cancelarSuscripcion({
        user: { id: user.id, email: user.email, mpPreapprovalId: user.mpPreapprovalId },
        deps: buildActivarDeps(),
        now: new Date(),
      });
      if (result.kind !== 'canceled') return { error: copy.cancelFailed };
    }

    await prisma.user.delete({ where: { id: user.id } });
  } catch (error) {
    console.error('eliminarCuentaAction failed:', error instanceof Error ? error.name : 'unknown');
    return { error: copy.deleteFailed };
  }

  // Throws the redirect to the landing page and clears the session cookie.
  await signOut({ redirectTo: '/' });
  return null;
}
