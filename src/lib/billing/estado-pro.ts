// Public shape of the user's billing state, shared by /api/pro/estado and
// /api/pro/sincronizar so both endpoints can never drift apart.

export interface EstadoProPublico {
  isPro: boolean;
  subscriptionStatus: string | null;
  lastPaymentStatus: string | null;
  paidUntil: string | null;
}

export function toEstadoPro(plan: {
  isPro: boolean;
  status: string | null;
  lastPaymentStatus: string | null;
  paidUntil: Date | null;
}): EstadoProPublico {
  return {
    isPro: plan.isPro,
    subscriptionStatus: plan.status,
    lastPaymentStatus: plan.lastPaymentStatus,
    paidUntil: plan.paidUntil ? plan.paidUntil.toISOString() : null,
  };
}
