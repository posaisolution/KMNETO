'use client';

import { useState, useTransition } from 'react';

import { savePerfilCarroAction } from '@/lib/actions/perfil-carro';
import { messages } from '@/lib/i18n/messages';
import type { PerfilCarro } from '@/lib/perfil-carro';
import {
  perfilAValores,
  valoresAPerfil,
  type CampoPerfil,
  type ValoresPerfil,
} from '@/lib/perfil-carro-form';

const copy = messages.miCarro;

type FieldDef = { key: CampoPerfil; label: string; unit: string };

/** Deja solo dígitos y un único punto decimal. */
function sanitizeNumeric(value: string): string {
  const limpio = value.replace(/[^\d.]/g, '');
  const [entero, ...decimales] = limpio.split('.');
  return decimales.length > 0 ? `${entero}.${decimales.join('')}` : entero;
}

const inputClass =
  'w-full rounded-xl border border-line bg-surface-2 px-4 py-3.5 text-lg tabular-nums text-fg outline-none transition focus:border-gain focus:bg-surface focus:ring-2 focus:ring-gain/20';

const segmented = (activo: boolean) =>
  `min-h-12 flex-1 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
    activo ? 'bg-fg text-white shadow-sm' : 'border border-line bg-surface text-fg hover:bg-bg-soft'
  }`;

export function MiCarroForm({ perfil }: { perfil: PerfilCarro | null }) {
  const inicial = perfilAValores(perfil);
  const [esRentado, setEsRentado] = useState(inicial.esRentado);
  const [valores, setValores] = useState<ValoresPerfil>(inicial.valores);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  const field = ({ key, label, unit }: FieldDef) => (
    <div key={key}>
      <label htmlFor={key} className="mb-1.5 block text-sm font-medium text-fg">
        {label}
        <span className="ml-1 text-dim">({copy.optional})</span>
      </label>
      <div className="relative">
        <input
          id={key}
          name={key}
          type="text"
          inputMode="decimal"
          placeholder={messages.placeholders.number}
          value={valores[key] ?? ''}
          onChange={(e) => {
            setValores((prev) => ({ ...prev, [key]: sanitizeNumeric(e.target.value) }));
            setFeedback(null);
          }}
          className={inputClass}
        />
        <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-sm text-dim">
          {unit}
        </span>
      </div>
    </div>
  );

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    startTransition(async () => {
      const result = await savePerfilCarroAction(valoresAPerfil(esRentado, valores));
      if (result.ok) {
        setFeedback({ ok: true, text: copy.saved });
        return;
      }
      const text =
        result.reason === 'invalid'
          ? copy.invalid
          : result.reason === 'auth'
            ? copy.authError
            : copy.error;
      setFeedback({ ok: false, text });
    });
  };

  const pesos = messages.units.pesos;

  return (
    <form onSubmit={submit} className="space-y-6" noValidate>
      <fieldset>
        <legend className="mb-2 text-sm font-medium text-fg">{copy.tipoLabel}</legend>
        <div className="flex gap-2">
          <button
            type="button"
            aria-pressed={esRentado}
            onClick={() => setEsRentado(true)}
            className={segmented(esRentado)}
          >
            {copy.rentado}
          </button>
          <button
            type="button"
            aria-pressed={!esRentado}
            onClick={() => setEsRentado(false)}
            className={segmented(!esRentado)}
          >
            {copy.propio}
          </button>
        </div>
        {!esRentado ? <p className="mt-2 text-xs text-muted">{copy.propioHint}</p> : null}
      </fieldset>

      <p className="text-xs text-muted">{copy.independientes}</p>

      {esRentado ? (
        <section className="space-y-3">
          <h2 className="text-base font-semibold text-fg">{copy.rentaTitle}</h2>
          {field({ key: 'rentaDia', label: copy.rentaDia, unit: pesos })}
          {field({ key: 'rentaSemana', label: copy.rentaSemana, unit: pesos })}
        </section>
      ) : null}

      <section className="space-y-3">
        <h2 className="text-base font-semibold text-fg">{copy.gasolinaTitle}</h2>
        <p className="text-xs text-muted">{copy.gasolinaHint}</p>
        {field({
          key: 'rendimientoKmPorLitro',
          label: copy.rendimientoKmPorLitro,
          unit: messages.units.kmPorLitro,
        })}
        {field({ key: 'precioLitro', label: copy.precioLitro, unit: messages.units.pesosPorLitro })}
      </section>

      <section className="space-y-3">
        <h2 className="text-base font-semibold text-fg">{copy.celularTitle}</h2>
        {field({ key: 'celularDia', label: copy.celularDia, unit: pesos })}
        {field({ key: 'celularSemana', label: copy.celularSemana, unit: pesos })}
      </section>

      <button
        type="submit"
        disabled={isPending}
        className="min-h-12 w-full rounded-xl bg-gain px-5 py-3.5 text-base font-semibold text-white shadow-sm transition hover:opacity-90 disabled:opacity-60"
      >
        {isPending ? copy.saving : copy.save}
      </button>

      {feedback ? (
        <p
          role={feedback.ok ? 'status' : 'alert'}
          className={`text-sm font-medium ${feedback.ok ? 'text-gain' : 'text-danger'}`}
        >
          {feedback.text}
        </p>
      ) : null}
    </form>
  );
}
