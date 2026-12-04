import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';

import { PeriodoActions } from './periodo-actions';

vi.mock('@/lib/actions/periodos', () => ({ deletePeriodoAction: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: vi.fn() }) }));

describe('PeriodoActions', () => {
  it('hides editing without Pro but keeps deleting', () => {
    render(<PeriodoActions id="p1" canEdit={false} />);

    expect(screen.queryByRole('link', { name: /corregir/i })).toBeNull();
    expect(screen.getByRole('button', { name: /eliminar/i })).toBeInTheDocument();
  });

  it('offers editing with Pro', () => {
    render(<PeriodoActions id="p1" canEdit />);

    expect(screen.getByRole('link', { name: /corregir/i })).toHaveAttribute(
      'href',
      '/dashboard/periodos/p1',
    );
  });
});
