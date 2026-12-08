import { explicarResultado } from '../calc/explicar';
import { formatearMoneda, formatearPorcentaje } from '../calc/format';
import { ResultadoPeriodo } from '../calc/types';
import { messages } from './messages';

export type TipoPeriodo = 'dia' | 'semana';

/**
 * Plain-language sentence(s) under "Ganancia neta". Pure: it only words the
 * numbers the calculation already produced.
 */
export function mensajeResultado(
  resultado: ResultadoPeriodo,
  periodo: TipoPeriodo
): string {
  const copys = messages.explicacionResultado;
  const explicacion = explicarResultado(resultado);
  const cuando = periodo === 'dia' ? copys.esteDia : copys.estaSemana;
  const principal = explicacion.costoPrincipal;
  const rubro = principal ? copys.rubros[principal.rubro] : null;
  const porcentaje = principal ? formatearPorcentaje(principal.fraccionIngreso, 0) : '';

  const partes: string[] = [];

  if (explicacion.estado === 'tablas') {
    partes.push(copys.tablas(cuando));
  } else if (explicacion.estado === 'perdida') {
    partes.push(copys.perdiste(cuando, formatearMoneda(-explicacion.neto)));
    if (principal && rubro) {
      partes.push(copys.seLlevo(rubro.sujeto, rubro.verbo, porcentaje));
    }
    partes.push(
      copys.minimos(
        explicacion.minimoPorViaje === null
          ? null
          : formatearMoneda(explicacion.minimoPorViaje),
        explicacion.minimoPorHora === null
          ? null
          : formatearMoneda(explicacion.minimoPorHora)
      )
    );
  } else {
    partes.push(
      copys.quedaron(
        formatearMoneda(explicacion.neto),
        explicacion.netoPorHora === null ? null : formatearMoneda(explicacion.netoPorHora)
      )
    );
    if (principal && rubro) {
      partes.push(copys.gastoMasGrande(rubro.sujetoMin, porcentaje));
    }
  }

  return partes.filter((parte) => parte !== '').join(' ');
}
