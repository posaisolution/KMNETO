export const CONFIRMACION_ELIMINAR = 'ELIMINAR';

/** The typed confirmation must match exactly: no trimming, no case folding. */
export function confirmaEliminacion(value: unknown): boolean {
  return value === CONFIRMACION_ELIMINAR;
}
