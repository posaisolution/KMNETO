import { beforeEach, describe, expect, it, vi } from 'vitest';

import { GET } from './route';
import { requirePro } from '@/lib/billing/acceso-usuario';
import { prisma } from '@/lib/prisma';

vi.mock('@/lib/billing/acceso-usuario', () => ({ requirePro: vi.fn() }));
vi.mock('@/lib/prisma', () => ({
  prisma: { periodo: { findMany: vi.fn(async () => []) } },
}));

const requireProMock = vi.mocked(requirePro);
const findMany = vi.mocked(prisma.periodo.findMany);

function fila(overrides: Record<string, unknown> = {}) {
  return {
    id: 'p1',
    tipo: 'dia',
    fechaInicio: new Date(2026, 11, 14, 12),
    plataforma: 'UBER',
    viajes: 10,
    horasConectado: 8,
    km: 100,
    ingresoPlataforma: 900,
    propinasYEfectivo: 50,
    rentaPeriodo: 100,
    celularRecargasPeriodo: 20,
    gastoRealGasolina: 200,
    rendimientoKmPorLitro: null,
    precioLitro: null,
    otrosGastosPeriodo: 30,
    imprevistosModo: 'reales',
    imprevistos: [],
    ...overrides,
  };
}

const get = (query = '') =>
  GET(new Request(`http://localhost/dashboard/metricas/exportar${query}`));

describe('GET /dashboard/metricas/exportar', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    requireProMock.mockResolvedValue({ ok: true, userId: 'u1' });
    findMany.mockResolvedValue([] as never);
  });

  it('returns 401 without a session and never queries data', async () => {
    requireProMock.mockResolvedValue({ ok: false, reason: 'auth' });
    const res = await get('?p=mes');
    expect(res.status).toBe(401);
    expect(await res.text()).not.toContain('Fecha');
    expect(findMany).not.toHaveBeenCalled();
  });

  it('returns 403 for non-Pro users and never queries data', async () => {
    requireProMock.mockResolvedValue({ ok: false, reason: 'pro' });
    const res = await get('?p=mes');
    expect(res.status).toBe(403);
    expect(await res.text()).not.toContain('Fecha');
    expect(findMany).not.toHaveBeenCalled();
  });

  it('filters by userId, deletedAt and the selected range', async () => {
    await get('?p=mes-anterior');
    expect(findMany).toHaveBeenCalledTimes(1);
    const args = findMany.mock.calls[0][0] as {
      where: { userId: string; deletedAt: null; fechaInicio: { gte: Date; lt: Date } };
      take: number;
    };
    expect(args.where.userId).toBe('u1');
    expect(args.where.deletedAt).toBeNull();
    expect(args.where.fechaInicio.gte).toBeInstanceOf(Date);
    expect(args.where.fechaInicio.lt).toBeInstanceOf(Date);
    expect(args.take).toBe(1000);
  });

  it('falls back to 7d when the period is invalid', async () => {
    const res = await get('?p=nope');
    expect(res.headers.get('Content-Disposition')).toMatch(/kmneto-7d-\d{4}-\d{2}-\d{2}\.csv/);
  });

  it('sends the CSV with BOM, headers and engine values', async () => {
    findMany.mockResolvedValue([fila()] as never);
    const res = await get('?p=7d');

    expect(res.status).toBe(200);
    expect(res.headers.get('Content-Type')).toBe('text/csv; charset=utf-8');
    expect(res.headers.get('Content-Disposition')).toMatch(
      /^attachment; filename="kmneto-7d-\d{4}-\d{2}-\d{2}\.csv"$/,
    );
    expect(res.headers.get('Cache-Control')).toBe('no-store');

    const bytes = new Uint8Array(await res.arrayBuffer());
    expect([...bytes.slice(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);

    const text = new TextDecoder('utf-8', { ignoreBOM: true }).decode(bytes);
    const lineas = text.split('\r\n');
    expect(lineas[0]).toBe(
      '\uFEFFFecha,Tipo,Plataforma,Viajes,Horas conectado,Kilómetros,Ingreso de la plataforma,Propinas y efectivo,Gasolina,Renta,Celular y recargas,Imprevistos,Otros gastos,Ingreso total,Costo total,Neto,Neto por hora,Neto por km',
    );
    // ingreso 900 + 50 = 950; costo 200 + 100 + 20 + 30 = 350; neto 600;
    // 600 / 8 h = 75; 600 / 100 km = 6.
    expect(lineas[1]).toBe(
      '2026-12-14,Un día,Uber,10,8.00,100.00,900.00,50.00,200.00,100.00,20.00,0.00,30.00,950.00,350.00,600.00,75.00,6.00',
    );
    expect(lineas[2]).toBe('');
  });

  it('leaves empty cells when hours were not captured (no NaN or Infinity)', async () => {
    findMany.mockResolvedValue([
      fila({ horasConectado: null, plataforma: null, km: 0, tipo: 'semana' }),
    ] as never);
    const text = await (await get()).text();
    const fila1 = text.split('\r\n')[1];
    expect(fila1).not.toMatch(/NaN|Infinity/);
    expect(fila1.startsWith('2026-12-14,Una semana,,10,,0.00,')).toBe(true);
    expect(fila1.endsWith(',,')).toBe(true);
  });
});
