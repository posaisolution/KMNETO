// Core of the Mercado Pago webhook. The notification is only a pointer
// (type + id): every decision comes from the API response, never the payload.
//
// ASSUMPTIONS TO VERIFY IN SANDBOX (not confirmed in the MP docs):
//  1. GET /authorized_payments/{id} response shape. Read defensively:
//     `preapproval_id`, `payment: { id, status }`, `status`, `date_approved`,
//     `date_created`, `external_reference`. If it references a payment id, the
//     payment is fetched with GET /v1/payments/{id} for the authoritative state.
//  2. Payment status values. Only the exact string `approved` extends access;
//     everything else (pending, in_process, rejected, cancelled, refunded,
//     charged_back, ...) is recorded in lastPaymentStatus and never extends.
//  3. Payment fields `date_approved` / `date_created` (ISO 8601) and that
//     `external_reference` (user id) or `preapproval_id` is present on payments
//     created by a subscription. Unresolvable users end as 'unresolved'.
//  4. Preapproval status strings are stored as-is (`canceled` per the docs; the
//     double-l spelling is tolerated).
//
// Known limitation: read-modify-write of paidUntil is not atomic. extenderPaidUntil
// is monotonic (max), so a lost update at worst delays an extension until the
// cron re-sync (T5).

import type { MercadoPagoClient, MpResource } from '@/lib/mercadopago/client';
import { isCanceledStatus } from '@/lib/mercadopago/constants';

import { ESTADO_PAGO_APROBADO, extenderPaidUntil } from './acceso';
import { clavePagoFallido } from './avisos';
import { esPagoFallido } from './estados-pago';

export const NOTIFICATION_TYPE_PREAPPROVAL = 'subscription_preapproval';
export const NOTIFICATION_TYPE_AUTHORIZED_PAYMENT = 'subscription_authorized_payment';
export const NOTIFICATION_TYPE_PAYMENT = 'payment';

export const RESULT_OK = 'ok';
export const RESULT_IGNORED = 'ignored';
export const RESULT_UNRESOLVED = 'unresolved';

export interface ProcesarUser {
  id: string;
  paidUntil: Date | null;
  cancelRequestedAt: Date | null;
  lastPaymentAt: Date | null;
  /** Only needed for payment-failed notices. */
  email?: string | null;
  lastBillingNotice?: string | null;
}

export interface UserUpdate {
  subscriptionStatus?: string;
  cancelRequestedAt?: Date;
  paidUntil?: Date;
  lastPaymentStatus?: string;
  lastPaymentAt?: Date;
}

export interface ProcesarDeps {
  mp: Pick<MercadoPagoClient, 'getPreapproval' | 'getAuthorizedPayment' | 'getPayment'>;
  findUserByPreapprovalId(preapprovalId: string): Promise<ProcesarUser | null>;
  findUserById(userId: string): Promise<ProcesarUser | null>;
  updateUser(userId: string, data: UserUpdate): Promise<void>;
  /** Optional fail-open hook: emails the user about a failed payment (dedupes by key). */
  notifyPaymentFailed?(user: ProcesarUser, key: string): Promise<void>;
}

function asString(value: unknown): string | null {
  if (typeof value === 'string' && value.trim() !== '') return value;
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  return null;
}

function asDate(value: unknown): Date | null {
  if (typeof value !== 'string' && typeof value !== 'number') return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

async function resolveUser(
  deps: ProcesarDeps,
  refs: { preapprovalId?: string | null; externalReference?: string | null },
): Promise<ProcesarUser | null> {
  if (refs.preapprovalId) {
    const user = await deps.findUserByPreapprovalId(refs.preapprovalId);
    if (user) return user;
  }
  if (refs.externalReference) {
    return deps.findUserById(refs.externalReference);
  }
  return null;
}

async function procesarPreapproval(
  resourceId: string,
  deps: ProcesarDeps,
  now: Date,
): Promise<string> {
  const preapproval = await deps.mp.getPreapproval(resourceId);
  const user = await resolveUser(deps, {
    preapprovalId: asString(preapproval.id) ?? resourceId,
    externalReference: asString(preapproval.external_reference),
  });
  if (!user) return RESULT_UNRESOLVED;

  const data: UserUpdate = { subscriptionStatus: preapproval.status };
  if (isCanceledStatus(preapproval.status) && !user.cancelRequestedAt) {
    data.cancelRequestedAt = now;
  }
  // paidUntil is deliberately never touched here: cancel keeps access until it.
  await deps.updateUser(user.id, data);
  return RESULT_OK;
}

interface PaymentOutcome {
  id: string | null;
  status: string;
  date: Date | null;
}

async function aplicarPago(
  user: ProcesarUser,
  outcome: PaymentOutcome,
  deps: ProcesarDeps,
): Promise<void> {
  const data: UserUpdate = {};

  // Do not let a late replay of an older payment overwrite newer "last payment" info.
  const isStale = outcome.date && user.lastPaymentAt && outcome.date < user.lastPaymentAt;
  if (!isStale) {
    data.lastPaymentStatus = outcome.status;
    if (outcome.date) data.lastPaymentAt = outcome.date;
  }

  if (outcome.status === ESTADO_PAGO_APROBADO) {
    if (!outcome.date) {
      throw new Error('approved payment without a usable date');
    }
    const next = extenderPaidUntil(user.paidUntil, outcome.date, outcome.status);
    if (next && next.getTime() !== user.paidUntil?.getTime()) data.paidUntil = next;
  }

  if (Object.keys(data).length > 0) await deps.updateUser(user.id, data);

  if (!isStale && esPagoFallido(outcome.status) && deps.notifyPaymentFailed) {
    try {
      await deps.notifyPaymentFailed(
        user,
        clavePagoFallido({ paymentId: outcome.id, status: outcome.status, date: outcome.date }),
      );
    } catch {
      // Fail-open: an email problem never changes the processing result.
    }
  }
}

function readPayment(resource: MpResource): PaymentOutcome {
  return {
    id: asString(resource.id),
    status: asString(resource.status) ?? 'unknown',
    date: asDate(resource.date_approved) ?? asDate(resource.date_created),
  };
}

async function procesarPago(resourceId: string, deps: ProcesarDeps): Promise<string> {
  const payment = await deps.mp.getPayment(resourceId);
  const user = await resolveUser(deps, {
    preapprovalId: asString(payment.preapproval_id),
    externalReference: asString(payment.external_reference),
  });
  if (!user) return RESULT_UNRESOLVED;

  await aplicarPago(user, readPayment(payment), deps);
  return RESULT_OK;
}

async function procesarPagoAutorizado(resourceId: string, deps: ProcesarDeps): Promise<string> {
  const authorized = await deps.mp.getAuthorizedPayment(resourceId);
  const user = await resolveUser(deps, {
    preapprovalId: asString(authorized.preapproval_id),
    externalReference: asString(authorized.external_reference),
  });
  if (!user) return RESULT_UNRESOLVED;

  // The authorized payment may reference the real payment: that one is authoritative.
  const paymentId = asString(asRecord(authorized.payment)?.id);
  if (paymentId) {
    const payment = await deps.mp.getPayment(paymentId);
    await aplicarPago(user, readPayment(payment), deps);
  } else {
    await aplicarPago(user, readPayment(authorized), deps);
  }
  return RESULT_OK;
}

export async function procesarNotificacion({
  type,
  resourceId,
  deps,
  now,
}: {
  type: string;
  resourceId: string;
  deps: ProcesarDeps;
  now: Date;
}): Promise<string> {
  switch (type) {
    case NOTIFICATION_TYPE_PREAPPROVAL:
      return procesarPreapproval(resourceId, deps, now);
    case NOTIFICATION_TYPE_AUTHORIZED_PAYMENT:
      return procesarPagoAutorizado(resourceId, deps);
    case NOTIFICATION_TYPE_PAYMENT:
      return procesarPago(resourceId, deps);
    default:
      return RESULT_IGNORED;
  }
}
