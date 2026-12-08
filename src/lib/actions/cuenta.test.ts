import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/auth', () => ({ auth: vi.fn(), signOut: vi.fn() }));
vi.mock('@/lib/prisma', () => ({
  prisma: { user: { findFirst: vi.fn(), update: vi.fn() } },
}));
vi.mock('bcryptjs', () => ({
  compare: vi.fn(),
  hash: vi.fn(async () => 'new-hash'),
}));

import { compare, hash } from 'bcryptjs';

import { auth } from '@/lib/auth';
import { messages } from '@/lib/i18n/messages';
import { prisma } from '@/lib/prisma';

import { cambiarContrasenaAction } from './cuenta';

const copy = messages.plan.cuenta.password;

function form(overrides: Record<string, string> = {}) {
  const fd = new FormData();
  const base = {
    currentPassword: 'vieja-clave-1',
    newPassword: 'nueva-clave-2',
    confirmPassword: 'nueva-clave-2',
    ...overrides,
  };
  for (const [k, v] of Object.entries(base)) fd.set(k, v);
  return fd;
}

const storedUser = {
  id: 'u1',
  passwordHash: 'old-hash',
  failedLogins: 0,
  lockedUntil: null as Date | null,
};

describe('cambiarContrasenaAction', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(auth).mockResolvedValue({ user: { id: 'u1' } } as never);
    vi.mocked(prisma.user.findFirst).mockResolvedValue({ ...storedUser } as never);
    vi.mocked(prisma.user.update).mockResolvedValue({} as never);
    vi.mocked(compare).mockResolvedValue(true as never);
  });

  it('refuses without a session and touches nothing', async () => {
    vi.mocked(auth).mockResolvedValue(null as never);
    const result = await cambiarContrasenaAction(null, form());
    expect(result).toEqual({ error: messages.auth.errors.generic });
    expect(prisma.user.findFirst).not.toHaveBeenCalled();
    expect(prisma.user.update).not.toHaveBeenCalled();
  });

  it('rejects a mismatched confirmation before reading the database', async () => {
    const result = await cambiarContrasenaAction(null, form({ confirmPassword: 'otra-clave-3' }));
    expect(result?.error).toBe(messages.auth.errors.passwordsDontMatch);
    expect(prisma.user.findFirst).not.toHaveBeenCalled();
  });

  it('rejects a new password equal to the current one', async () => {
    const result = await cambiarContrasenaAction(
      null,
      form({ newPassword: 'vieja-clave-1', confirmPassword: 'vieja-clave-1' }),
    );
    expect(result?.error).toBe(copy.sameAsCurrent);
    expect(prisma.user.update).not.toHaveBeenCalled();
  });

  it('rejects a weak new password', async () => {
    const result = await cambiarContrasenaAction(
      null,
      form({ newPassword: 'corta', confirmPassword: 'corta' }),
    );
    expect(result?.error).toBe(messages.auth.errors.shortPassword);
  });

  it('wrong current password: generic error, counts the failure, no hash change', async () => {
    vi.mocked(compare).mockResolvedValue(false as never);
    const result = await cambiarContrasenaAction(null, form());

    expect(result).toEqual({ error: copy.wrongCurrent });
    expect(prisma.user.update).toHaveBeenCalledTimes(1);
    expect(prisma.user.update).toHaveBeenCalledWith({
      where: { id: 'u1' },
      data: { failedLogins: 1, lockedUntil: null },
    });
    expect(hash).not.toHaveBeenCalled();
  });

  it('locks the account after the 5th wrong attempt', async () => {
    vi.mocked(compare).mockResolvedValue(false as never);
    vi.mocked(prisma.user.findFirst).mockResolvedValue({ ...storedUser, failedLogins: 4 } as never);
    await cambiarContrasenaAction(null, form());

    const call = vi.mocked(prisma.user.update).mock.calls[0]![0] as {
      data: { failedLogins: number; lockedUntil: Date };
    };
    expect(call.data.failedLogins).toBe(0);
    expect(call.data.lockedUntil.getTime()).toBeGreaterThan(Date.now());
  });

  it('refuses while locked, without even comparing the password', async () => {
    vi.mocked(prisma.user.findFirst).mockResolvedValue({
      ...storedUser,
      lockedUntil: new Date(Date.now() + 60_000),
    } as never);
    const result = await cambiarContrasenaAction(null, form());

    expect(result).toEqual({ error: messages.auth.errors.locked });
    expect(compare).not.toHaveBeenCalled();
    expect(prisma.user.update).not.toHaveBeenCalled();
  });

  it('updates the hash for the session user and resets the counters on success', async () => {
    const result = await cambiarContrasenaAction(null, form());

    expect(compare).toHaveBeenCalledWith('vieja-clave-1', 'old-hash');
    expect(hash).toHaveBeenCalledWith('nueva-clave-2', 12);
    expect(prisma.user.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 'u1', deletedAt: null } }),
    );
    expect(prisma.user.update).toHaveBeenCalledWith({
      where: { id: 'u1' },
      data: { passwordHash: 'new-hash', failedLogins: 0, lockedUntil: null },
    });
    expect(result).toEqual({ success: copy.success });
    expect(copy.success).toBe('Contraseña actualizada');
  });

  it('ignores any client-sent user id', async () => {
    const fd = form();
    fd.set('userId', 'attacker');
    await cambiarContrasenaAction(null, fd);
    expect(prisma.user.update).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 'u1' } }),
    );
  });

  it('returns a generic error when the database fails, without leaking details', async () => {
    vi.mocked(prisma.user.findFirst).mockRejectedValue(new Error('db password=secret'));
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const result = await cambiarContrasenaAction(null, form());
    expect(result).toEqual({ error: messages.auth.errors.generic });
    expect(JSON.stringify(spy.mock.calls)).not.toContain('vieja-clave-1');
    spy.mockRestore();
  });
});
