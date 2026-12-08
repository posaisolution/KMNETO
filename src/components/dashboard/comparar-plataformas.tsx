import { formatearMoneda } from '@/lib/calc/format';
import type { ComparacionPlataformas } from '@/lib/calc/plataformas';
import { messages } from '@/lib/i18n/messages';

const copys = messages.metricas.plataformas;

/** "¿Qué app te deja más?": net per hour, per trip and per km for each platform. */
export function CompararPlataformas({ comparacion }: { comparacion: ComparacionPlataformas }) {
  return (
    <section className="rounded-3xl border border-line bg-surface p-5 shadow-sm">
      <h2 className="text-base font-semibold text-fg">{copys.title}</h2>
      <p className="mt-1 text-xs text-muted">{copys.hint}</p>

      {comparacion.comparable ? (
        <ul className="mt-4 space-y-2">
          {comparacion.plataformas.map((resumen) => (
            <li key={resumen.plataforma} className="rounded-xl bg-surface-2 px-3 py-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-semibold text-fg">
                  {messages.plataforma.nombres[resumen.plataforma]}
                </p>
                {comparacion.mejor === resumen.plataforma ? (
                  <span className="rounded-full bg-gain-soft px-2.5 py-1 text-[11px] font-semibold text-gain">
                    {copys.mejor}
                  </span>
                ) : null}
              </div>

              <dl className="mt-2 grid grid-cols-3 gap-2 text-center">
                <div>
                  <dt className="text-[11px] text-dim">{copys.porHora}</dt>
                  <dd className="text-sm font-semibold tabular-nums text-fg">
                    {formatearMoneda(resumen.netoPorHora)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] text-dim">{copys.porViaje}</dt>
                  <dd className="text-sm font-semibold tabular-nums text-fg">
                    {formatearMoneda(resumen.netoPorViaje)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] text-dim">{copys.porKm}</dt>
                  <dd className="text-sm font-semibold tabular-nums text-fg">
                    {formatearMoneda(resumen.netoPorKm)}
                  </dd>
                </div>
              </dl>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-4 text-sm text-muted">{copys.sinDatos}</p>
      )}

      <p className="mt-3 text-xs text-dim">{copys.excluyeVarias}</p>
    </section>
  );
}
