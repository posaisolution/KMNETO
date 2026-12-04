import { describe, expect, it, vi } from 'vitest';

import { cargarHistorial } from './historial';

describe('cargarHistorial', () => {
  it('loads every saved record of the signed-in driver, newest first, without a cap', async () => {
    const rows = [{ id: 'p1' }];
    const db = { periodo: { findMany: vi.fn(async () => rows) } };

    expect(await cargarHistorial(db as never, 'u1')).toBe(rows);
    expect(db.periodo.findMany).toHaveBeenCalledWith({
      where: { userId: 'u1', deletedAt: null },
      include: { imprevistos: true },
      orderBy: { fechaInicio: 'desc' },
    });
  });
});
