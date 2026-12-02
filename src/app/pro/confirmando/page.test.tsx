import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';

import ConfirmandoPage from './page';
import { auth } from '@/lib/auth';

vi.mock('@/lib/auth', () => ({ auth: vi.fn() }));
vi.mock('@/components/pro/confirmando-panel', () => ({
  ConfirmandoPanel: () => <p>PANEL-STUB</p>,
}));
vi.mock('next/navigation', () => ({
  redirect: vi.fn((to: string) => {
    throw new Error(`REDIRECT:${to}`);
  }),
}));

describe('ConfirmandoPage', () => {
  beforeEach(() => vi.clearAllMocks());

  it('redirects to login without a session', async () => {
    vi.mocked(auth).mockResolvedValue(null as never);
    await expect(ConfirmandoPage()).rejects.toThrow('REDIRECT:/login?next=%2Fpro%2Fconfirmando');
  });

  it('renders the polling panel with a session', async () => {
    vi.mocked(auth).mockResolvedValue({ user: { id: 'u1' } } as never);
    render(await ConfirmandoPage());
    expect(screen.getByText('PANEL-STUB')).toBeInTheDocument();
  });
});
