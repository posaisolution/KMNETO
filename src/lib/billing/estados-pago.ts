// Payment status values the UI reasons about, kept in ONE place.
// TODO(verify in sandbox): the exact enums reported by Mercado Pago for
// payments and authorized_payments are not confirmed in the docs. Adjust
// these lists after testing with sandbox users; nothing else should hard-code them.

/** Last payment failed or is being retried; the user must fix the payment method. */
export const ESTADOS_PAGO_FALLIDO: readonly string[] = ['rejected', 'recycling'];

/** Payment created but not yet settled (typical for cash/OXXO). */
export const ESTADOS_PAGO_PENDIENTE: readonly string[] = ['pending', 'in_process'];

export function esPagoFallido(status: string | null | undefined): boolean {
  return status != null && ESTADOS_PAGO_FALLIDO.includes(status);
}

export function esPagoPendiente(status: string | null | undefined): boolean {
  return status != null && ESTADOS_PAGO_PENDIENTE.includes(status);
}
