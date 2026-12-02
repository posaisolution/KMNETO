import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, render, screen } from '@testing-library/react';

import { ConfirmandoPanel } from './confirmando-panel';

const fetchMock = vi.fn();

function respond(body: unknown) {
  fetchMock.mockResolvedValue({ ok: true, json: async () => body });
}

function callsTo(url: string): number {
  return fetchMock.mock.calls.filter((call) => call[0] === url).length;
}

const SYNC_URL = '/api/pro/sincronizar';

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
    expect(callsTo('/api/pro/estado')).toBe(1);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(4000);
    });
    expect(callsTo('/api/pro/estado')).toBe(2);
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

  describe('Mercado Pago sync', () => {
    it('POSTs to the sync endpoint immediately, without a body', async () => {
      respond(confirming);
      render(<ConfirmandoPanel />);
      await act(async () => {});

      const call = fetchMock.mock.calls.find((c) => c[0] === SYNC_URL);
      expect(call).toBeDefined();
      expect(call?.[1]).toMatchObject({ method: 'POST', cache: 'no-store' });
      expect(call?.[1]?.body).toBeUndefined();
    });

    it('calls the sync endpoint on the schedule and no more', async () => {
      respond(confirming);
      render(<ConfirmandoPanel />);
      await act(async () => {});
      expect(callsTo(SYNC_URL)).toBe(1);

      await act(async () => {
        await vi.advanceTimersByTimeAsync(8_000);
      });
      expect(callsTo(SYNC_URL)).toBe(2);

      await act(async () => {
        await vi.advanceTimersByTimeAsync(12_000); // 20s
      });
      expect(callsTo(SYNC_URL)).toBe(3);

      await act(async () => {
        await vi.advanceTimersByTimeAsync(160_000); // 180s
      });
      expect(callsTo(SYNC_URL)).toBe(6);

      await act(async () => {
        await vi.advanceTimersByTimeAsync(10 * 60_000);
      });
      expect(callsTo(SYNC_URL)).toBe(6);
    });

    it('stops syncing once the server reports isPro', async () => {
      respond(confirming);
      render(<ConfirmandoPanel />);
      await act(async () => {});

      respond({ ...confirming, isPro: true, subscriptionStatus: 'authorized' });
      await act(async () => {
        await vi.advanceTimersByTimeAsync(8_000);
      });
      expect(screen.getByText(/¡listo, ya eres pro!/i)).toBeInTheDocument();

      const syncCalls = callsTo(SYNC_URL);
      await act(async () => {
        await vi.advanceTimersByTimeAsync(10 * 60_000);
      });
      expect(callsTo(SYNC_URL)).toBe(syncCalls);
    });

    it('activates when the sync response itself reports isPro', async () => {
      fetchMock.mockImplementation(async (url: string) => ({
        ok: true,
        json: async () =>
          url === SYNC_URL
            ? { ...confirming, isPro: true, subscriptionStatus: 'authorized' }
            : confirming,
      }));
      render(<ConfirmandoPanel />);
      await act(async () => {});
      expect(screen.getByText(/¡listo, ya eres pro!/i)).toBeInTheDocument();
    });

    it('keeps going when a sync call fails', async () => {
      fetchMock.mockImplementation(async (url: string) => {
        if (url === SYNC_URL) throw new Error('network');
        return { ok: true, json: async () => confirming };
      });
      render(<ConfirmandoPanel />);
      await act(async () => {});
      await act(async () => {
        await vi.advanceTimersByTimeAsync(8_000);
      });
      expect(callsTo(SYNC_URL)).toBe(2);
      expect(screen.getByText(/estamos confirmando tu pago/i)).toBeInTheDocument();
    });

    it('does not sync after the max wait elapses', async () => {
      respond(confirming);
      render(<ConfirmandoPanel intervalMs={4000} maxWaitMs={12000} />);
      await act(async () => {});
      await act(async () => {
        await vi.advanceTimersByTimeAsync(60_000);
      });
      expect(callsTo(SYNC_URL)).toBe(2); // t=0 and t=8s only
    });
  });
});
