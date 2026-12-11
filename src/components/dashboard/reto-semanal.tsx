'use client';

import Link from 'next/link';
import { useState } from 'react';

import { formatearCantidad, formatearMoneda } from '@/lib/calc/format';
import { messages } from '@/lib/i18n/messages';
import { evaluarReto, META_SEMANAL_MAXIMA, validarMetaSemanal } from '@/lib/metricas';

type Props = {
  netoPorViaje: number | null;
  netoPorHora: number | null;
  jornadas: number;
  /** Registros semanales de la misma ventana. */
  semanas?: number;
  /** Jornada con el costo total más alto de la misma ventana; null si no hay. */
  jornadaCaraId: string | null;
};

export function RetoSemanal({
  netoPorViaje,
  netoPorHora,
  jornadas,
  semanas = 0,
  jornadaCaraId,
}: Props) {
  const [meta, setMeta] = useState('');
  const copys = messages.metricas.reto;

  const validacion = validarMetaSemanal(meta);
  const metaNumerica = validacion.tipo === 'valida' ? validacion.valor : null;
  const error =
    validacion.tipo === 'invalida'
      ? validacion.motivo === 'masDelMaximo'
        ? copys.errores.masDelMaximo(formatearMoneda(META_SEMANAL_MAXIMA, 0))
        : copys.errores[validacion.motivo]
      : null;
  const hayPromedios = netoPorViaje !== null || netoPorHora !== null;

  const { estado, estimacion, pocasJornadas } = evaluarReto({
    metaSemanal: metaNumerica,
    netoPorViaje,
    netoPorHora,
    jornadas,
    semanas,
  });

  return (
    <section className="rounded-3xl border border-line bg-surface p-5 shadow-sm">
      <h2 className="text-base font-semibold text-fg">{copys.title}</h2>
      <p className="mt-1 text-sm leading-relaxed text-muted">{copys.subtitle}</p>

      <label
        htmlFor="meta-semanal"
        className="mt-4 block text-xs font-semibold uppercase tracking-wide text-dim"
      >
        {copys.label}
      </label>
      <input
        id="meta-semanal"
        type="number"
        inputMode="numeric"
        min={1}
        max={META_SEMANAL_MAXIMA}
        step={100}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? 'meta-semanal-error' : undefined}
        value={meta}
        onChange={(event) => setMeta(event.target.value)}
        placeholder={copys.placeholder}
        className="mt-1 w-full rounded-xl border border-line bg-surface-2 px-4 py-3 text-base tabular-nums text-fg placeholder:text-dim focus:border-gain focus:outline-none"
      />

      {error ? (
        <p id="meta-semanal-error" role="alert" className="mt-1.5 text-xs font-medium text-danger">
          {error}
        </p>
      ) : null}

      {estado === 'sinDatos' ? (
        <p className="mt-4 rounded-2xl bg-surface-2 p-4 text-sm leading-relaxed text-muted">
          {copys.sinEstimacion}
        </p>
      ) : null}

      {estado === 'sinMargen' ? (
        <div className="mt-4 rounded-2xl bg-danger-soft p-4" role="status">
          <p className="text-sm font-medium leading-relaxed text-fg">{copys.sinMargen}</p>
          {jornadaCaraId ? (
            <Link
              href={`/dashboard/periodos/${jornadaCaraId}`}
              className="mt-2 inline-flex min-h-12 items-center text-sm font-semibold text-fg underline underline-offset-2"
            >
              {copys.verJornadaCara}
            </Link>
          ) : null}
        </div>
      ) : null}

      {estimacion ? (
        <div className="mt-4 space-y-3" aria-live="polite">
          <p className="text-sm font-medium text-fg">
            Para ganar {formatearMoneda(estimacion.meta, 0)} a la semana:
          </p>
          <dl className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-surface-2 px-3 py-3 text-center">
              <dt className="text-[11px] text-dim">{copys.viajes}</dt>
              <dd className="mt-1 text-2xl font-extrabold tabular-nums text-gain">
                {estimacion.viajes === null ? '—' : estimacion.viajes}
              </dd>
            </div>
            <div className="rounded-2xl bg-surface-2 px-3 py-3 text-center">
              <dt className="text-[11px] text-dim">{copys.horas}</dt>
              <dd className="mt-1 text-2xl font-extrabold tabular-nums text-gain">
                {estimacion.horas === null ? '—' : formatearCantidad(estimacion.horas, 1)}
              </dd>
            </div>
          </dl>
          <p className="text-xs leading-relaxed text-muted">{copys.hint}</p>
        </div>
      ) : null}

      {hayPromedios ? (
        <div className="mt-4 border-t border-line pt-3">
          <p className="text-[11px] uppercase tracking-wide text-dim">{copys.base}</p>
          <p className="mt-1 text-xs leading-relaxed text-muted">
            {semanas > 0
              ? copys.baseConSemanas(jornadas, semanas)
              : `${jornadas} ${jornadas === 1 ? copys.baseJornada : copys.baseJornadas}`}
          </p>
          <p className="mt-1 text-xs tabular-nums text-muted">
            {copys.baseViaje}: {formatearMoneda(netoPorViaje)} · {copys.baseHora}:{' '}
            {formatearMoneda(netoPorHora)}
          </p>
          {pocasJornadas ? (
            <p className="mt-1 text-xs font-medium leading-relaxed text-fg">
              {copys.pocasJornadas}
            </p>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
