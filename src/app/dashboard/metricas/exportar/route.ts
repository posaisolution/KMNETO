import { requirePro } from '@/lib/billing/acceso-usuario';
import { construirCsv, type CeldaCsv, type ColumnaCsv } from '@/lib/csv';
import { parsePeriodo, rangoDePeriodo } from '@/lib/historial-metricas';
import { messages } from '@/lib/i18n/messages';
import { resultadoDe } from '@/lib/periodos';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

/** Tope de filas por exportación; el rango ya acota el resultado. */
const MAX_FILAS = 1000;

const copys = messages.metricas.exportar;
const columnasCopy = copys.columnas;

const COLUMNAS: ColumnaCsv[] = [
  { titulo: columnasCopy.fecha },
  { titulo: columnasCopy.tipo },
  { titulo: columnasCopy.plataforma },
  { titulo: columnasCopy.viajes, decimales: 0 },
  { titulo: columnasCopy.horas },
  { titulo: columnasCopy.km },
  { titulo: columnasCopy.ingresoPlataforma },
  { titulo: columnasCopy.propinasYEfectivo },
  { titulo: columnasCopy.gasolina },
  { titulo: columnasCopy.renta },
  { titulo: columnasCopy.celularRecargas },
  { titulo: columnasCopy.imprevistos },
  { titulo: columnasCopy.otrosGastos },
  { titulo: columnasCopy.ingresoTotal },
  { titulo: columnasCopy.costoTotal },
  { titulo: columnasCopy.neto },
  { titulo: columnasCopy.netoPorHora },
  { titulo: columnasCopy.netoPorKm },
];

function dosDigitos(n: number): string {
  return String(n).padStart(2, '0');
}

/** YYYY-MM-DD en hora local, igual que el resto de las fechas del proyecto. */
function isoLocal(fecha: Date): string {
  return `${fecha.getFullYear()}-${dosDigitos(fecha.getMonth() + 1)}-${dosDigitos(fecha.getDate())}`;
}

function nombreDeTipo(tipo: string): string {
  return tipo === 'semana' ? messages.periodo.semana : messages.periodo.dia;
}

function nombreDePlataforma(plataforma: string | null): string | null {
  if (plataforma === null) {
    return null;
  }
  const nombres: Record<string, string> = messages.plataforma.nombres;
  return nombres[plataforma] ?? plataforma;
}

const NO_STORE = { 'Cache-Control': 'no-store' } as const;

/**
 * Exporta las jornadas del periodo elegido a CSV (Pro). Misma regla que la
 * página: sesión y plan se resuelven en el servidor, desde la base de datos,
 * antes de leer una sola jornada. Sin sesión 401; sin Pro 403; sin datos.
 */
export async function GET(request: Request): Promise<Response> {
  const acceso = await requirePro();
  if (!acceso.ok) {
    return new Response(null, {
      status: acceso.reason === 'auth' ? 401 : 403,
      headers: NO_STORE,
    });
  }

  const periodo = parsePeriodo(new URL(request.url).searchParams.get('p') ?? undefined);
  const ahora = new Date();
  const { actual } = rangoDePeriodo(periodo, ahora);

  const periodos = await prisma.periodo.findMany({
    where: {
      userId: acceso.userId,
      deletedAt: null,
      fechaInicio: { gte: actual.desde, lt: actual.hasta },
    },
    include: { imprevistos: true },
    orderBy: { fechaInicio: 'asc' },
    take: MAX_FILAS,
  });

  const filas: CeldaCsv[][] = periodos.map((fila) => {
    const r = resultadoDe(fila);
    return [
      isoLocal(fila.fechaInicio),
      nombreDeTipo(fila.tipo),
      nombreDePlataforma(fila.plataforma),
      fila.viajes,
      fila.horasConectado,
      fila.km,
      fila.ingresoPlataforma,
      fila.propinasYEfectivo,
      r.gasolina,
      r.renta,
      r.celularRecargas,
      r.imprevistos,
      r.otrosGastos,
      r.ingresoTotal,
      r.costoTotal,
      r.neto,
      r.netoPorHora,
      r.netoPorKm,
    ];
  });

  const archivo = `${copys.archivo}-${periodo}-${isoLocal(ahora)}.csv`;

  return new Response(construirCsv(COLUMNAS, filas), {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${archivo}"`,
      ...NO_STORE,
    },
  });
}
