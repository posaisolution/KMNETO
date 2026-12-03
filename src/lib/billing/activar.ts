import type { MercadoPagoClient } from '@/lib/mercadopago/client';
import {
  isCanceledStatus,
  MP_STATUS_AUTHORIZED,
  MP_STATUS_CANCELED,
  MP_STATUS_PENDING,
} from '@/lib/mercadopago/constants';

// Core of "activate Pro". Never touches paidUntil: only approved payments
// (webhook/cron) extend access.

export interface ActivarUser {
  id: string;
  email: string;
  mpPreapprovalId: string | null;
}

export interface ActivarDeps {
  mp: Pick<MercadoPagoClient, 'createPreapproval' | 'getPreapproval' | 'cancelPreapproval'>;
  saveSubscription(
    userId: string,
    data: { mpPreapprovalId: string; subscriptionStatus: string },
  ): Promise<void>;
  markCancelRequested(
    userId: string,
    data: { subscriptionStatus: string; cancelRequestedAt: Date },
  ): Promise<void>;
  trialDays: number;
}

export type IniciarResult =
  | { kind: 'redirect'; url: string }
  | { kind: 'already-active'; status: string }
  | { kind: 'error' };

export type CancelarResult = { kind: 'canceled' } | { kind: 'error' };

export async function iniciarSuscripcion({
  user,
  deps,
}: {
  user: ActivarUser;
  deps: ActivarDeps;
}): Promise<IniciarResult> {
  try {
    if (user.mpPreapprovalId) {
      const existing = await deps.mp.getPreapproval(user.mpPreapprovalId);

      if (existing.status === MP_STATUS_AUTHORIZED) {
        return { kind: 'already-active', status: existing.status };
      }
      if (existing.status === MP_STATUS_PENDING && existing.init_point) {
        return { kind: 'redirect', url: existing.init_point };
      }
      // Any other state (e.g. paused) is not ours to override: avoid creating
      // a second subscription for the same driver.
      if (existing.status !== MP_STATUS_PENDING && !isCanceledStatus(existing.status)) {
        return { kind: 'error' };
      }
    }

    const created = await deps.mp.createPreapproval({
      externalReference: user.id,
      payerEmail: user.email,
      trialDays: deps.trialDays,
    });
    if (!created.init_point) return { kind: 'error' };

    await deps.saveSubscription(user.id, {
      mpPreapprovalId: created.id,
      subscriptionStatus: created.status,
    });
    return { kind: 'redirect', url: created.init_point };
  } catch (error) {
    console.error('iniciarSuscripcion failed:', error);
    return { kind: 'error' };
  }
}

export async function cancelarSuscripcion({
  user,
  deps,
  now,
}: {
  user: ActivarUser;
  deps: ActivarDeps;
  now: Date;
}): Promise<CancelarResult> {
  if (!user.mpPreapprovalId) return { kind: 'error' };

  try {
    await deps.mp.cancelPreapproval(user.mpPreapprovalId);
    await deps.markCancelRequested(user.id, {
      subscriptionStatus: MP_STATUS_CANCELED,
      cancelRequestedAt: now,
    });
    return { kind: 'canceled' };
  } catch (error) {
    console.error('cancelarSuscripcion failed:', error);
  }

  // The PUT failed: the subscription may already be cancelled inside MP.
  try {
    const existing = await deps.mp.getPreapproval(user.mpPreapprovalId);
    if (isCanceledStatus(existing.status)) {
      await deps.markCancelRequested(user.id, {
        subscriptionStatus: MP_STATUS_CANCELED,
        cancelRequestedAt: now,
      });
      return { kind: 'canceled' };
    }
  } catch (error) {
    console.error('cancelarSuscripcion status check failed:', error);
  }
  return { kind: 'error' };
}
