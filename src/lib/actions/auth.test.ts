import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('next-auth', () => ({ AuthError: class AuthError extends Error {} }));
vi.mock('@/lib/auth', () => ({ signIn: vi.fn(), signOut: vi.fn() }));
vi.mock('@/lib/email', () => ({ sendPasswordResetEmail: vi.fn() }));
vi.mock('@/lib/env', () => ({ env: { APP_URL: 'http://localhost' } }));
vi.mock('@/lib/prisma', () => ({
  prisma: { user: { findUnique: vi.fn(), create: vi.fn() } },
}));
vi.mock('bcryptjs', () => ({ hash: vi.fn(async () => 'hashed') }));
vi.mock('next/navigation', () => ({
  redirect: vi.fn((to: string) => {
    throw new Error(`REDIRECT:${to}`);
  }),
}));

import { signIn, signOut } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

import { loginAction, logoutAction, registerAction } from './auth';

function loginData(next?: string) {
  const fd = new FormData();
  fd.set('email', 'a@b.com');
  fd.set('password', 'secret123');
  if (next !== undefined) fd.set('next', next);
  return fd;
}

function registerData(next?: string) {
  const fd = loginData(next);
  fd.set('name', 'Ana');
  return fd;
}

function expectRedirectTo(path: string) {
  expect(signIn).toHaveBeenCalledWith(
    'credentials',
    expect.objectContaining({ redirectTo: path }),
  );
}

describe('loginAction redirect target', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(signIn).mockResolvedValue(undefined as never);
  });

  it('defaults to /dashboard without next', async () => {
    await loginAction(null, loginData());
    expectRedirectTo('/dashboard');
  });

  it('uses a safe next', async () => {
    await loginAction(null, loginData('/pro?auto=1'));
    expectRedirectTo('/pro?auto=1');
  });

  it.each(['//evil.com', 'https://evil.com', '/\\evil.com', '/%2f/evil.com', 'javascript:alert(1)'])(
    'falls back to /dashboard for malicious next %s',
    async (next) => {
      await loginAction(null, loginData(next));
      expectRedirectTo('/dashboard');
    },
  );
});

describe('registerAction redirect target', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(signIn).mockResolvedValue(undefined as never);
    vi.mocked(prisma.user.findUnique).mockResolvedValue(null as never);
    vi.mocked(prisma.user.create).mockResolvedValue({} as never);
  });

  async function run(next?: string) {
    await expect(registerAction(null, registerData(next))).rejects.toThrow(/^REDIRECT:/);
  }

  it('defaults to /dashboard without next', async () => {
    await run();
    expectRedirectTo('/dashboard');
  });

  it('uses a safe next', async () => {
    await run('/pro?auto=1');
    expectRedirectTo('/pro?auto=1');
  });

  it('falls back to /dashboard for malicious next', async () => {
    await run('//evil.com');
    expectRedirectTo('/dashboard');
  });
});

describe('logoutAction', () => {
  it('signs out and lands on /login', async () => {
    vi.clearAllMocks();
    await logoutAction();
    expect(signOut).toHaveBeenCalledWith({ redirectTo: '/login' });
  });
});
