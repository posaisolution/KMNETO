// When /pro/confirmando asks the server to sync with Mercado Pago (ms since mount).
// Bounded on purpose: each call may hit the MP API.

export const SYNC_SCHEDULE_MS: readonly number[] = [0, 8_000, 20_000, 45_000, 90_000, 180_000];

/** Same cap as the confirmation screen polling. */
export const MAX_SYNC_WAIT_MS = 5 * 60 * 1000;

/** Attempts that fire strictly before the wait budget ends. */
export function syncDelaysWithin(maxWaitMs: number): number[] {
  return SYNC_SCHEDULE_MS.filter((delay) => delay < maxWaitMs);
}
