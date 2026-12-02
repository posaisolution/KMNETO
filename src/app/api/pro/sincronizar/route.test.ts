import { beforeEach, describe, expect, it, vi } from 'vitest';

import { POST } from './route';
import { auth } from '@/lib/auth';
import { sincronizarUsuario } from '@/lib/billing/sincronizar';

vi.mock('@/lib/auth', () => ({ auth: vi.fn() }));
vi.mock('@/lib/env', () => ({ env: { PRO_GRACE_DAYS: 3 } }));
vi.mock('@/lib/prisma', () => ({ prisma: {} }));
vi.mock('@/lib/mercadopago/client', () => ({ mercadoPagoClient: {} }));
vi.mock('@/lib/billing/avisos-runtime', () => ({
  notifyPaymentFailed: vi.fn(),
  procesarUserSelect: {},
}));
vi.mock('@/lib/billing/sincronizar', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/billing/sincronizar')>()),
  sincronizarUsuario: vi.fn(),
}));

const state = {
  isPro: true,
  subscriptionStatus: 'authorized',
  lastPaymentStatus: 'approved',
  paidUntil: '2027-01-02T11:30:00.000Z',
};

function post(body?: unknown): Request {
  return new Request('http://localhost/api/pro/sincronizar', {
    method: 'POST',
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

describe('POST /api/pro/sincronizar', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(auth).mockResolvedValue({ user: { id: 'u1' } } as never);
    vi.mocked(sincronizarUsuario).mockResolvedValue({ ok: true, state });
  });

  it('returns 401 without a session and never syncs', async () => {
    vi.mocked(auth).mockResolvedValue(null as never);
    const res = await POST(post());
    expect(res.status).toBe(401);
    expect(sincronizarUsuario).not.toHaveBeenCalled();
  });

  it('syncs the session user only and returns the public state, uncached', async () => {
    const res = await POST(post());
    expect(res.status).toBe(200);
    expect(res.headers.get('Cache-Control')).toBe('no-store');
    expect(await res.json()).toEqual(state);
    expect(vi.mocked(sincronizarUsuario).mock.calls[0][0]).toMatchObject({ userId: 'u1' });
  });

  it('forwards a client-sent preapproval id only so the core can reject a foreign one', async () => {
    await POST(post({ preapprovalId: 'foreign' }));
    expect(vi.mocked(sincronizarUsuario).mock.calls[0][0]).toMatchObject({
      userId: 'u1',
      clientPreapprovalId: 'foreign',
    });
  });

  it('answers 400 when the core rejects a mismatching preapproval id', async () => {
    vi.mocked(sincronizarUsuario).mockResolvedValue({ ok: false, reason: 'preapproval_mismatch' });
    const res = await POST(post({ preapprovalId: 'foreign' }));
    expect(res.status).toBe(400);
    expect(res.headers.get('Cache-Control')).toBe('no-store');
  });

  it('answers 401 when the session user no longer exists', async () => {
    vi.mocked(sincronizarUsuario).mockResolvedValue({ ok: false, reason: 'not_found' });
    expect((await POST(post())).status).toBe(401);
  });

  it('flags an upstream failure with 200 and the current state, never a 500', async () => {
    vi.mocked(sincronizarUsuario).mockResolvedValue({ ok: true, state, syncError: true });
    const res = await POST(post());
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ...state, syncError: true });
  });

  it('survives an unexpected exception without a 500 leaking details', async () => {
    vi.mocked(sincronizarUsuario).mockRejectedValue(new Error('db down for a@b.com'));
    const res = await POST(post());
    expect(res.status).toBe(503);
    expect(JSON.stringify(await res.json())).not.toContain('a@b.com');
  });
});
