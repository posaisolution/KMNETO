'use client';

import { useActionState, useState } from 'react';

import type { AuthFormState } from '@/lib/actions/auth';
import { eliminarCuentaAction } from '@/lib/actions/eliminar-cuenta';
import { confirmaEliminacion } from '@/lib/eliminar-cuenta';
import { messages } from '@/lib/i18n/messages';

const initialState: AuthFormState = null;
const copy = messages.plan.cuenta.eliminar;

export function EliminarCuentaForm() {
  const [state, formAction, isPending] = useActionState(eliminarCuentaAction, initialState);
  const [texto, setTexto] = useState('');

  return (
    <form action={formAction} className="space-y-4" noValidate>
      <p className="text-base text-muted">{copy.body}</p>

      <div>
        <label htmlFor="confirmacion" className="mb-1.5 block text-sm font-medium text-fg">
          {copy.inputLabel}
        </label>
        <input
          id="confirmacion"
          name="confirmacion"
          type="text"
          autoComplete="off"
          autoCapitalize="characters"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          className="w-full rounded-xl border border-line bg-surface-2 px-4 py-3.5 text-base text-fg outline-none transition focus:border-danger focus:bg-surface focus:ring-2 focus:ring-danger/20"
        />
      </div>

      {state?.error ? (
        <p role="alert" className="text-sm font-medium text-danger">
          {state.error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={isPending || !confirmaEliminacion(texto)}
        className="min-h-12 w-full rounded-xl bg-danger px-5 py-3.5 text-base font-semibold text-white shadow-sm transition hover:opacity-90 disabled:opacity-50"
      >
        {isPending ? copy.submitting : copy.submit}
      </button>
    </form>
  );
}
