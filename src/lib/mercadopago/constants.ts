// Single source of truth for the Pro plan and the Mercado Pago API base.

import { PRECIO_PRO_MXN } from '@/lib/billing/precio-pro';

export const MP_API_BASE = 'https://api.mercadopago.com';

export const PRO_PLAN = {
  name: 'KmNeto Pro',
  amount: PRECIO_PRO_MXN,
  currency: 'MXN',
  frequency: 1,
  frequencyType: 'months',
} as const;

/** Return path after the checkout; the page itself is built in T7. */
export const PRO_BACK_PATH = '/pro/confirmando';

/** Preapproval statuses the app reasons about; everything else is opaque. */
export const MP_STATUS_PENDING = 'pending';
export const MP_STATUS_AUTHORIZED = 'authorized';
// Mercado Pago accepts (and returns) "cancelled" with two l's; "canceled" is
// rejected on PUT. Older rows may still hold the single-l spelling.
export const MP_STATUS_CANCELED = 'cancelled';
const MP_STATUS_CANCELED_LEGACY = 'canceled';

export function isCanceledStatus(status: string | null | undefined): boolean {
  return status === MP_STATUS_CANCELED || status === MP_STATUS_CANCELED_LEGACY;
}
