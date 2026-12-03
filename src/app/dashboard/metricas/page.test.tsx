import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';

import MetricasPage from './page';
import { auth } from '@/lib/auth';
import { getAccesoPro } from '@/lib/billing/acceso-usuario';
import { prisma } from '@/lib/prisma';

vi.mock('@/lib/auth', () => ({ auth: vi.fn() }));
vi.mock('@/lib/billing/acceso-usuario', () => ({ getAccesoPro: vi.fn() }));
vi.mock('@/lib/prisma', () => ({
  prisma: { periodo: { findMany: vi.fn(async () => []) } },
}));
vi.mock('next/navigation', () => ({
  redirect: vi.fn((to: string) => {
    throw new Error(`REDIRECT:${to}`);
  }),
}));

const authMock = vi.mocked(auth);
const accesoMock = vi.mocked(getAccesoPro);
const findMany = vi.mocked(prisma.periodo.findMany);

function acceso(isPro: boolean) {
  return { isPro, paidUntil: null, status: null, inGrace: false };
}

describe('MetricasPage gating', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    authMock.mockResolvedValue({ user: { id: 'u1' } } as never);
  });

  it('shows the lock and never queries metrics for non-Pro users', async () => {
    accesoMock.mockResolvedValue(acceso(false));
    render(await MetricasPage());

    expect(findMany).not.toHaveBeenCalled();
    expect(screen.getByRole('link', { name: /activar kmneto pro/i })).toHaveAttribute(
      'href',
      '/pro',
    );
  });

  it('queries metrics for Pro users', async () => {
    accesoMock.mockResolvedValue(acceso(true));
    render(await MetricasPage());

    expect(findMany).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('link', { name: /activar kmneto pro/i })).toBeNull();
  });

  it('redirects to login without a session', async () => {
    authMock.mockResolvedValue(null as never);
    await expect(MetricasPage()).rejects.toThrow('REDIRECT:/login?next=%2Fdashboard%2Fmetricas');
    expect(findMany).not.toHaveBeenCalled();
  });

  it('brand logo links to /dashboard, never /', async () => {
    accesoMock.mockResolvedValue(acceso(true));
    const { container } = render(await MetricasPage());

    expect(container.querySelector('a[href="/"]')).toBeNull();
    expect(screen.getByRole('link', { name: 'KmNeto' })).toHaveAttribute('href', '/dashboard');
  });
});
