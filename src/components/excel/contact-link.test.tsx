import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';

import { trackContact } from '@/lib/excel/pixel';

import { ContactLink } from './contact-link';

vi.mock('@/lib/excel/pixel', () => ({ trackContact: vi.fn() }));

afterEach(() => {
  cleanup();
  vi.mocked(trackContact).mockClear();
});

describe('ContactLink', () => {
  it('is a mailto link that reports the click', () => {
    render(<ContactLink email="a@b.mx" className="x" />);
    const link = screen.getByRole('link', { name: 'a@b.mx' });
    link.addEventListener('click', (event) => event.preventDefault());

    expect(link).toHaveAttribute('href', 'mailto:a@b.mx');
    fireEvent.click(link);

    expect(trackContact).toHaveBeenCalledTimes(1);
  });
});
