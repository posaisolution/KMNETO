// Per-user Pro access, always resolved from the database (never the JWT,
// which can be stale for days). Pure core + thin Prisma/auth wrapper.

import { auth } from '@/lib/auth';
import { env } from '@/lib/env';
import { prisma } from '@/lib/prisma';

import { tienePro } from './acceso';

export interface UserBilling {
  paidUntil: Date | null;
  subscriptionStatus: string | null;
}

export interface AccesoPro {
  isPro: boolean;
  paidUntil: Date | null;
  status: string | null;
  /** Pro granted only thanks to the grace window (paidUntil already passed). */
  inGrace: boolean;
}

export type RequireProResult =
  | { ok: true; userId: string }
  | { ok: false; reason: 'auth' | 'pro' };

export function calcularAccesoPro(
  user: UserBilling,
  now: Date,
  graceDays: number,
): AccesoPro {
  const isPro = tienePro(user, now, graceDays);
  const inGrace =
    isPro && user.paidUntil !== null && now.getTime() > user.paidUntil.getTime();
  return {
    isPro,
    paidUntil: user.paidUntil,
    status: user.subscriptionStatus,
    inGrace,
  };
}

interface RequireProDeps {
  getUserId: () => Promise<string | null>;
  load: (userId: string) => Promise<UserBilling | null>;
  now: () => Date;
  graceDays: number;
}

export async function requireProCore(deps: RequireProDeps): Promise<RequireProResult> {
  const userId = await deps.getUserId();
  if (!userId) return { ok: false, reason: 'auth' };

  const user = await deps.load(userId);
  if (!user) return { ok: false, reason: 'pro' };

  const acceso = calcularAccesoPro(user, deps.now(), deps.graceDays);
  return acceso.isPro ? { ok: true, userId } : { ok: false, reason: 'pro' };
}

async function loadBilling(userId: string): Promise<UserBilling | null> {
  return prisma.user.findFirst({
    where: { id: userId, deletedAt: null },
    select: { paidUntil: true, subscriptionStatus: true },
  });
}

/** Reads the user's billing state from the database on every call. */
export async function getAccesoPro(userId: string): Promise<AccesoPro> {
  const user = await loadBilling(userId);
  return calcularAccesoPro(
    user ?? { paidUntil: null, subscriptionStatus: null },
    new Date(),
    env.PRO_GRACE_DAYS,
  );
}

/**
 * Guard for server actions and API routes returning Pro-only data.
 * Map `reason` to HTTP: 'auth' -> 401, 'pro' -> 403.
 */
export function requirePro(): Promise<RequireProResult> {
  return requireProCore({
    getUserId: async () => (await auth())?.user?.id ?? null,
    load: loadBilling,
    now: () => new Date(),
    graceDays: env.PRO_GRACE_DAYS,
  });
}

export interface PlanUsuario extends AccesoPro {
  lastPaymentStatus: string | null;
  cancelRequestedAt: Date | null;
}

/**
 * Same access computation as getAccesoPro plus the fields the plan screens
 * need (failed-payment banner, cancel state). Always read from the database.
 */
export async function getPlanUsuario(userId: string): Promise<PlanUsuario> {
  const user = await prisma.user.findFirst({
    where: { id: userId, deletedAt: null },
    select: {
      paidUntil: true,
      subscriptionStatus: true,
      lastPaymentStatus: true,
      cancelRequestedAt: true,
    },
  });
  const acceso = calcularAccesoPro(
    user ?? { paidUntil: null, subscriptionStatus: null },
    new Date(),
    env.PRO_GRACE_DAYS,
  );
  return {
    ...acceso,
    lastPaymentStatus: user?.lastPaymentStatus ?? null,
    cancelRequestedAt: user?.cancelRequestedAt ?? null,
  };
}
