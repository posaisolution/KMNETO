import type { PrismaClient } from '@/generated/prisma/client';

const HISTORY_LIMIT = 50;

type Db = Pick<PrismaClient, 'periodo'>;

/**
 * Loads dashboard history. Reading is the same with or without Pro: losing Pro
 * only blocks creating and editing, never hides what was already saved.
 */
export function cargarHistorial(db: Db, userId: string) {
  return db.periodo.findMany({
    where: { userId, deletedAt: null },
    include: { imprevistos: true },
    orderBy: { fechaInicio: 'desc' },
    take: HISTORY_LIMIT,
  });
}
