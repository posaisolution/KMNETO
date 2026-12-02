// Pure Pro-access logic. No DB, no UI. All date math is UTC.

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/** Payment status that grants access, as reported by Mercado Pago. */
export const ESTADO_PAGO_APROBADO = 'approved';

/**
 * A user has Pro when `now <= paidUntil + graceDays`.
 * A cancel request does not change this: access lasts until paidUntil
 * (plus grace), so cancelRequestedAt is intentionally ignored here.
 */
export function tienePro(
  user: { paidUntil: Date | null },
  now: Date,
  graceDays: number,
): boolean {
  if (!user.paidUntil) return false;
  const limit = user.paidUntil.getTime() + graceDays * MS_PER_DAY;
  return now.getTime() <= limit;
}

/**
 * Payment date + 1 calendar month (UTC). If the target month is shorter,
 * the day is clamped to the last day of that month (Jan 31 -> Feb 28/29).
 * Time of day is preserved.
 */
export function calcularPaidUntil(paymentDate: Date): Date {
  const year = paymentDate.getUTCFullYear();
  const month = paymentDate.getUTCMonth();
  const day = paymentDate.getUTCDate();

  const lastDayOfTarget = new Date(Date.UTC(year, month + 2, 0)).getUTCDate();
  const result = new Date(paymentDate.getTime());
  // Set day to 1 first so the month change cannot overflow.
  result.setUTCDate(1);
  result.setUTCMonth(month + 1);
  result.setUTCDate(Math.min(day, lastDayOfTarget));
  return result;
}

/**
 * Next paidUntil after a payment event.
 * - Only status `approved` extends; any other status returns `current` as is.
 * - Choice: new = max(current, calcularPaidUntil(paymentDate)). A late or
 *   replayed (older) payment notification can never shorten access that a
 *   later payment already granted. Deliberately not "current + 1 month":
 *   the contract is "payment date + 1 month", and stacking would grant
 *   extra time on duplicate/out-of-order notifications.
 */
export function extenderPaidUntil(
  current: Date | null,
  paymentDate: Date,
  paymentStatus: string,
): Date | null {
  if (paymentStatus !== ESTADO_PAGO_APROBADO) return current;
  const calculated = calcularPaidUntil(paymentDate);
  if (current && current.getTime() >= calculated.getTime()) return current;
  return calculated;
}
