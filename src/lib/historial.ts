import type { PrismaClient } from '@/generated/prisma/client';

/** Free accounts see only this many most-recent saved records. */
export const FREE_HISTORY_LIMIT = 10;
const PRO_HISTORY_LIMIT = 50;

type Db = Pick<PrismaClient, 'periodo'>;

/**
 * Loads dashboard history. The cap for free users is applied in the query
 * itself (take), so hidden records never leave the database. Nothing is
 * deleted or modified: losing Pro only narrows the view.
 */
export async function cargarHistorial(db: Db, userId: string, isPro: boolean) {
  const where = { userId, deletedAt: null };
  const periodos = await db.periodo.findMany({
    where,
    include: { imprevistos: true },
    orderBy: { fechaInicio: 'desc' },
    take: isPro ? PRO_HISTORY_LIMIT : FREE_HISTORY_LIMIT,
  });
  const total = isPro ? 0 : await db.periodo.count({ where });
  return { periodos, ocultos: Math.max(0, total - FREE_HISTORY_LIMIT) };
}
