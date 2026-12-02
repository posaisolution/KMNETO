import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, render, screen } from '@testing-library/react';

import { ConfirmandoPanel } from './confirmando-panel';

const fetchMock = vi.fn();

function respond(body: unknown) {
  fetchMock.mockResolvedValue({ ok: true, json: async () => body });
}

const confirming = {
  isPro: false,
  subscriptionStatus: 'pending',
  lastPaymentStatus: null,
  paidUntil: null,
};

describe('ConfirmandoPanel', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal('fetch', fetchMock);
    fetchMock.mockReset();
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('shows the confirming message and polls on an interval', async () => {
    respond(confirming);
    render(<ConfirmandoPanel />);
    await act(async () => {});

    expect(screen.getByText(/estamos confirmando tu pago/i)).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toBe('/api/pro/estado');

    await act(async () => {
      await vi.advanceTimersByTimeAsync(4000);
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('shows success with a dashboard link and stops polling once isPro', async () => {
    respond(confirming);
    render(<ConfirmandoPanel />);
    await act(async () => {});

    respond({ ...confirming, isPro: true, subscriptionStatus: 'authorized' });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(4000);
    });

    expect(screen.getByText(/¡listo, ya eres pro!/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /ir a mi panel/i })).toHaveAttribute(
      'href',
      '/dashboard',
    );

    const calls = fetchMock.mock.calls.length;
    await act(async () => {
      await vi.advanceTimersByTimeAsync(20000);
    });
    expect(fetchMock).toHaveBeenCalledTimes(calls);
  });

  it('shows the pending message for cash payments', async () => {
    respond({ ...confirming, subscriptionStatus: 'authorized', lastPaymentStatus: 'pending' });
    render(<ConfirmandoPanel />);
    await act(async () => {});

    expect(screen.getByText(/tu pago está pendiente/i)).toBeInTheDocument();
  });

  it('stops after the max wait and tells the user they can close the screen', async () => {
    respond(confirming);
    render(<ConfirmandoPanel intervalMs={4000} maxWaitMs={12000} />);
    await act(async () => {});

    await act(async () => {
      await vi.advanceTimersByTimeAsync(12000);
    });

    expect(
      screen.getByText(/seguimos confirmando, puedes cerrar esta pantalla/i),
    ).toBeInTheDocument();
    const calls = fetchMock.mock.calls.length;
    await act(async () => {
      await vi.advanceTimersByTimeAsync(20000);
    });
    expect(fetchMock).toHaveBeenCalledTimes(calls);
  });

  it('keeps confirming when a poll fails', async () => {
    fetchMock.mockRejectedValue(new Error('network'));
    render(<ConfirmandoPanel />);
    await act(async () => {});
    expect(screen.getByText(/estamos confirmando tu pago/i)).toBeInTheDocument();
  });
});
