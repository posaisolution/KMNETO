import { StrictMode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';

import { ActivarPro } from './activar-pro';
import { activarProAction } from '@/lib/actions/pro';

vi.mock('@/lib/actions/pro', () => ({ activarProAction: vi.fn() }));

const actionMock = vi.mocked(activarProAction);
const assign = vi.fn();

describe('ActivarPro', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: { assign },
    });
  });
  afterEach(() => cleanup());

  it('redirects the browser to init_point when the button is pressed', async () => {
    actionMock.mockResolvedValue({ ok: true, kind: 'redirect', url: 'https://mp.test/pay' });
    render(<ActivarPro autoStart={false} />);

    fireEvent.click(screen.getByRole('button', { name: /activar kmneto pro/i }));

    await waitFor(() => expect(assign).toHaveBeenCalledWith('https://mp.test/pay'));
    expect(actionMock).toHaveBeenCalledTimes(1);
  });

  it('does not trigger anything on mount without autoStart', () => {
    render(<ActivarPro autoStart={false} />);
    expect(actionMock).not.toHaveBeenCalled();
  });

  it('auto-starts exactly once, even under StrictMode', async () => {
    actionMock.mockResolvedValue({ ok: true, kind: 'redirect', url: 'https://mp.test/pay' });
    render(
      <StrictMode>
        <ActivarPro autoStart />
      </StrictMode>,
    );

    await waitFor(() => expect(assign).toHaveBeenCalledWith('https://mp.test/pay'));
    expect(actionMock).toHaveBeenCalledTimes(1);
  });

  it('shows a clear message on already-active', async () => {
    actionMock.mockResolvedValue({ ok: true, kind: 'already-active', status: 'authorized' });
    render(<ActivarPro autoStart />);

    expect(await screen.findByRole('alert')).toHaveTextContent(/ya está activa/i);
    expect(assign).not.toHaveBeenCalled();
  });

  it('shows a generic error and allows retrying', async () => {
    actionMock.mockResolvedValueOnce({ ok: false, reason: 'error' });
    render(<ActivarPro autoStart />);

    expect(await screen.findByRole('alert')).toHaveTextContent(/no pudimos abrir el pago/i);

    actionMock.mockResolvedValueOnce({ ok: true, kind: 'redirect', url: 'https://mp.test/2' });
    fireEvent.click(screen.getByRole('button', { name: /intentar de nuevo/i }));
    await waitFor(() => expect(assign).toHaveBeenCalledWith('https://mp.test/2'));
  });
});
