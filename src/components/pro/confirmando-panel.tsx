'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';

import {
  estadoConfirmacion,
  type EstadoConfirmacion,
  type EstadoPagoUsuario,
} from '@/lib/billing/confirmacion';
import { syncDelaysWithin } from '@/lib/billing/sync-schedule';
import { messages } from '@/lib/i18n/messages';

const POLL_INTERVAL_MS = 4000;
const MAX_WAIT_MS = 5 * 60 * 1000;

const copy = messages.plan.confirmando;

interface ConfirmandoPanelProps {
  intervalMs?: number;
  maxWaitMs?: number;
}

/**
 * Polls /api/pro/estado until the server reports isPro, or gives up after ~5 minutes.
 * In parallel it asks the server to sync with Mercado Pago on a short fixed
 * schedule, so a missed webhook never leaves the user waiting.
 */
export function ConfirmandoPanel({
  intervalMs = POLL_INTERVAL_MS,
  maxWaitMs = MAX_WAIT_MS,
}: ConfirmandoPanelProps) {
  const [estado, setEstado] = useState<EstadoConfirmacion>('confirming');
  const [timedOut, setTimedOut] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const startedAt = Date.now();

    async function poll() {
      try {
        const res = await fetch('/api/pro/estado', { cache: 'no-store' });
        if (res.ok) {
          const data = (await res.json()) as EstadoPagoUsuario;
          if (cancelled) return;
          const next = estadoConfirmacion(data);
          setEstado(next);
          if (next === 'active') return;
        }
      } catch {
        // Transient network error: keep polling until the time budget ends.
      }
      if (cancelled) return;
      if (Date.now() - startedAt + intervalMs >= maxWaitMs) {
        setTimedOut(true);
        return;
      }
      timer = setTimeout(() => void poll(), intervalMs);
    }

    void poll();
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [intervalMs, maxWaitMs]);

  const isActive = estado === 'active';

  useEffect(() => {
    if (isActive) return;
    let cancelled = false;

    async function sync() {
      try {
        const res = await fetch('/api/pro/sincronizar', { method: 'POST', cache: 'no-store' });
        if (!res.ok) return;
        const data = (await res.json()) as EstadoPagoUsuario;
        if (cancelled) return;
        const next = estadoConfirmacion(data);
        if (next === 'active') setEstado(next);
      } catch {
        // Best effort: the polling and the daily cron are the other paths.
      }
    }

    const timers: ReturnType<typeof setTimeout>[] = [];
    for (const delay of syncDelaysWithin(maxWaitMs)) {
      if (delay === 0) void sync();
      else timers.push(setTimeout(() => void sync(), delay));
    }
    return () => {
      cancelled = true;
      timers.forEach(clearTimeout);
    };
  }, [isActive, maxWaitMs]);

  if (isActive) {
    return (
      <div role="status" className="space-y-5 text-center">
        <h1 className="text-3xl font-extrabold text-gain">{copy.active}</h1>
        <Link
          href="/dashboard"
          className="flex min-h-14 w-full items-center justify-center rounded-2xl bg-gain px-5 py-4 text-lg font-bold text-white shadow-sm"
        >
          {copy.activeCta}
        </Link>
      </div>
    );
  }

  const pendingCash = estado === 'pending-cash';

  return (
    <div role="status" className="space-y-4 text-center">
      <h1 className="text-2xl font-extrabold text-fg">
        {timedOut ? copy.timeout : pendingCash ? copy.pendingCash : copy.confirming}
      </h1>
      <p className="text-base text-muted">
        {timedOut
          ? copy.timeoutBody
          : pendingCash
            ? copy.pendingCashBody
            : copy.confirmingHint}
      </p>
      {timedOut ? (
        <Link
          href="/dashboard"
          className="flex min-h-12 w-full items-center justify-center rounded-2xl border border-line-strong bg-surface px-5 py-3 text-base font-semibold text-fg"
        >
          {copy.toDashboard}
        </Link>
      ) : null}
    </div>
  );
}
