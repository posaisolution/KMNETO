import type { Metadata } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { redirect } from 'next/navigation';

import { ProLock } from '@/components/pro-lock';
import { CompararPlataformas } from '@/components/dashboard/comparar-plataformas';
import { GraficaSemanal } from '@/components/dashboard/grafica-semanal';
import { RetoSemanal } from '@/components/dashboard/reto-semanal';
import { auth } from '@/lib/auth';
import { getAccesoPro } from '@/lib/billing/acceso-usuario';
import { formatearCantidad, formatearMoneda } from '@/lib/calc/format';
import { compararPlataformas } from '@/lib/calc/plataformas';
import {
  compararNeto,
  netoPorSemana,
  parsePeriodo,
  PERIODOS,
  rangoDePeriodo,
  type PeriodoId,
} from '@/lib/historial-metricas';
import { messages } from '@/lib/i18n/messages';
import {
  haySemanaSolapada,
  jornadaMasCara,
  mejoresDias,
  resumir,
  ultimaSemana,
  type RegistroDia,
} from '@/lib/metricas';
import { resultadoDe } from '@/lib/periodos';
import { prisma } from '@/lib/prisma';

export const instant = false;

export const metadata: Metadata = {
  title: `${messages.metricas.title} · ${messages.app.title}`,
};

const copys = messages.metricas;

/** Tope de filas por consulta; el rango elegido ya acota el resultado. */
const MAX_FILAS = 1000;

type Props = { searchParams?: Promise<{ p?: string | string[] }> };

export default async function MetricasPage({ searchParams }: Props = {}) {
  const session = await auth();

  if (!session?.user?.id) {
    redirect('/login?next=%2Fdashboard%2Fmetricas');
  }

  // Gate on the server, from the DB, before any metrics query: non-Pro users
  // must never receive metrics data, even via direct URL.
  const acceso = await getAccesoPro(session.user.id);

  if (!acceso.isPro) {
    return (
      <Shell>
        <ProLock
          title={messages.plan.lock.metricasTitle}
          body={messages.plan.lock.metricasBody}
        />
      </Shell>
    );
  }

  const periodo = parsePeriodo((await searchParams)?.p);
  const ahora = new Date();
  const { actual, previo } = rangoDePeriodo(periodo, ahora);
  const userId = session.user.id;

  // Window for the chart and the previous-period comparison: it starts at the
  // earliest of the first chart week and the start of the previous range.
  const inicioGrafica = netoPorSemana([], ahora)[0].inicio;
  const desdeHistorial = new Date(
    Math.min(inicioGrafica.getTime(), previo.desde.getTime()),
  );
  const hastaHistorial = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate() + 1);

  const [periodos, historial] = await Promise.all([
    prisma.periodo.findMany({
      where:
        periodo === '7d'
          ? // Anchored on the latest record (see `ultimaSemana`), so a driver
            // who captures late still sees their week.
            { userId, deletedAt: null }
          : {
              userId,
              deletedAt: null,
              fechaInicio: { gte: actual.desde, lt: actual.hasta },
            },
      include: { imprevistos: true },
      orderBy: { fechaInicio: 'desc' },
      take: periodo === '7d' ? 60 : MAX_FILAS,
    }),
    prisma.periodo.findMany({
      where: {
        userId,
        deletedAt: null,
        fechaInicio: { gte: desdeHistorial, lt: hastaHistorial },
      },
      include: { imprevistos: true },
      orderBy: { fechaInicio: 'desc' },
      take: MAX_FILAS,
    }),
  ]);

  const registros: RegistroDia[] = periodos.map((periodo) => {
    const resultado = resultadoDe(periodo);
    return {
      id: periodo.id,
      fecha: periodo.fechaInicio,
      neto: resultado.neto,
      costoTotal: resultado.costoTotal,
      viajes: periodo.viajes,
      km: periodo.km,
      horas: periodo.horasConectado,
      esSemana: periodo.tipo === 'semana',
    };
  });

  // The weekly challenge always works on the last 7 days; the summary follows
  // the selected period.
  const ventanaSemana = ultimaSemana(registros);
  const resumenSemana = resumir(ventanaSemana);
  const jornadaCara = jornadaMasCara(ventanaSemana);
  const resumen = periodo === '7d' ? resumenSemana : resumir(registros);
  // Only the records behind the summary total can be counted twice in it.
  const posibleDobleConteo = haySemanaSolapada(periodo === '7d' ? ventanaSemana : registros);

  const netosHistorial = historial.map((fila) => ({
    fecha: fila.fechaInicio,
    neto: resultadoDe(fila).neto,
  }));
  const semanas = netoPorSemana(netosHistorial, ahora);
  const enRango = (fecha: Date, rango: { desde: Date; hasta: Date }) =>
    fecha.getTime() >= rango.desde.getTime() && fecha.getTime() < rango.hasta.getTime();
  const sumaNeto = (rango: { desde: Date; hasta: Date }) =>
    netosHistorial
      .filter((registro) => enRango(registro.fecha, rango))
      .reduce((total, registro) => total + registro.neto, 0);
  const variacion = compararNeto(sumaNeto(actual), sumaNeto(previo));
  const dias = mejoresDias(registros);
  // Same window as the rest of the page; the totals come from the calc engine.
  const comparacion = compararPlataformas(
    periodos.map((periodo) => ({
      plataforma: periodo.plataforma,
      neto: resultadoDe(periodo).neto,
      viajes: periodo.viajes,
      km: periodo.km,
      horas: periodo.horasConectado,
    })),
  );

  return (
    <Shell>
      <header>
        <h1 className="text-3xl font-extrabold tracking-tight text-fg">{copys.title}</h1>
        <p className="mt-1 text-sm text-muted">{copys.subtitle}</p>
      </header>

      <SelectorPeriodo activo={periodo} />

      {registros.length === 0 ? (
        <section className="rounded-3xl border border-dashed border-line-strong bg-surface p-8 text-center">
          <h2 className="text-base font-semibold text-fg">{copys.empty.title}</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">{copys.empty.body}</p>
          <Link
            href="/calculadora"
            className="mt-5 inline-block rounded-2xl bg-gain px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:opacity-90"
          >
            {copys.empty.cta}
          </Link>
        </section>
      ) : (
        <>
          {resumen === null ? (
            <section className="rounded-3xl border border-dashed border-line-strong bg-surface p-6 text-center">
              <p className="text-sm text-muted">{copys.mejoresDias.sinDatos}</p>
            </section>
          ) : (
            <section className="rounded-3xl border border-line bg-surface p-5 shadow-sm">
              <h2 className="text-base font-semibold text-fg">
                {periodo === '7d' ? copys.semana.title : copys.selector.titulos[periodo]}
              </h2>
              <p className="mt-1 text-xs text-muted">
                {periodo === '7d' ? copys.semana.hint : copys.selector.hintVentana}
              </p>

              <p
                className={`mt-4 text-3xl font-extrabold tabular-nums ${
                  resumen.neto >= 0 ? 'text-gain' : 'text-danger'
                }`}
              >
                {formatearMoneda(resumen.neto, 0)}
              </p>
              <p className="text-xs text-dim">{copys.semana.neto}</p>
              {resumen.semanas > 0 ? (
                <p className="mt-1 text-xs text-muted">
                  {copys.semana.semanasIncluidas(resumen.semanas)}
                </p>
              ) : null}
              {posibleDobleConteo ? (
                <p
                  role="status"
                  className="mt-2 rounded-xl bg-danger-soft px-3 py-2 text-xs font-medium leading-relaxed text-fg"
                >
                  {copys.semana.posibleDobleConteo}
                </p>
              ) : null}
              {variacion === null ? null : (
                <p className="mt-1 text-xs font-semibold text-fg">
                  {textoVariacion(variacion)} {copys.comparacion.vs[periodo]}
                </p>
              )}

              <dl className="mt-4 grid grid-cols-4 gap-2 text-center">
                <div className="rounded-xl bg-surface-2 px-1 py-2">
                  <dt className="text-[11px] text-dim">{copys.semana.jornadas}</dt>
                  <dd className="text-sm font-semibold tabular-nums text-fg">
                    {resumen.jornadas}
                  </dd>
                </div>
                <div className="rounded-xl bg-surface-2 px-1 py-2">
                  <dt className="text-[11px] text-dim">{copys.semana.viajes}</dt>
                  <dd className="text-sm font-semibold tabular-nums text-fg">
                    {resumen.viajes}
                  </dd>
                </div>
                <div className="rounded-xl bg-surface-2 px-1 py-2">
                  <dt className="text-[11px] text-dim">{copys.semana.km}</dt>
                  <dd className="text-sm font-semibold tabular-nums text-fg">
                    {formatearCantidad(resumen.km, 0)}
                  </dd>
                </div>
                <div className="rounded-xl bg-surface-2 px-1 py-2">
                  <dt className="text-[11px] text-dim">{copys.semana.horas}</dt>
                  <dd className="text-sm font-semibold tabular-nums text-fg">
                    {resumen.horas === null ? '—' : formatearCantidad(resumen.horas, 1)}
                  </dd>
                </div>
              </dl>
            </section>
          )}

          {resumen === null ? null : (
            <section className="rounded-3xl border border-line bg-surface p-5 shadow-sm">
              <h2 className="text-base font-semibold text-fg">{copys.promedios.title}</h2>
              <p className="mt-1 text-xs text-muted">{copys.promedios.hint}</p>

              <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
                <div className="rounded-xl bg-surface-2 px-1 py-3">
                  <dt className="text-[11px] text-dim">
                    {copys.promedios.netoPorJornada}
                  </dt>
                  <dd className="mt-1 text-sm font-semibold tabular-nums text-fg">
                    {formatearMoneda(resumen.netoPorJornada)}
                  </dd>
                </div>
                <div className="rounded-xl bg-surface-2 px-1 py-3">
                  <dt className="text-[11px] text-dim">{copys.promedios.netoPorViaje}</dt>
                  <dd className="mt-1 text-sm font-semibold tabular-nums text-fg">
                    {formatearMoneda(resumen.netoPorViaje)}
                  </dd>
                </div>
                <div className="rounded-xl bg-surface-2 px-1 py-3">
                  <dt className="text-[11px] text-dim">{copys.promedios.netoPorHora}</dt>
                  <dd className="mt-1 text-sm font-semibold tabular-nums text-fg">
                    {formatearMoneda(resumen.netoPorHora)}
                  </dd>
                </div>
              </dl>

              {resumen.netoPorHora === null ? (
                <p className="mt-3 text-xs leading-relaxed text-muted">
                  {copys.promedios.sinHoras}
                </p>
              ) : null}
            </section>
          )}

          <GraficaSemanal semanas={semanas} />

          <CompararPlataformas comparacion={comparacion} />

          <RetoSemanal
            netoPorViaje={resumenSemana?.netoPorViaje ?? null}
            netoPorHora={resumenSemana?.netoPorHora ?? null}
            jornadas={resumenSemana?.jornadas ?? 0}
            semanas={resumenSemana?.semanas ?? 0}
            jornadaCaraId={jornadaCara?.id ?? null}
          />

          <section className="rounded-3xl border border-line bg-surface p-5 shadow-sm">
            <h2 className="text-base font-semibold text-fg">{copys.mejoresDias.title}</h2>
            <p className="mt-1 text-xs text-muted">{copys.mejoresDias.hint}</p>

            {dias.length === 0 ? (
              <p className="mt-4 text-sm text-muted">{copys.mejoresDias.sinDatos}</p>
            ) : (
              <ul className="mt-4 space-y-2">
                {dias.map((dia) => (
                  <li
                    key={dia.dia}
                    className="flex items-center justify-between rounded-xl bg-surface-2 px-3 py-2"
                  >
                    <div>
                      <p className="text-sm font-semibold text-fg">
                        {copys.dias[String(dia.dia) as keyof typeof copys.dias]}
                      </p>
                      <p className="text-[11px] text-dim">
                        {dia.jornadas}{' '}
                        {dia.jornadas === 1
                          ? copys.mejoresDias.unaJornada
                          : copys.mejoresDias.jornadas}
                      </p>
                    </div>
                    <p
                      className={`text-sm font-bold tabular-nums ${
                        dia.promedioNeto >= 0 ? 'text-gain' : 'text-danger'
                      }`}
                    >
                      {formatearMoneda(dia.promedioNeto)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}

      <section className="text-center">
        <a
          href={`/dashboard/metricas/exportar?p=${periodo}`}
          className="inline-flex min-h-12 w-full items-center justify-center rounded-2xl border border-line-strong bg-surface px-5 py-3 text-sm font-semibold text-fg shadow-sm transition hover:bg-surface-2"
        >
          {copys.exportar.boton}
        </a>
        <p className="mt-2 text-xs text-muted">{copys.exportar.hint}</p>
      </section>
    </Shell>
  );
}

/** "+12 %" / "-8 %": rounded only here, at display. */
function textoVariacion(porcentaje: number): string {
  const redondeado = Math.round(porcentaje);
  return `${redondeado > 0 ? '+' : ''}${redondeado} %`;
}

function SelectorPeriodo({ activo }: { activo: PeriodoId }) {
  return (
    <nav aria-label={copys.selector.label} className="grid grid-cols-4 gap-2">
      {PERIODOS.map((id) => (
        <Link
          key={id}
          href={`/dashboard/metricas?p=${id}`}
          aria-current={id === activo ? 'page' : undefined}
          className={`flex min-h-12 items-center justify-center rounded-2xl border px-1 text-center text-xs font-semibold transition ${
            id === activo
              ? 'border-gain bg-gain text-white'
              : 'border-line bg-surface text-fg hover:bg-surface-2'
          }`}
        >
          {copys.selector.opciones[id]}
        </Link>
      ))}
    </nav>
  );
}

function Shell({ children }: { children: ReactNode }) {
  return (
    <div className="relative min-h-screen">
      <div className="aurora" aria-hidden="true" />

      <header className="relative z-10 border-b border-line bg-surface/90 px-5 py-4 backdrop-blur">
        <div className="mx-auto flex max-w-xl items-center justify-between">
          <Link href="/dashboard" className="text-lg font-bold text-fg">
            {messages.app.title}
          </Link>
          <Link
            href="/dashboard"
            className="text-sm font-medium text-muted transition hover:text-fg"
          >
            {copys.back}
          </Link>
        </div>
      </header>

      <main className="relative z-10 px-5 pb-16 pt-8">
        <div className="mx-auto max-w-xl space-y-6">{children}</div>
      </main>
    </div>
  );
}
