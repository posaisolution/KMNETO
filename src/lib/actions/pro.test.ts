import { describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/auth', () => ({ auth: vi.fn() }));
vi.mock('@/lib/prisma', () => ({
  prisma: { user: { findFirst: vi.fn(), update: vi.fn() } },
}));

import { auth } from '@/lib/auth';

import { activarProAction, cancelarSuscripcionAction } from './pro';

describe('pro actions', () => {
  it('activarProAction returns auth when unauthenticated', async () => {
    vi.mocked(auth).mockResolvedValue(null as never);
    expect(await activarProAction()).toEqual({ ok: false, reason: 'auth' });
  });

  it('cancelarSuscripcionAction returns auth when unauthenticated', async () => {
    vi.mocked(auth).mockResolvedValue(null as never);
    expect(await cancelarSuscripcionAction()).toEqual({ ok: false, reason: 'auth' });
  });
});
