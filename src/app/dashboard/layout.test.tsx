import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';

import DashboardLayout from './layout';
import { auth } from '@/lib/auth';
import { getPlanUsuario } from '@/lib/billing/acceso-usuario';

vi.mock('@/lib/auth', () => ({ auth: vi.fn() }));
vi.mock('@/lib/billing/acceso-usuario', () => ({ getPlanUsuario: vi.fn() }));
vi.mock('@/lib/env', () => ({ env: { PRO_GRACE_DAYS: 3 } }));

const base = {
  isPro: false,
  paidUntil: null,
  status: null,
  inGrace: false,
  lastPaymentStatus: null,
  cancelRequestedAt: null,
};

describe('DashboardLayout', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(auth).mockResolvedValue({ user: { id: 'u1' } } as never);
  });

  it('renders children without a banner for free users who never paid', async () => {
    vi.mocked(getPlanUsuario).mockResolvedValue(base);
    render(await DashboardLayout({ children: <p>HIJO</p> }));

    expect(screen.getByText('HIJO')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('shows the payment-failed banner above the children', async () => {
    vi.mocked(getPlanUsuario).mockResolvedValue({
      ...base,
      isPro: true,
      paidUntil: new Date(Date.now() + 5 * 86400000),
      status: 'authorized',
      lastPaymentStatus: 'rejected',
    });
    render(await DashboardLayout({ children: <p>HIJO</p> }));

    expect(screen.getByRole('alert')).toHaveTextContent(/no se pudo procesar/i);
    expect(screen.getByText('HIJO')).toBeInTheDocument();
  });

  it('shows the access-lost banner', async () => {
    vi.mocked(getPlanUsuario).mockResolvedValue({
      ...base,
      paidUntil: new Date('2026-01-01T00:00:00Z'),
      status: 'canceled',
    });
    render(await DashboardLayout({ children: <p>HIJO</p> }));
    expect(screen.getByRole('status')).toHaveTextContent(/ya no tienes pro/i);
  });

  it('skips billing reads without a session', async () => {
    vi.mocked(auth).mockResolvedValue(null as never);
    render(await DashboardLayout({ children: <p>HIJO</p> }));
    expect(getPlanUsuario).not.toHaveBeenCalled();
    expect(screen.getByText('HIJO')).toBeInTheDocument();
  });
});
