import { describe, expect, it, vi } from 'vitest';

import { FREE_HISTORY_LIMIT, cargarHistorial } from './historial';

function fakePrisma(total: number) {
  return {
    periodo: {
      findMany: vi.fn(async () => [] as unknown[]),
      count: vi.fn(async () => total),
    },
  };
}

describe('cargarHistorial', () => {
  it('limits the query to 10 records for non-Pro and counts hidden ones', async () => {
    const db = fakePrisma(14);
    const r = await cargarHistorial(db as never, 'u1', false);
    expect(db.periodo.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        take: FREE_HISTORY_LIMIT,
        where: { userId: 'u1', deletedAt: null },
      }),
    );
    expect(FREE_HISTORY_LIMIT).toBe(10);
    expect(r.ocultos).toBe(4);
  });

  it('reports zero hidden when non-Pro has 10 or fewer', async () => {
    const r = await cargarHistorial(fakePrisma(7) as never, 'u1', false);
    expect(r.ocultos).toBe(0);
  });

  it('uses the full (50) window for Pro and never counts hidden', async () => {
    const db = fakePrisma(80);
    const r = await cargarHistorial(db as never, 'u1', true);
    expect(db.periodo.findMany).toHaveBeenCalledWith(expect.objectContaining({ take: 50 }));
    expect(db.periodo.count).not.toHaveBeenCalled();
    expect(r.ocultos).toBe(0);
  });
});
