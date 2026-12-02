import { describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/react';

vi.mock('@/lib/actions/auth', () => ({ forgotPasswordAction: vi.fn() }));

import ForgotPasswordPage from './page';

describe('ForgotPasswordPage next param', () => {
  it('preserves a safe next in the back-to-login link', async () => {
    const { container } = render(
      await ForgotPasswordPage({ searchParams: Promise.resolve({ next: '/pro?auto=1' }) }),
    );
    expect(container.querySelector('a[href="/login?next=%2Fpro%3Fauto%3D1"]')).not.toBeNull();
  });

  it('drops an unsafe next', async () => {
    const { container } = render(
      await ForgotPasswordPage({ searchParams: Promise.resolve({ next: '//evil.com' }) }),
    );
    expect(container.querySelector('a[href="/login"]')).not.toBeNull();
  });
});
