// On-demand sync of ONE user's subscription with Mercado Pago, used while the
// user waits on /pro/confirmando. The webhook is never the only path.
//
// It reuses the cron's per-user steps (status sync + payment recovery), so the
// rules are identical: only an approved payment extends paidUntil, from the
// payment's own date. The preapproval id always comes from the DB, never from
// the client.

import type { MpPreapproval } from '@/lib/mercadopago/client';
import { isCanceledStatus } from '@/lib/mercadopago/constants';

import { tienePro } from './acceso';
import { buildPreapprovalUpdate } from './cron-handler';
import { toEstadoPro, type EstadoProPublico } from './estado-pro';
import type { UserUpdate } from './procesar-notificacion';

/** Minimum gap between two syncs of the same user (shared across serverless instances via the DB). */
export const SYNC_MIN_INTERVAL_MS = 10_000;

export interface SyncUser {
  id: string;
  mpPreapprovalId: string | null;
  subscriptionStatus: string | null;
  paidUntil: Date | null;
  lastPaymentStatus: string | null;
  lastPaymentAt: Date | null;
  cancelRequestedAt: Date | null;
}

export interface SincronizarDeps {
  now(): Date;
  graceDays: number;
  /** Must filter deletedAt: null. */
  loadUser(userId: string): Promise<SyncUser | null>;
  /**
   * Atomic throttle: true only for the one caller that moved lastSyncAt forward
   * (it was null or older than `minIntervalMs`).
   */
  claimSync(userId: string, now: Date, minIntervalMs: number): Promise<boolean>;
  getPreapproval(id: string): Promise<Pick<MpPreapproval, 'status'>>;
  updateUser(
    userId: string,
    data: Pick<UserUpdate, 'subscriptionStatus' | 'cancelRequestedAt'>,
  ): Promise<void>;
  recoverPayments(preapprovalId: string, now: Date): Promise<number>;
}

export type SincronizarResult =
  | { ok: true; state: EstadoProPublico; syncError?: true }
  | { ok: false; reason: 'not_found' | 'preapproval_mismatch' };

function stateOf(user: SyncUser, now: Date, graceDays: number): EstadoProPublico {
  return toEstadoPro({
    isPro: tienePro(user, now, graceDays),
    status: user.subscriptionStatus,
    lastPaymentStatus: user.lastPaymentStatus,
    paidUntil: user.paidUntil,
  });
}

export async function sincronizarUsuario({
  userId,
  clientPreapprovalId,
  deps,
}: {
  userId: string;
  /** Untrusted. Ignored for lookups; a mismatch with the stored id rejects the call. */
  clientPreapprovalId?: string | null;
  deps: SincronizarDeps;
}): Promise<SincronizarResult> {
  const now = deps.now();
  const user = await deps.loadUser(userId);
  if (!user) return { ok: false, reason: 'not_found' };

  if (clientPreapprovalId != null && clientPreapprovalId !== user.mpPreapprovalId) {
    return { ok: false, reason: 'preapproval_mismatch' };
  }

  const current = () => stateOf(user, now, deps.graceDays);
  const preapprovalId = user.mpPreapprovalId;
  if (!preapprovalId) return { ok: true, state: current() };

  // Cost guard: a Pro user whose subscription is already cancelled has nothing more to learn.
  // Other Pro states are still checked (throttled) so a cancellation made inside MP is detected.
  if (current().isPro && isCanceledStatus(user.subscriptionStatus)) {
    return { ok: true, state: current() };
  }

  if (!(await deps.claimSync(user.id, now, SYNC_MIN_INTERVAL_MS))) {
    return { ok: true, state: current() };
  }

  let syncError = false;

  try {
    const preapproval = await deps.getPreapproval(preapprovalId);
    const data = buildPreapprovalUpdate(preapproval.status, user, now);
    if (Object.keys(data).length > 0) await deps.updateUser(user.id, data);
  } catch {
    syncError = true;
  }

  // Independent of the status sync: a failure in one keeps the other.
  try {
    await deps.recoverPayments(preapprovalId, now);
  } catch {
    syncError = true;
  }

  let fresh: SyncUser | null = null;
  try {
    fresh = await deps.loadUser(user.id);
  } catch {
    syncError = true;
  }
  const state = stateOf(fresh ?? user, now, deps.graceDays);
  return syncError ? { ok: true, state, syncError: true } : { ok: true, state };
}
