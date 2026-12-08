import { formatearMoneda } from '@/lib/calc/format';
import { messages } from '@/lib/i18n/messages';
import type { NetoSemana } from '@/lib/historial-metricas';

const copys = messages.metricas.grafica;

const ANCHO = 320;
const ALTO = 120;
const BASE = 60; // y of the zero line: positives grow up, negatives grow down
const MAX_BARRA = 52;
const SEPARACION = 8;

function etiqueta(fecha: Date): string {
  return new Intl.DateTimeFormat('es-MX', { day: '2-digit', month: 'short' }).format(fecha);
}

export function GraficaSemanal({ semanas }: { semanas: NetoSemana[] }) {
  const maximo = Math.max(...semanas.map((s) => Math.abs(s.neto)), 0);
  const ancho = (ANCHO - SEPARACION * (semanas.length + 1)) / semanas.length;

  const resumen = copys.resumen(
    semanas
      .map((s) =>
        copys.semana(
          etiqueta(s.inicio),
          s.jornadas === 0 ? copys.sinJornadas : formatearMoneda(s.neto, 0),
        ),
      )
      .join('; '),
  );

  return (
    <section className="rounded-3xl border border-line bg-surface p-5 shadow-sm">
      <h2 className="text-base font-semibold text-fg">{copys.title}</h2>
      <p className="mt-1 text-xs text-muted">{copys.hint}</p>

      <svg
        role="img"
        aria-label={resumen}
        viewBox={`0 0 ${ANCHO} ${ALTO + 16}`}
        className="mt-4 h-auto w-full"
      >
        <line
          x1={0}
          x2={ANCHO}
          y1={BASE}
          y2={BASE}
          className="stroke-line-strong"
          strokeWidth={1}
        />
        {semanas.map((semana, i) => {
          const x = SEPARACION + i * (ancho + SEPARACION);
          const alto =
            semana.jornadas === 0 || maximo === 0
              ? 0
              : Math.max((Math.abs(semana.neto) / maximo) * MAX_BARRA, 2);
          const positivo = semana.neto >= 0;

          return (
            <g key={semana.inicio.getTime()}>
              {alto === 0 ? (
                <rect x={x} y={BASE - 1} width={ancho} height={2} className="fill-line-strong" />
              ) : (
                <rect
                  x={x}
                  y={positivo ? BASE - alto : BASE}
                  width={ancho}
                  height={alto}
                  rx={3}
                  className={positivo ? 'fill-current text-gain' : 'fill-current text-danger'}
                />
              )}
              <text
                x={x + ancho / 2}
                y={ALTO + 8}
                textAnchor="middle"
                className="fill-dim text-[9px]"
              >
                {etiqueta(semana.inicio)}
              </text>
            </g>
          );
        })}
      </svg>
    </section>
  );
}
