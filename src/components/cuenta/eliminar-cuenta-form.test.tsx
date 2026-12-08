import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';

import { EliminarCuentaForm } from './eliminar-cuenta-form';
import { eliminarCuentaAction } from '@/lib/actions/eliminar-cuenta';

vi.mock('@/lib/actions/eliminar-cuenta', () => ({ eliminarCuentaAction: vi.fn() }));

const actionMock = vi.mocked(eliminarCuentaAction);

describe('EliminarCuentaForm', () => {
  beforeEach(() => vi.clearAllMocks());
  afterEach(() => cleanup());

  it('keeps the destructive button disabled until the text is exactly ELIMINAR', () => {
    render(<EliminarCuentaForm />);
    const button = screen.getByRole('button', { name: 'Eliminar mi cuenta' });
    const input = screen.getByLabelText(/escribe ELIMINAR/i);

    expect(button).toBeDisabled();
    fireEvent.change(input, { target: { value: 'eliminar' } });
    expect(button).toBeDisabled();
    fireEvent.change(input, { target: { value: 'ELIMINAR' } });
    expect(button).toBeEnabled();
    fireEvent.change(input, { target: { value: 'ELIMINAR ' } });
    expect(button).toBeDisabled();
  });

  it('submits the typed confirmation and shows a server error', async () => {
    actionMock.mockResolvedValue({ error: 'No pudimos cancelar tu suscripción' });
    render(<EliminarCuentaForm />);
    fireEvent.change(screen.getByLabelText(/escribe ELIMINAR/i), { target: { value: 'ELIMINAR' } });
    fireEvent.click(screen.getByRole('button', { name: 'Eliminar mi cuenta' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('No pudimos cancelar tu suscripción');
    expect((actionMock.mock.calls[0]![1] as FormData).get('confirmacion')).toBe('ELIMINAR');
  });

  it('explains what is deleted', () => {
    render(<EliminarCuentaForm />);
    expect(screen.getByText(/no se puede deshacer/i)).toBeInTheDocument();
  });
});
