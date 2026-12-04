import { describe, expect, it, vi } from 'vitest';

import { cargarHistorial } from './historial';

describe('cargarHistorial', () => {
  it('loads the 50 most recent records of the signed-in driver, with or without Pro', async () => {
    const rows = [{ id: 'p1' }];
    const db = { periodo: { findMany: vi.fn(async () => rows) } };

    expect(await cargarHistorial(db as never, 'u1')).toBe(rows);
    expect(db.periodo.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        take: 50,
        where: { userId: 'u1', deletedAt: null },
        orderBy: { fechaInicio: 'desc' },
      }),
    );
  });
});
