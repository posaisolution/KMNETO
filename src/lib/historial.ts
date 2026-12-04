import type { PrismaClient } from '@/generated/prisma/client';

type Db = Pick<PrismaClient, 'periodo'>;

/**
 * Loads the whole dashboard history (no cap, no pagination). Reading is the same with or without Pro: losing Pro
 * only blocks creating and editing, never hides what was already saved.
 */
export function cargarHistorial(db: Db, userId: string) {
  return db.periodo.findMany({
    where: { userId, deletedAt: null },
    include: { imprevistos: true },
    orderBy: { fechaInicio: 'desc' },
  });
}
