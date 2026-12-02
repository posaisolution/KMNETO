// Subscription re-sync cron. Host-agnostic: Vercel Cron, a Coolify scheduled
// task or a system cron can all call it.
//
//   curl -fsS -H "Authorization: Bearer $CRON_SECRET" \
//     https://<app-host>/api/cron/revisar-suscripciones
//
// Vercel Cron sends exactly that header when CRON_SECRET is set. If CRON_SECRET
// is not configured the route always answers 401 (it never runs unauthenticated).

import { timingSafeEqual } from 'node:crypto';

import type { MpPreapproval } from '@/lib/mercadopago/client';
import { isCanceledStatus } from '@/lib/mercadopago/constants';

import type { UserUpdate } from './procesar-notificacion';

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const WINDOW_DAYS = 3;
const BATCH_LIMIT = 200;
/** Stop starting new users after this much time (hosts usually cut near 60s). */
const TIME_BUDGET_MS = 50_000;

export interface CronUser {
  id: string;
  mpPreapprovalId: string | null;
  subscriptionStatus: string | null;
  paidUntil: Date | null;
  cancelRequestedAt: Date | null;
}

export interface CronDeps {
  /** CRON_SECRET; undefined or empty rejects every request. */
  secret: string | undefined;
  now(): Date;
  /** Monotonic millis, injectable for the time budget. */
  clock(): number;
  findCandidates(args: { now: Date; limit: number }): Promise<CronUser[]>;
  getPreapproval(id: string): Promise<Pick<MpPreapproval, 'status'>>;
  updateUser(userId: string, data: Pick<UserUpdate, 'subscriptionStatus' | 'cancelRequestedAt'>): Promise<void>;
  /** Returns how many missed payments were processed. */
  recoverPayments(preapprovalId: string, now: Date): Promise<number>;
  /** Optional fail-open hook: sends access-lost notices, returns how many were sent. */
  avisarAccesoPerdido?(now: Date): Promise<number>;
}

/** Prisma `where` for the candidates (kept here so it is testable and shared). */
export function buildCandidateWhere(now: Date) {
  const cutoff = new Date(now.getTime() + WINDOW_DAYS * MS_PER_DAY);
  return {
    mpPreapprovalId: { not: null },
    deletedAt: null,
    AND: [
      { OR: [{ paidUntil: null }, { paidUntil: { lte: cutoff } }] },
      // Skip canceled subscriptions already past paidUntil (nothing left to sync).
      // Explicit null branch: SQL NOT IN excludes NULL statuses.
      {
        OR: [
          { subscriptionStatus: null },
          { subscriptionStatus: { notIn: ['canceled', 'cancelled'] } },
          { paidUntil: null },
          { paidUntil: { gte: now } },
        ],
      },
    ],
  };
}

export function isCandidate(user: CronUser, now: Date): boolean {
  if (!user.mpPreapprovalId) return false;
  const paidUntil = user.paidUntil;
  if (paidUntil && paidUntil.getTime() > now.getTime() + WINDOW_DAYS * MS_PER_DAY) return false;
  if (isCanceledStatus(user.subscriptionStatus) && paidUntil && paidUntil.getTime() < now.getTime()) {
    return false;
  }
  return true;
}

/**
 * Per-user status step shared by the cron and the on-demand sync: what to
 * store given the preapproval status MP reports. paidUntil is never touched
 * here: only approved payments move it.
 */
export function buildPreapprovalUpdate(
  preapprovalStatus: string,
  user: Pick<CronUser, 'subscriptionStatus' | 'cancelRequestedAt'>,
  now: Date,
): Pick<UserUpdate, 'subscriptionStatus' | 'cancelRequestedAt'> {
  const data: Pick<UserUpdate, 'subscriptionStatus' | 'cancelRequestedAt'> = {};
  if (preapprovalStatus !== user.subscriptionStatus) {
    data.subscriptionStatus = preapprovalStatus;
  }
  if (isCanceledStatus(preapprovalStatus) && !user.cancelRequestedAt) {
    data.cancelRequestedAt = now;
  }
  return data;
}

function authorized(request: Request, secret: string | undefined): boolean {
  if (!secret) return false;
  const header = request.headers.get('authorization') ?? '';
  const expected = Buffer.from(`Bearer ${secret}`);
  const received = Buffer.from(header);
  // Length is not secret; timingSafeEqual requires equal lengths.
  return received.length === expected.length && timingSafeEqual(received, expected);
}

function json(body: unknown, status = 200): Response {
  return Response.json(body, { status, headers: { 'cache-control': 'no-store' } });
}

export async function handleCronRequest(request: Request, deps: CronDeps): Promise<Response> {
  if (!authorized(request, deps.secret)) return json({ error: 'unauthorized' }, 401);

  const now = deps.now();
  const started = deps.clock();
  const found = await deps.findCandidates({ now, limit: BATCH_LIMIT });
  const users = found.filter((user) => isCandidate(user, now));

  let checked = 0;
  let updated = 0;
  let errors = 0;

  for (const user of users) {
    if (deps.clock() - started >= TIME_BUDGET_MS) break;
    checked += 1;
    const preapprovalId = user.mpPreapprovalId as string;
    let changed = false;

    try {
      const preapproval = await deps.getPreapproval(preapprovalId);
      const data = buildPreapprovalUpdate(preapproval.status, user, now);
      if (Object.keys(data).length > 0) {
        await deps.updateUser(user.id, data);
        changed = true;
      }
    } catch {
      errors += 1;
    }

    // Recovery is independent of status sync: a failure in one keeps the other.
    try {
      if ((await deps.recoverPayments(preapprovalId, now)) > 0) changed = true;
    } catch {
      errors += 1;
    }

    if (changed) updated += 1;
  }

  let avisos: number | undefined;
  if (deps.avisarAccesoPerdido) {
    try {
      avisos = await deps.avisarAccesoPerdido(now);
    } catch {
      errors += 1;
    }
  }

  const remaining = users.length - checked;
  return json({
    checked,
    updated,
    errors,
    ...(remaining > 0 ? { remaining } : {}),
    ...(avisos !== undefined ? { avisos } : {}),
  });
}
