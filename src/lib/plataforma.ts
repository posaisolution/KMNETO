/** Platforms a driver can tag a saved jornada with. Mirrors the Prisma enum `Plataforma`. */
export const PLATAFORMAS = ['UBER', 'DIDI', 'INDRIVE', 'VARIAS'] as const;

export type PlataformaValor = (typeof PLATAFORMAS)[number];

export function esPlataforma(value: unknown): value is PlataformaValor {
  return typeof value === 'string' && (PLATAFORMAS as readonly string[]).includes(value);
}
