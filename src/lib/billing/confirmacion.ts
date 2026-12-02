import { esPagoPendiente } from './estados-pago';

export interface EstadoPagoUsuario {
  /** Computed by the server from the database (never from the JWT). */
  isPro: boolean;
  subscriptionStatus: string | null;
  lastPaymentStatus: string | null;
}

export type EstadoConfirmacion = 'confirming' | 'active' | 'pending-cash';

/**
 * Screen state after returning from checkout. 'active' comes only from the
 * server-computed isPro; a payment status alone never activates anything.
 */
export function estadoConfirmacion(estado: EstadoPagoUsuario): EstadoConfirmacion {
  if (estado.isPro) return 'active';
  if (estado.subscriptionStatus !== null && esPagoPendiente(estado.lastPaymentStatus)) {
    return 'pending-cash';
  }
  return 'confirming';
}
