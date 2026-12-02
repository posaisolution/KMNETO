import { describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/react';

vi.mock('@/lib/actions/auth', () => ({ registerAction: vi.fn() }));

import RegisterPage from './page';

async function renderPage(params: Record<string, string>) {
  return render(await RegisterPage({ searchParams: Promise.resolve(params) }));
}

describe('RegisterPage next param', () => {
  it('passes a sanitized next as hidden field and preserves it in the login link', async () => {
    const { container } = await renderPage({ next: '/pro?auto=1' });
    const hidden = container.querySelector('input[name="next"]') as HTMLInputElement;
    expect(hidden.type).toBe('hidden');
    expect(hidden.value).toBe('/pro?auto=1');
    expect(container.querySelector('a[href="/login?next=%2Fpro%3Fauto%3D1"]')).not.toBeNull();
  });

  it('ignores a malicious next', async () => {
    const { container } = await renderPage({ next: 'https://evil.com' });
    expect(container.querySelector('input[name="next"]')).toBeNull();
    expect(container.querySelector('a[href="/login"]')).not.toBeNull();
  });

  it('is unchanged without next', async () => {
    const { container } = await renderPage({});
    expect(container.querySelector('input[name="next"]')).toBeNull();
    expect(container.querySelector('a[href="/login"]')).not.toBeNull();
  });
});
