import { describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/react';

vi.mock('@/lib/actions/auth', () => ({ loginAction: vi.fn() }));

import LoginPage from './page';

async function renderPage(params: Record<string, string>) {
  return render(await LoginPage({ searchParams: Promise.resolve(params) }));
}

describe('LoginPage next param', () => {
  it('passes a sanitized next as hidden field and preserves it in cross links', async () => {
    const { container } = await renderPage({ next: '/pro?auto=1' });
    const hidden = container.querySelector('input[name="next"]') as HTMLInputElement;
    expect(hidden.type).toBe('hidden');
    expect(hidden.value).toBe('/pro?auto=1');
    expect(container.querySelector('a[href="/registro?next=%2Fpro%3Fauto%3D1"]')).not.toBeNull();
    expect(container.querySelector('a[href="/recuperar?next=%2Fpro%3Fauto%3D1"]')).not.toBeNull();
  });

  it('ignores a malicious next', async () => {
    const { container } = await renderPage({ next: '//evil.com' });
    expect(container.querySelector('input[name="next"]')).toBeNull();
    expect(container.querySelector('a[href="/registro"]')).not.toBeNull();
    expect(container.querySelector('a[href="/recuperar"]')).not.toBeNull();
  });

  it('is unchanged without next', async () => {
    const { container } = await renderPage({});
    expect(container.querySelector('input[name="next"]')).toBeNull();
    expect(container.querySelector('a[href="/registro"]')).not.toBeNull();
  });
});
