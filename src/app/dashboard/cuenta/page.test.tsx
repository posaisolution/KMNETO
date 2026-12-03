import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';

import CuentaPage from './page';
import { auth } from '@/lib/auth';
import { getPlanUsuario } from '@/lib/billing/acceso-usuario';
import { sincronizarUsuario } from '@/lib/billing/sincronizar';

vi.mock('@/lib/auth', () => ({ auth: vi.fn() }));
vi.mock('@/lib/billing/acceso-usuario', () => ({ getPlanUsuario: vi.fn() }));
vi.mock('@/lib/env', () => ({ env: { PRO_GRACE_DAYS: 3 } }));
vi.mock('@/components/pro/cancelar-suscripcion', () => ({
  CancelarSuscripcion: ({ paidUntilLabel }: { paidUntilLabel: string | null }) => (
    <button type="button">CANCEL-STUB {paidUntilLabel}</button>
  ),
}));
vi.mock('next/navigation', () => ({
  redirect: vi.fn((to: string) => {
    throw new Error(`REDIRECT:${to}`);
  }),
}));

vi.mock('@/lib/billing/sincronizar', () => ({ sincronizarUsuario: vi.fn() }));
vi.mock('@/lib/billing/sincronizar-runtime', () => ({
  buildSincronizarDeps: vi.fn(() => ({ marker: 'deps' })),
}));

const future =new Date(Date.now() + 10 * 24 * 60 * 60 * 1000);

function plan(overrides: Partial<Awaited<ReturnType<typeof getPlanUsuario>>> = {}) {
  return {
    isPro: false,
    paidUntil: null,
    status: null,
    inGrace: false,
    lastPaymentStatus: null,
    cancelRequestedAt: null,
    ...overrides,
  };
}

describe('CuentaPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(auth).mockResolvedValue({ user: { id: 'u1' } } as never);
  });

  it('redirects to login without a session', async () => {
    vi.mocked(auth).mockResolvedValue(null as never);
    await expect(CuentaPage()).rejects.toThrow('REDIRECT:/login?next=%2Fdashboard%2Fcuenta');
  });

  it('free user: shows Gratis and the CTA to /pro, no cancel button', async () => {
    vi.mocked(getPlanUsuario).mockResolvedValue(plan());
    render(await CuentaPage());

    expect(screen.getByText('Gratis')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /activar kmneto pro/i })).toHaveAttribute('href', '/pro');
    expect(screen.queryByText(/CANCEL-STUB/)).toBeNull();
  });

  it('subscribed Pro user: shows Pro, access date and the cancel control', async () => {
    vi.mocked(getPlanUsuario).mockResolvedValue(
      plan({ isPro: true, paidUntil: future, status: 'authorized' }),
    );
    render(await CuentaPage());

    expect(screen.getByText('Pro')).toBeInTheDocument();
    expect(screen.getByText(/acceso hasta/i)).toBeInTheDocument();
    expect(screen.getByText(/CANCEL-STUB/)).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /activar kmneto pro/i })).toBeNull();
  });

  it('canceled with remaining access: shows Pro cancelado and no cancel control', async () => {
    vi.mocked(getPlanUsuario).mockResolvedValue(
      plan({
        isPro: true,
        paidUntil: future,
        status: 'canceled',
        cancelRequestedAt: new Date(),
      }),
    );
    render(await CuentaPage());

    expect(screen.getByText(/pro cancelado · acceso hasta/i)).toBeInTheDocument();
    expect(screen.queryByText(/CANCEL-STUB/)).toBeNull();
  });

  it('cancelled status (two l) without cancelRequestedAt also shows Pro cancelado', async () => {
    vi.mocked(getPlanUsuario).mockResolvedValue(
      plan({ isPro: true, paidUntil: future, status: 'cancelled' }),
    );
    render(await CuentaPage());

    expect(screen.getByText(/pro cancelado · acceso hasta/i)).toBeInTheDocument();
    expect(screen.queryByText(/CANCEL-STUB/)).toBeNull();
  });

  it('syncs the session user with MP before reading the plan, so fresh state renders', async () => {
    const order: string[] = [];
    vi.mocked(sincronizarUsuario).mockImplementation(async () => {
      order.push('sync');
      return { ok: true, state: {} as never };
    });
    vi.mocked(getPlanUsuario).mockImplementation(async () => {
      order.push('plan');
      return plan({ isPro: true, paidUntil: future, status: 'cancelled', cancelRequestedAt: new Date() });
    });
    render(await CuentaPage());

    expect(sincronizarUsuario).toHaveBeenCalledWith({
      userId: 'u1',
      deps: { marker: 'deps' },
    });
    expect(order).toEqual(['sync', 'plan']);
    expect(screen.getByText(/pro cancelado · acceso hasta/i)).toBeInTheDocument();
  });

  it('never breaks the page when the sync throws', async () => {
    vi.mocked(sincronizarUsuario).mockRejectedValue(new Error('mp down'));
    vi.mocked(getPlanUsuario).mockResolvedValue(
      plan({ isPro: true, paidUntil: future, status: 'authorized' }),
    );
    render(await CuentaPage());

    expect(screen.getByText('Pro')).toBeInTheDocument();
    expect(screen.getByText(/CANCEL-STUB/)).toBeInTheDocument();
  });
});
