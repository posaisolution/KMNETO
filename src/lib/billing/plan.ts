import { isCanceledStatus } from '@/lib/mercadopago/constants';

import { tienePro } from './acceso';
import { esPagoFallido } from './estados-pago';

export interface PlanUser {
  paidUntil: Date | null;
  subscriptionStatus: string | null;
  lastPaymentStatus: string | null;
  cancelRequestedAt: Date | null;
}

export type AvisoPlan = 'payment-failed' | 'access-lost' | null;
export type EstadoPlan = 'free' | 'pro' | 'pro-canceled';

/** Banner to show a logged-in user. Free users who never paid get null. */
export function avisoPlan(user: PlanUser, now: Date, graceDays: number): AvisoPlan {
  const hasAccess = tienePro(user, now, graceDays);

  if (
    esPagoFallido(user.lastPaymentStatus) &&
    (hasAccess || !isCanceledStatus(user.subscriptionStatus))
  ) {
    return 'payment-failed';
  }

  if (user.paidUntil !== null && !hasAccess) return 'access-lost';

  return null;
}

export function estadoPlan(user: PlanUser, now: Date, graceDays: number): EstadoPlan {
  if (!tienePro(user, now, graceDays)) return 'free';
  const canceled = user.cancelRequestedAt !== null || isCanceledStatus(user.subscriptionStatus);
  return canceled ? 'pro-canceled' : 'pro';
}

/** True when there is a live subscription the user can still cancel. */
export function puedeCancelar(user: PlanUser): boolean {
  return (
    user.subscriptionStatus !== null &&
    !isCanceledStatus(user.subscriptionStatus) &&
    user.cancelRequestedAt === null
  );
}
