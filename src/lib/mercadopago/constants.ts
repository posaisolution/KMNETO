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
export const MP_STATUS_CANCELED = 'canceled';
const MP_STATUS_CANCELLED_ALT = 'cancelled';

export function isCanceledStatus(status: string | null | undefined): boolean {
  return status === MP_STATUS_CANCELED || status === MP_STATUS_CANCELLED_ALT;
}
