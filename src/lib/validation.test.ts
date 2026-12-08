import { describe, expect, it } from 'vitest';

import { savePeriodoSchema } from './periodo-schema';
import { messages } from './i18n/messages';
import {
  cambiarContrasenaSchema,
  emailSchema,
  loginSchema,
  passwordSchema,
  registerSchema,
} from './validation';

describe('emailSchema', () => {
  it('normalizes surrounding spaces and uppercase', () => {
    expect(emailSchema.parse('  Chofer@Ejemplo.COM ')).toBe('chofer@ejemplo.com');
  });

  it('rejects a malformed email', () => {
    expect(emailSchema.safeParse('no-es-correo').success).toBe(false);
  });
});

describe('passwordSchema', () => {
  it('requires at least 8 characters', () => {
    expect(passwordSchema.safeParse('1234567').success).toBe(false);
    expect(passwordSchema.safeParse('12345678').success).toBe(true);
  });
});

describe('registerSchema', () => {
  it('accepts a registration without a name', () => {
    const parsed = registerSchema.safeParse({
      email: 'chofer@ejemplo.com',
      password: 'secreto123',
    });

    expect(parsed.success).toBe(true);
  });

  it('rejects an invalid email', () => {
    const parsed = registerSchema.safeParse({
      email: 'chofer',
      password: 'secreto123',
    });

    expect(parsed.success).toBe(false);
  });
});

describe('loginSchema', () => {
  it('rejects an empty password', () => {
    expect(
      loginSchema.safeParse({ email: 'chofer@ejemplo.com', password: '' }).success,
    ).toBe(false);
  });
});

describe('savePeriodoSchema', () => {
  const base = {
    tipo: 'dia' as const,
    fechaInicio: '2026-03-10T12:00:00.000Z',
    viajes: 20,
    km: 150,
    ingresoPlataforma: 1200,
  };

  it('accepts a minimal period', () => {
    expect(savePeriodoSchema.safeParse(base).success).toBe(true);
  });

  it('rejects negative amounts', () => {
    const parsed = savePeriodoSchema.safeParse({ ...base, km: -1 });
    expect(parsed.success).toBe(false);
  });

  it('rejects an unknown period type', () => {
    const parsed = savePeriodoSchema.safeParse({ ...base, tipo: 'mes' });
    expect(parsed.success).toBe(false);
  });

  it.each(['UBER', 'DIDI', 'INDRIVE', 'VARIAS'])('accepts the platform %s', (plataforma) => {
    expect(savePeriodoSchema.safeParse({ ...base, plataforma }).success).toBe(true);
  });

  it('treats the platform as optional and clearable', () => {
    expect(savePeriodoSchema.safeParse({ ...base, plataforma: null }).success).toBe(true);
    expect(savePeriodoSchema.safeParse(base).success).toBe(true);
  });

  it('rejects an unknown platform', () => {
    expect(savePeriodoSchema.safeParse({ ...base, plataforma: 'RAPPI' }).success).toBe(false);
  });
});

describe('cambiarContrasenaSchema', () => {
  const ok = {
    currentPassword: 'vieja-clave-1',
    newPassword: 'nueva-clave-2',
    confirmPassword: 'nueva-clave-2',
  };

  it('accepts a valid change', () => {
    expect(cambiarContrasenaSchema.safeParse(ok).success).toBe(true);
  });

  it('requires the current password', () => {
    expect(cambiarContrasenaSchema.safeParse({ ...ok, currentPassword: '' }).success).toBe(false);
  });

  it('applies the register strength rules to the new password', () => {
    const short = cambiarContrasenaSchema.safeParse({
      ...ok,
      newPassword: 'corta',
      confirmPassword: 'corta',
    });
    expect(short.success).toBe(false);
  });

  it('rejects a confirmation that does not match', () => {
    const parsed = cambiarContrasenaSchema.safeParse({ ...ok, confirmPassword: 'otra-clave-3' });
    expect(parsed.success).toBe(false);
    expect(parsed.error?.issues[0]?.message).toBe(messages.auth.errors.passwordsDontMatch);
  });

  it('rejects a new password equal to the current one', () => {
    const parsed = cambiarContrasenaSchema.safeParse({
      currentPassword: 'misma-clave-1',
      newPassword: 'misma-clave-1',
      confirmPassword: 'misma-clave-1',
    });
    expect(parsed.success).toBe(false);
    expect(parsed.error?.issues[0]?.message).toBe(messages.plan.cuenta.password.sameAsCurrent);
  });
});
