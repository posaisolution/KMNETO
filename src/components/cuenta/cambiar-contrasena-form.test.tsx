import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';

import { CambiarContrasenaForm } from './cambiar-contrasena-form';
import { cambiarContrasenaAction } from '@/lib/actions/cuenta';

vi.mock('@/lib/actions/cuenta', () => ({ cambiarContrasenaAction: vi.fn() }));

const actionMock = vi.mocked(cambiarContrasenaAction);

function fill() {
  fireEvent.change(screen.getByLabelText('Contraseña actual'), { target: { value: 'vieja-clave-1' } });
  fireEvent.change(screen.getByLabelText('Contraseña nueva'), { target: { value: 'nueva-clave-2' } });
  fireEvent.change(screen.getByLabelText('Confirma la contraseña nueva'), {
    target: { value: 'nueva-clave-2' },
  });
}

describe('CambiarContrasenaForm', () => {
  beforeEach(() => vi.clearAllMocks());
  afterEach(() => cleanup());

  it('renders three password fields with the right autocomplete hints', () => {
    render(<CambiarContrasenaForm />);
    expect(screen.getByLabelText('Contraseña actual')).toHaveAttribute('autocomplete', 'current-password');
    expect(screen.getByLabelText('Contraseña nueva')).toHaveAttribute('autocomplete', 'new-password');
    expect(screen.getByLabelText('Confirma la contraseña nueva')).toHaveAttribute(
      'autocomplete',
      'new-password',
    );
    expect(screen.getByLabelText('Contraseña actual')).toHaveAttribute('type', 'password');
  });

  it('submits the three values and shows the success message', async () => {
    actionMock.mockResolvedValue({ success: 'Contraseña actualizada' });
    render(<CambiarContrasenaForm />);
    fill();
    fireEvent.click(screen.getByRole('button', { name: 'Cambiar contraseña' }));

    expect(await screen.findByRole('status')).toHaveTextContent('Contraseña actualizada');
    const fd = actionMock.mock.calls[0]![1] as FormData;
    expect(fd.get('currentPassword')).toBe('vieja-clave-1');
    expect(fd.get('newPassword')).toBe('nueva-clave-2');
    expect(fd.get('confirmPassword')).toBe('nueva-clave-2');
  });

  it('shows the server error as an alert', async () => {
    actionMock.mockResolvedValue({ error: 'La contraseña actual no es correcta' });
    render(<CambiarContrasenaForm />);
    fill();
    fireEvent.click(screen.getByRole('button', { name: 'Cambiar contraseña' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('La contraseña actual no es correcta');
  });
});
