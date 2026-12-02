// Recovers payments whose webhook was missed. It only lists the subscription's
// authorized payments and feeds each one through the same processing as the
// webhook (procesarNotificacion): only an approved payment extends paidUntil,
// from the payment's own date. Nothing here decides access on its own.
//
// Endpoint (official docs, "Search authorized payments"):
// https://www.mercadopago.com.mx/developers/es/reference/subscriptions/_authorized_payments_search/get
// ASSUMPTION TO VERIFY IN SANDBOX: ordering of `results` is unspecified, so the
// newest ones are picked client-side by date_created.

import type { MercadoPagoClient } from '@/lib/mercadopago/client';

import {
  NOTIFICATION_TYPE_AUTHORIZED_PAYMENT,
  procesarNotificacion,
  type ProcesarDeps,
} from './procesar-notificacion';

/** A monthly plan: a handful of recent invoices is enough to catch up. */
const MAX_PAYMENTS = 6;

export type RecuperarDeps = Omit<ProcesarDeps, 'mp'> & {
  mp: ProcesarDeps['mp'] & Pick<MercadoPagoClient, 'searchAuthorizedPayments'>;
};

function createdAt(resource: Record<string, unknown>): number {
  const value = resource.date_created;
  const time = typeof value === 'string' ? new Date(value).getTime() : NaN;
  return Number.isNaN(time) ? 0 : time;
}

/** Returns how many authorized payments were processed. */
export async function recuperarPagos({
  preapprovalId,
  now,
  deps,
}: {
  preapprovalId: string;
  now: Date;
  deps: RecuperarDeps;
}): Promise<number> {
  const found = await deps.mp.searchAuthorizedPayments(preapprovalId);
  const recent = found
    .filter((item) => item.id !== undefined && item.id !== null)
    .sort((a, b) => createdAt(b) - createdAt(a))
    .slice(0, MAX_PAYMENTS);

  let processed = 0;
  // Oldest first so lastPaymentAt ends on the newest payment.
  for (const item of recent.reverse()) {
    await procesarNotificacion({
      type: NOTIFICATION_TYPE_AUTHORIZED_PAYMENT,
      resourceId: String(item.id),
      deps,
      now,
    });
    processed += 1;
  }
  return processed;
}
