'use client';

import { useState } from 'react';

import { cancelarSuscripcionAction } from '@/lib/actions/pro';
import { messages } from '@/lib/i18n/messages';

type Paso = 'idle' | 'confirm' | 'loading' | 'done' | 'error';

const copy = messages.plan.cuenta;

/** Two-step cancel: nothing is cancelled until the user confirms explicitly. */
export function CancelarSuscripcion({ paidUntilLabel }: { paidUntilLabel: string | null }) {
  const [paso, setPaso] = useState<Paso>('idle');

  async function cancelar() {
    setPaso('loading');
    try {
      const result = await cancelarSuscripcionAction();
      setPaso(result.ok ? 'done' : 'error');
    } catch {
      setPaso('error');
    }
  }

  if (paso === 'done') {
    return (
      <p
        role="status"
        className="rounded-xl border border-gain/30 bg-gain-soft px-4 py-3 text-base font-semibold text-gain"
      >
        {paidUntilLabel ? copy.canceledUntil(paidUntilLabel) : copy.canceledNoDate}
      </p>
    );
  }

  return (
    <div className="space-y-3">
      {paso === 'error' ? (
        <p
          role="alert"
          className="rounded-xl border border-danger/30 bg-danger-soft px-4 py-3 text-sm font-medium text-danger"
        >
          {messages.plan.errors.cancel}
        </p>
      ) : null}

      {paso === 'confirm' || paso === 'loading' ? (
        <div
          role="alertdialog"
          aria-labelledby="cancelar-titulo"
          aria-describedby="cancelar-cuerpo"
          className="space-y-3 rounded-2xl border border-line-strong bg-surface-2 p-4"
        >
          <h2 id="cancelar-titulo" className="text-lg font-bold text-fg">
            {copy.cancelConfirmTitle}
          </h2>
          <p id="cancelar-cuerpo" className="text-base text-muted">
            {copy.cancelConfirmBody(paidUntilLabel)}
          </p>
          <button
            type="button"
            onClick={() => void cancelar()}
            disabled={paso === 'loading'}
            className="min-h-12 w-full rounded-2xl bg-danger px-5 py-3 text-base font-bold text-white disabled:opacity-60"
          >
            {paso === 'loading' ? copy.canceling : copy.cancelConfirmYes}
          </button>
          <button
            type="button"
            onClick={() => setPaso('idle')}
            disabled={paso === 'loading'}
            className="min-h-12 w-full rounded-2xl border border-line-strong bg-surface px-5 py-3 text-base font-semibold text-fg disabled:opacity-60"
          >
            {copy.cancelConfirmNo}
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setPaso('confirm')}
          className="min-h-12 w-full rounded-2xl border border-danger/40 bg-surface px-5 py-3 text-base font-semibold text-danger"
        >
          {copy.cancel}
        </button>
      )}
    </div>
  );
}
