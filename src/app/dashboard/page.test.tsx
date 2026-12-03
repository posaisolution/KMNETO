import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';

import DashboardPage from './page';
import { auth } from '@/lib/auth';
import { getAccesoPro } from '@/lib/billing/acceso-usuario';
import { prisma } from '@/lib/prisma';

vi.mock('@/lib/auth', () => ({ auth: vi.fn() }));
vi.mock('@/lib/billing/acceso-usuario', () => ({ getAccesoPro: vi.fn() }));
vi.mock('@/lib/actions/auth', () => ({ logoutAction: vi.fn() }));
vi.mock('@/components/dashboard/periodo-actions', () => ({
  PeriodoActions: () => null,
}));
vi.mock('@/lib/prisma', () => ({
  prisma: {
    periodo: {
      findMany: vi.fn(async () => []),
      count: vi.fn(async () => 14),
    },
  },
}));
vi.mock('next/navigation', () => ({
  redirect: vi.fn((to: string) => {
    throw new Error(`REDIRECT:${to}`);
  }),
}));

const accesoMock = vi.mocked(getAccesoPro);
const findMany = vi.mocked(prisma.periodo.findMany);
const count = vi.mocked(prisma.periodo.count);

function acceso(isPro: boolean) {
  return { isPro, paidUntil: null, status: null, inGrace: false };
}

describe('DashboardPage history gating', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(auth).mockResolvedValue({ user: { id: 'u1', name: 'Ana' } } as never);
  });

  it('caps the query at 10 and shows the hidden-count notice for non-Pro', async () => {
    accesoMock.mockResolvedValue(acceso(false));
    render(await DashboardPage());

    expect(findMany).toHaveBeenCalledWith(expect.objectContaining({ take: 10 }));
    expect(count).toHaveBeenCalled();
    expect(screen.getByText(/4 registros más con pro/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /activar kmneto pro/i })).toHaveAttribute(
      'href',
      '/pro',
    );
  });

  it('does not cap nor show the notice for Pro', async () => {
    accesoMock.mockResolvedValue(acceso(true));
    render(await DashboardPage());

    expect(findMany).toHaveBeenCalledWith(expect.objectContaining({ take: 50 }));
    expect(screen.queryByText(/registros más con pro/i)).toBeNull();
  });

  it('brand logo stays inside the app (links to /dashboard, never /)', async () => {
    accesoMock.mockResolvedValue(acceso(false));
    render(await DashboardPage());

    const logo = screen.getByRole('link', { name: 'KmNeto' });
    expect(logo).toHaveAttribute('href', '/dashboard');
  });
});
