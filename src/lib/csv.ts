/**
 * Constructor de CSV puro, pensado para abrir bien en Excel en español.
 *
 * - UTF-8 con BOM y saltos de línea CRLF.
 * - Números con `.` decimal y los decimales de su columna; null, undefined,
 *   NaN e Infinity salen como celda vacía.
 * - RFC 4180 para comas, comillas y saltos de línea.
 * - Los textos que empiezan con `=`, `+`, `-`, `@`, tab o CR llevan un `'`
 *   inicial para que Excel no los ejecute como fórmula. Los números nunca se
 *   tocan: un negativo sigue siendo un número.
 */

export type ColumnaCsv = {
  titulo: string;
  /** Decimales de las celdas numéricas de la columna. Por defecto 2. */
  decimales?: number;
};

export type CeldaCsv = string | number | null | undefined;

const BOM = '\uFEFF';
const SALTO = '\r\n';
const DECIMALES_POR_DEFECTO = 2;

function escapar(texto: string): string {
  return /[",\r\n]/.test(texto) ? `"${texto.replaceAll('"', '""')}"` : texto;
}

function celdaDeTexto(texto: string): string {
  const seguro = /^[=+\-@\t\r]/.test(texto) ? `'${texto}` : texto;
  return escapar(seguro);
}

function celda(valor: CeldaCsv, decimales: number): string {
  if (valor === null || valor === undefined) {
    return '';
  }
  if (typeof valor === 'number') {
    return Number.isFinite(valor) ? valor.toFixed(decimales) : '';
  }
  return celdaDeTexto(valor);
}

export function construirCsv(columnas: ColumnaCsv[], filas: CeldaCsv[][]): string {
  const encabezado = columnas.map((c) => celdaDeTexto(c.titulo)).join(',');
  const cuerpo = filas.map((fila) =>
    columnas
      .map((c, i) => celda(fila[i], c.decimales ?? DECIMALES_POR_DEFECTO))
      .join(','),
  );
  return BOM + [encabezado, ...cuerpo].join(SALTO) + SALTO;
}
