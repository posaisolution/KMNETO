'use client';

import { useActionState } from 'react';

import type { AuthFormState } from '@/lib/actions/auth';
import { cambiarContrasenaAction } from '@/lib/actions/cuenta';
import { messages } from '@/lib/i18n/messages';

const initialState: AuthFormState = null;
const copy = messages.plan.cuenta.password;

const inputClass =
  'w-full rounded-xl border border-line bg-surface-2 px-4 py-3.5 text-base text-fg outline-none transition focus:border-gain focus:bg-surface focus:ring-2 focus:ring-gain/20';

const fields = [
  { id: 'currentPassword', label: copy.current, autoComplete: 'current-password' },
  { id: 'newPassword', label: copy.new, autoComplete: 'new-password' },
  { id: 'confirmPassword', label: copy.confirm, autoComplete: 'new-password' },
] as const;

export function CambiarContrasenaForm() {
  const [state, formAction, isPending] = useActionState(cambiarContrasenaAction, initialState);

  return (
    <form action={formAction} className="space-y-4" noValidate>
      {fields.map(({ id, label, autoComplete }) => (
        <div key={id}>
          <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-fg">
            {label}
          </label>
          <input
            id={id}
            name={id}
            type="password"
            autoComplete={autoComplete}
            required
            className={inputClass}
          />
        </div>
      ))}

      {state?.error ? (
        <p role="alert" className="text-sm font-medium text-danger">
          {state.error}
        </p>
      ) : null}
      {state?.success ? (
        <p role="status" className="text-sm font-medium text-gain">
          {state.success}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={isPending}
        className="min-h-12 w-full rounded-xl bg-gain px-5 py-3.5 text-base font-semibold text-white shadow-sm transition hover:opacity-90 disabled:opacity-60"
      >
        {isPending ? copy.submitting : copy.submit}
      </button>
    </form>
  );
}
