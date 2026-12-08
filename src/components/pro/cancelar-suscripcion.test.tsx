import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';

import { CancelarSuscripcion } from './cancelar-suscripcion';
import { cancelarSuscripcionAction } from '@/lib/actions/pro';

vi.mock('@/lib/actions/pro', () => ({ cancelarSuscripcionAction: vi.fn() }));

const cancelMock = vi.mocked(cancelarSuscripcionAction);

describe('CancelarSuscripcion', () => {
  beforeEach(() => vi.clearAllMocks());
  afterEach(() => cleanup());

  it('does not cancel on the first click, only asks for confirmation', async () => {
    render(<CancelarSuscripcion paidUntilLabel="31 dic 2026" />);
    fireEvent.click(screen.getByRole('button', { name: /cancelar suscripción/i }));

    expect(cancelMock).not.toHaveBeenCalled();
    expect(screen.getByRole('alertdialog')).toHaveTextContent(/conservas pro hasta 31 dic 2026/i);
  });

  it('lists what the driver loses and what is kept before confirming', () => {
    render(<CancelarSuscripcion paidUntilLabel="31 dic 2026" />);
    fireEvent.click(screen.getByRole('button', { name: /cancelar suscripción/i }));

    const dialog = screen.getByRole('alertdialog');
    expect(dialog).toHaveTextContent(/perderás/i);
    expect(dialog).toHaveTextContent(/métricas y comparación de plataformas/i);
    expect(dialog).toHaveTextContent(/historial mensual y gráfica/i);
    expect(dialog).toHaveTextContent(/exportar a excel \(csv\)/i);
    expect(dialog).toHaveTextContent(/conservas/i);
    expect(dialog).toHaveTextContent(/jornadas guardadas/i);
    expect(dialog).toHaveTextContent(/mi carro/i);
    expect(screen.getAllByRole('listitem')).toHaveLength(5);
  });

  it('keeps Pro when the user declines', async () => {
    render(<CancelarSuscripcion paidUntilLabel="31 dic 2026" />);
    fireEvent.click(screen.getByRole('button', { name: /cancelar suscripción/i }));
    fireEvent.click(screen.getByRole('button', { name: /no, mantener pro/i }));

    expect(cancelMock).not.toHaveBeenCalled();
    expect(screen.queryByRole('alertdialog')).toBeNull();
  });

  it('cancels after explicit confirmation and shows the access date', async () => {
    cancelMock.mockResolvedValue({ ok: true });
    render(<CancelarSuscripcion paidUntilLabel="31 dic 2026" />);
    fireEvent.click(screen.getByRole('button', { name: /cancelar suscripción/i }));
    fireEvent.click(screen.getByRole('button', { name: /sí, cancelar/i }));

    expect(cancelMock).toHaveBeenCalledTimes(1);
    expect(await screen.findByRole('status')).toHaveTextContent('Conservas Pro hasta 31 dic 2026');
  });

  it('shows an error and allows retrying when the action fails', async () => {
    cancelMock.mockResolvedValue({ ok: false, reason: 'error' });
    render(<CancelarSuscripcion paidUntilLabel={null} />);
    fireEvent.click(screen.getByRole('button', { name: /cancelar suscripción/i }));
    fireEvent.click(screen.getByRole('button', { name: /sí, cancelar/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/no pudimos cancelar/i);
  });
});
