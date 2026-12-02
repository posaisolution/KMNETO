function required(key: string): string {
  const value = process.env[key];
  if (!value) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error(`Missing required environment variable: ${key}`);
    }
    return '';
  }
  return value;
}

function optional(key: string, fallback = ''): string {
  return process.env[key] ?? fallback;
}

/** Parses a non-negative integer env var; falls back on missing/invalid values. */
function optionalInt(key: string, fallback: number): number {
  const raw = process.env[key];
  if (raw === undefined || raw.trim() === '') return fallback;
  const n = Number(raw);
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : fallback;
}

export const env = {
  DATABASE_URL: required('DATABASE_URL'),
  AUTH_SECRET: required('AUTH_SECRET'),
  AUTH_URL: optional('AUTH_URL', 'http://localhost:3000'),
  APP_URL: optional('NEXT_PUBLIC_APP_URL', 'http://localhost:3000'),
  RESEND_API_KEY: optional('RESEND_API_KEY'),
  EMAIL_FROM: optional('EMAIL_FROM', 'KmNeto <no-reply@kmneto.app>'),
  // Pro billing (Mercado Pago). All optional so build never fails without them.
  MP_ACCESS_TOKEN: optional('MP_ACCESS_TOKEN'),
  MP_PUBLIC_KEY: optional('MP_PUBLIC_KEY'),
  MP_WEBHOOK_SECRET: optional('MP_WEBHOOK_SECRET'),
  CRON_SECRET: optional('CRON_SECRET'),
  PRO_GRACE_DAYS: optionalInt('PRO_GRACE_DAYS', 3),
  /** 0 = trial disabled */
  PRO_TRIAL_DAYS: optionalInt('PRO_TRIAL_DAYS', 0),
};
