import { describe, expect, it } from 'vitest';

import { construirCsv, type ColumnaCsv } from './csv';

const BOM = '\uFEFF';

const columnas: ColumnaCsv[] = [
  { titulo: 'Texto' },
  { titulo: 'Monto' },
  { titulo: 'Viajes', decimales: 0 },
];

describe('construirCsv', () => {
  it('starts with a BOM, uses CRLF and ends with a line break', () => {
    const csv = construirCsv(columnas, [['a', 1, 2]]);
    expect(csv).toBe(`${BOM}Texto,Monto,Viajes\r\na,1.00,2\r\n`);
  });

  it('writes only the header when there are no rows', () => {
    expect(construirCsv(columnas, [])).toBe(`${BOM}Texto,Monto,Viajes\r\n`);
  });

  it('formats numbers with a dot and the column decimals, negatives stay numbers', () => {
    const csv = construirCsv(columnas, [['x', -12.345, 3.4]]);
    expect(csv).toBe(`${BOM}Texto,Monto,Viajes\r\nx,-12.35,3\r\n`);
    expect(csv).not.toContain("'-");
  });

  it('leaves null, undefined, NaN and Infinity as empty cells', () => {
    const csv = construirCsv(columnas, [
      [null, Number.NaN, Number.POSITIVE_INFINITY],
      [undefined, Number.NEGATIVE_INFINITY, null],
    ]);
    expect(csv).toBe(`${BOM}Texto,Monto,Viajes\r\n,,\r\n,,\r\n`);
    expect(csv).not.toMatch(/NaN|Infinity/);
  });

  it('quotes cells with commas, quotes and line breaks, doubling inner quotes', () => {
    const csv = construirCsv(columnas, [
      ['a,b', 0, 0],
      ['di "hola"', 0, 0],
      ['una\nlínea', 0, 0],
    ]);
    expect(csv).toContain('"a,b",0.00,0\r\n');
    expect(csv).toContain('"di ""hola""",0.00,0\r\n');
    expect(csv).toContain('"una\nlínea",0.00,0\r\n');
  });

  it("neutralizes formula injection in text cells with a leading '", () => {
    const csv = construirCsv(
      [{ titulo: 'Texto' }],
      [['=HYPERLINK("x")'], ['+1'], ['-1+1'], ['@SUM(A1)'], ['\tfoo'], ['\rbar'], ['normal']],
    );
    expect(csv).toContain(`\r\n"'=HYPERLINK(""x"")"\r\n`);
    expect(csv).toContain("\r\n'+1\r\n");
    expect(csv).toContain("\r\n'-1+1\r\n");
    expect(csv).toContain("\r\n'@SUM(A1)\r\n");
    expect(csv).toContain("\r\n'\tfoo\r\n");
    expect(csv).toContain('\r\n"\'\rbar"\r\n');
    expect(csv).toContain('\r\nnormal\r\n');
  });

  it('neutralizes the header cells too', () => {
    expect(construirCsv([{ titulo: '=cmd' }], [])).toBe(`${BOM}'=cmd\r\n`);
  });
});
