// Shared failed-attempt policy for anything that verifies a password
// (login and change-password): 5 wrong tries lock the account for 15 minutes.

export const MAX_FAILED_LOGINS = 5;
export const LOCK_MINUTES = 15;

export function isLocked(lockedUntil: Date | null, now: number = Date.now()): boolean {
  return lockedUntil !== null && lockedUntil.getTime() > now;
}

export function nextFailedLoginState(
  failedLogins: number,
  now: number = Date.now(),
): { failedLogins: number; lockedUntil: Date | null } {
  const attempts = failedLogins + 1;
  const locked = attempts >= MAX_FAILED_LOGINS;
  return {
    failedLogins: locked ? 0 : attempts,
    lockedUntil: locked ? new Date(now + LOCK_MINUTES * 60 * 1000) : null,
  };
}
