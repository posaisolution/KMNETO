import { describe, expect, it } from 'vitest';

import { CONFIRMACION_ELIMINAR, confirmaEliminacion } from './eliminar-cuenta';

describe('confirmaEliminacion', () => {
  it('accepts exactly ELIMINAR', () => {
    expect(CONFIRMACION_ELIMINAR).toBe('ELIMINAR');
    expect(confirmaEliminacion('ELIMINAR')).toBe(true);
  });

  it.each(['eliminar', 'Eliminar', ' ELIMINAR', 'ELIMINAR ', 'ELIMINAR!', '', null, undefined, 3])(
    'rejects %s',
    (value) => {
      expect(confirmaEliminacion(value)).toBe(false);
    },
  );
});
