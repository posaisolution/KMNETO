import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';

import { GraficaSemanal } from './grafica-semanal';
import { netoPorSemana } from '@/lib/historial-metricas';

const ahora = new Date(2026, 11, 16, 12);

describe('GraficaSemanal', () => {
  it('exposes an accessible text summary with every week', () => {
    const semanas = netoPorSemana(
      [
        { fecha: new Date(2026, 11, 15), neto: 1200 },
        { fecha: new Date(2026, 11, 8), neto: -300 },
      ],
      ahora,
    );
    render(<GraficaSemanal semanas={semanas} />);

    const grafica = screen.getByRole('img');
    const etiqueta = grafica.getAttribute('aria-label') ?? '';
    expect(etiqueta).toContain('$1,200');
    expect(etiqueta).toContain('-$300');
    expect(etiqueta).toContain('sin registros');
    expect(etiqueta.split(';')).toHaveLength(8);
  });

  it('draws positive bars with text-gain and negative bars with text-danger', () => {
    const semanas = netoPorSemana(
      [
        { fecha: new Date(2026, 11, 15), neto: 1200 },
        { fecha: new Date(2026, 11, 8), neto: -300 },
      ],
      ahora,
    );
    const { container } = render(<GraficaSemanal semanas={semanas} />);

    expect(container.querySelectorAll('rect.text-gain')).toHaveLength(1);
    expect(container.querySelectorAll('rect.text-danger')).toHaveLength(1);
  });

  it('renders empty weeks as flat ticks, never as NaN geometry', () => {
    const { container } = render(<GraficaSemanal semanas={netoPorSemana([], ahora)} />);

    expect(container.querySelectorAll('rect.text-gain, rect.text-danger')).toHaveLength(0);
    expect(container.innerHTML).not.toMatch(/NaN|Infinity/);
  });
});
