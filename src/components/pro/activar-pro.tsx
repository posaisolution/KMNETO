'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import { activarProAction } from '@/lib/actions/pro';
import { messages } from '@/lib/i18n/messages';

type Estado = 'idle' | 'loading' | 'already-active' | 'error' | 'auth';

const copy = messages.plan.pro;

/**
 * Starts the Mercado Pago checkout and sends the browser to init_point.
 * With autoStart (user returning from register/login) it fires once only;
 * the ref survives StrictMode's simulated remount.
 */
export function ActivarPro({ autoStart }: { autoStart: boolean }) {
  const [estado, setEstado] = useState<Estado>('idle');
  const started = useRef(false);

  const activar = useCallback(async () => {
    setEstado('loading');
    try {
      const result = await activarProAction();
      if (result.ok && result.kind === 'redirect') {
        window.location.assign(result.url);
        return;
      }
      if (result.ok) setEstado('already-active');
      else setEstado(result.reason === 'auth' ? 'auth' : 'error');
    } catch {
      setEstado('error');
    }
  }, []);

  useEffect(() => {
    if (!autoStart || started.current) return;
    started.current = true;
    void activar();
  }, [autoStart, activar]);

  const mensaje =
    estado === 'already-active'
      ? copy.errors.alreadyActive
      : estado === 'auth'
        ? copy.errors.auth
        : estado === 'error'
          ? copy.errors.generic
          : null;

  const loading = estado === 'loading';
  const failed = estado === 'error' || estado === 'auth';

  return (
    <div className="space-y-3">
      {mensaje ? (
        <p
          role="alert"
          className="rounded-xl border border-danger/30 bg-danger-soft px-4 py-3 text-sm font-medium text-danger"
        >
          {mensaje}
        </p>
      ) : null}

      {estado !== 'already-active' ? (
        <button
          type="button"
          onClick={() => void activar()}
          disabled={loading}
          className="min-h-14 w-full rounded-2xl bg-gain px-5 py-4 text-lg font-bold text-white shadow-sm transition hover:opacity-90 disabled:opacity-60"
        >
          {loading ? copy.ctaPending : failed ? copy.retry : copy.cta}
        </button>
      ) : null}
    </div>
  );
}
