import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';

import ProPage from './page';
import { auth } from '@/lib/auth';
import { getAccesoPro } from '@/lib/billing/acceso-usuario';

vi.mock('@/lib/auth', () => ({ auth: vi.fn() }));
vi.mock('@/lib/billing/acceso-usuario', () => ({ getAccesoPro: vi.fn() }));
vi.mock('@/components/pro/activar-pro', () => ({
  ActivarPro: ({ autoStart }: { autoStart: boolean }) => (
    <button type="button" data-autostart={String(autoStart)}>
      ACTIVAR-STUB
    </button>
  ),
}));

const acceso = (isPro: boolean) => ({ isPro, paidUntil: null, status: null, inGrace: false });

function load(search: { auto?: string } = {}) {
  return ProPage({ searchParams: Promise.resolve(search) });
}

describe('ProPage', () => {
  beforeEach(() => vi.clearAllMocks());

  it('shows benefits and price to everybody', async () => {
    vi.mocked(auth).mockResolvedValue(null as never);
    render(await load());

    expect(screen.getByText(/historial completo/i)).toBeInTheDocument();
    expect(screen.getByText(/mejores días y horarios/i)).toBeInTheDocument();
    expect(screen.getByText(/meta semanal/i)).toBeInTheDocument();
    expect(screen.getByText('$149 MXN al mes · cancela cuando quieras')).toBeInTheDocument();
  });

  it('without session: CTA to register with next, plus login link; no billing read', async () => {
    vi.mocked(auth).mockResolvedValue(null as never);
    render(await load());

    expect(screen.getByRole('link', { name: /activar kmneto pro/i })).toHaveAttribute(
      'href',
      '/registro?next=/pro%3Fauto%3D1',
    );
    expect(screen.getByRole('link', { name: /ya tengo cuenta/i })).toHaveAttribute(
      'href',
      '/login?next=/pro%3Fauto%3D1',
    );
    expect(getAccesoPro).not.toHaveBeenCalled();
  });

  it('logged in and not Pro: renders the activation component, autoStart off by default', async () => {
    vi.mocked(auth).mockResolvedValue({ user: { id: 'u1' } } as never);
    vi.mocked(getAccesoPro).mockResolvedValue(acceso(false));
    render(await load());

    expect(screen.getByRole('button', { name: 'ACTIVAR-STUB' })).toHaveAttribute(
      'data-autostart',
      'false',
    );
  });

  it('logged in and not Pro with ?auto=1: autoStart on', async () => {
    vi.mocked(auth).mockResolvedValue({ user: { id: 'u1' } } as never);
    vi.mocked(getAccesoPro).mockResolvedValue(acceso(false));
    render(await load({ auto: '1' }));

    expect(screen.getByRole('button', { name: 'ACTIVAR-STUB' })).toHaveAttribute(
      'data-autostart',
      'true',
    );
  });

  it('logged in and not Pro: offers to continue without Pro', async () => {
    vi.mocked(auth).mockResolvedValue({ user: { id: 'u1' } } as never);
    vi.mocked(getAccesoPro).mockResolvedValue(acceso(false));
    render(await load());

    expect(screen.getByRole('link', { name: /seguir sin pro/i })).toHaveAttribute(
      'href',
      '/dashboard',
    );
  });

  it.each([null, { user: { id: 'u1' } }])(
    'hides "Seguir sin Pro" for anonymous visitors and Pro users (%o)',
    async (session) => {
      vi.mocked(auth).mockResolvedValue(session as never);
      vi.mocked(getAccesoPro).mockResolvedValue(acceso(true));
      render(await load());

      expect(screen.queryByRole('link', { name: /seguir sin pro/i })).toBeNull();
    },
  );

  it('already Pro: shows status and a link to the account, never the activation', async () => {
    vi.mocked(auth).mockResolvedValue({ user: { id: 'u1' } } as never);
    vi.mocked(getAccesoPro).mockResolvedValue(acceso(true));
    render(await load({ auto: '1' }));

    expect(screen.getByText(/ya eres pro/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /ver mi cuenta/i })).toHaveAttribute(
      'href',
      '/dashboard/cuenta',
    );
    expect(screen.queryByRole('button', { name: 'ACTIVAR-STUB' })).toBeNull();
  });
});
