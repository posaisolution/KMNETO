import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/auth', () => ({ auth: vi.fn(), signOut: vi.fn() }));
vi.mock('@/lib/prisma', () => ({
  prisma: { user: { findFirst: vi.fn(), delete: vi.fn() } },
}));
vi.mock('@/lib/billing/activar', () => ({ cancelarSuscripcion: vi.fn() }));
vi.mock('@/lib/billing/activar-runtime', () => ({
  buildActivarDeps: vi.fn(() => ({ marker: 'deps' })),
}));

import { cancelarSuscripcion } from '@/lib/billing/activar';
import { auth, signOut } from '@/lib/auth';
import { messages } from '@/lib/i18n/messages';
import { prisma } from '@/lib/prisma';

import { eliminarCuentaAction } from './eliminar-cuenta';

const copy = messages.plan.cuenta.eliminar;

function form(confirmacion: string | null = 'ELIMINAR') {
  const fd = new FormData();
  if (confirmacion !== null) fd.set('confirmacion', confirmacion);
  return fd;
}

const calls: string[] = [];

describe('eliminarCuentaAction', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    calls.length = 0;
    vi.mocked(auth).mockResolvedValue({ user: { id: 'u1' } } as never);
    vi.mocked(prisma.user.findFirst).mockResolvedValue({
      id: 'u1',
      email: 'a@b.com',
      mpPreapprovalId: null,
      subscriptionStatus: null,
    } as never);
    vi.mocked(prisma.user.delete).mockImplementation((async () => {
      calls.push('delete');
      return {};
    }) as never);
    vi.mocked(cancelarSuscripcion).mockImplementation((async () => {
      calls.push('cancel');
      return { kind: 'canceled' };
    }) as never);
    vi.mocked(signOut).mockImplementation((async () => {
      calls.push('signOut');
    }) as never);
  });

  it('refuses without a session', async () => {
    vi.mocked(auth).mockResolvedValue(null as never);
    expect(await eliminarCuentaAction(null, form())).toEqual({ error: messages.auth.errors.generic });
    expect(prisma.user.delete).not.toHaveBeenCalled();
  });

  it.each(['eliminar', '', 'ELIMINAR '])(
    'rejects the confirmation %j on the server and deletes nothing',
    async (text) => {
      const result = await eliminarCuentaAction(null, form(text));
      expect(result).toEqual({ error: copy.confirmError });
      expect(cancelarSuscripcion).not.toHaveBeenCalled();
      expect(prisma.user.delete).not.toHaveBeenCalled();
      expect(signOut).not.toHaveBeenCalled();
    },
  );

  it('rejects a missing confirmation field', async () => {
    expect(await eliminarCuentaAction(null, form(null))).toEqual({ error: copy.confirmError });
    expect(prisma.user.delete).not.toHaveBeenCalled();
  });

  it('free user: deletes only the session user, then signs out to the landing page', async () => {
    const fd = form();
    fd.set('userId', 'attacker');
    await eliminarCuentaAction(null, fd);

    expect(cancelarSuscripcion).not.toHaveBeenCalled();
    expect(prisma.user.delete).toHaveBeenCalledWith({ where: { id: 'u1' } });
    expect(signOut).toHaveBeenCalledWith({ redirectTo: '/' });
    expect(calls).toEqual(['delete', 'signOut']);
  });

  it('active subscription: cancels at Mercado Pago BEFORE deleting', async () => {
    vi.mocked(prisma.user.findFirst).mockResolvedValue({
      id: 'u1',
      email: 'a@b.com',
      mpPreapprovalId: 'mp-1',
      subscriptionStatus: 'authorized',
    } as never);
    await eliminarCuentaAction(null, form());

    expect(cancelarSuscripcion).toHaveBeenCalledWith(
      expect.objectContaining({
        user: { id: 'u1', email: 'a@b.com', mpPreapprovalId: 'mp-1' },
        deps: { marker: 'deps' },
      }),
    );
    expect(calls).toEqual(['cancel', 'delete', 'signOut']);
  });

  it('cancel fails: does NOT delete or sign out and asks to retry', async () => {
    vi.mocked(prisma.user.findFirst).mockResolvedValue({
      id: 'u1',
      email: 'a@b.com',
      mpPreapprovalId: 'mp-1',
      subscriptionStatus: 'authorized',
    } as never);
    vi.mocked(cancelarSuscripcion).mockResolvedValue({ kind: 'error' });

    const result = await eliminarCuentaAction(null, form());

    expect(result).toEqual({ error: copy.cancelFailed });
    expect(prisma.user.delete).not.toHaveBeenCalled();
    expect(signOut).not.toHaveBeenCalled();
  });

  it('already canceled subscription: skips the cancel call and deletes', async () => {
    vi.mocked(prisma.user.findFirst).mockResolvedValue({
      id: 'u1',
      email: 'a@b.com',
      mpPreapprovalId: 'mp-1',
      subscriptionStatus: 'cancelled',
    } as never);
    await eliminarCuentaAction(null, form());

    expect(cancelarSuscripcion).not.toHaveBeenCalled();
    expect(calls).toEqual(['delete', 'signOut']);
  });

  it('delete fails: returns an error, does not sign out, and never logs the email', async () => {
    vi.mocked(prisma.user.delete).mockRejectedValue(new Error('boom a@b.com'));
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});

    const result = await eliminarCuentaAction(null, form());

    expect(result).toEqual({ error: copy.deleteFailed });
    expect(signOut).not.toHaveBeenCalled();
    expect(JSON.stringify(spy.mock.calls)).not.toContain('a@b.com');
    spy.mockRestore();
  });

  it('lets the sign-out redirect propagate', async () => {
    vi.mocked(signOut).mockRejectedValue(new Error('NEXT_REDIRECT'));
    await expect(eliminarCuentaAction(null, form())).rejects.toThrow('NEXT_REDIRECT');
  });
});
