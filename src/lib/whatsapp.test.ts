import { describe, expect, it } from 'vitest';

import { enlaceWhatsapp, normalizarNumero, whatsappHabilitado } from './whatsapp';

// Clearly fake number: 52 + 10 digits.
const FAKE = '525500000000';

describe('normalizarNumero', () => {
  it('keeps a clean international number', () => {
    expect(normalizarNumero(FAKE)).toBe(FAKE);
  });

  it('strips spaces, plus, dashes, dots and parentheses', () => {
    expect(normalizarNumero('+52 (55) 0000-0000')).toBe(FAKE);
    expect(normalizarNumero(' 52.55.0000.0000 ')).toBe(FAKE);
  });

  it('rejects missing or empty values', () => {
    expect(normalizarNumero(undefined)).toBeNull();
    expect(normalizarNumero('')).toBeNull();
    expect(normalizarNumero('   ')).toBeNull();
  });

  it('rejects leftover non-digits', () => {
    expect(normalizarNumero('5255abc00000')).toBeNull();
    expect(normalizarNumero('52-55-0000-000x')).toBeNull();
  });

  it('rejects numbers that are too short or too long', () => {
    expect(normalizarNumero('1234567890')).toBeNull(); // 10 digits
    expect(normalizarNumero('1'.repeat(16))).toBeNull(); // 16 digits
  });

  it('accepts the 11 and 15 digit boundaries', () => {
    expect(normalizarNumero('1'.repeat(11))).toBe('1'.repeat(11));
    expect(normalizarNumero('1'.repeat(15))).toBe('1'.repeat(15));
  });

  it('rejects a leading zero (not an international number)', () => {
    expect(normalizarNumero('05500000000')).toBeNull();
  });
});

describe('whatsappHabilitado', () => {
  it('is enabled with a valid number and no switch', () => {
    expect(whatsappHabilitado({ numero: FAKE })).toBe(true);
  });

  it('is disabled without a valid number', () => {
    expect(whatsappHabilitado({})).toBe(false);
    expect(whatsappHabilitado({ numero: 'abc' })).toBe(false);
  });

  it.each(['false', 'FALSE', ' False ', '0'])('is disabled when the switch is %j', (v) => {
    expect(whatsappHabilitado({ numero: FAKE, habilitado: v })).toBe(false);
  });

  it.each(['true', '1', '', 'yes'])('stays enabled when the switch is %j', (v) => {
    expect(whatsappHabilitado({ numero: FAKE, habilitado: v })).toBe(true);
  });
});

describe('enlaceWhatsapp', () => {
  it('builds a wa.me link with the encoded message', () => {
    expect(enlaceWhatsapp(FAKE, 'Hola, tengo una duda')).toBe(
      'https://wa.me/525500000000?text=Hola%2C%20tengo%20una%20duda',
    );
  });

  it('encodes accents and symbols', () => {
    expect(enlaceWhatsapp(FAKE, '¿Qué onda? & más')).toBe(
      'https://wa.me/525500000000?text=%C2%BFQu%C3%A9%20onda%3F%20%26%20m%C3%A1s',
    );
  });
});
