import { NEXT_STATUS, countByStatus, formatQuantity } from './materials';
import {
  validate,
  validateEmail,
  validateNit,
  validatePassword,
  validateQuantity,
} from './validation';

describe('materials', () => {
  it('formatQuantity', () => {
    expect(formatQuantity(80, 'kg')).toBe('80 kg');
    expect(formatQuantity(2.5, 'ton')).toBe('2,5 ton');
  });
  it('countByStatus', () => {
    expect(
      countByStatus([{ status: 'available' }, { status: 'available' }, { status: 'delivered' }]),
    ).toEqual({ available: 2, reserved: 0, delivered: 1 });
  });
  it('NEXT_STATUS refleja el ciclo de vida del backend', () => {
    expect(NEXT_STATUS.available.map((t) => t.to)).toEqual(['reserved']);
    expect(NEXT_STATUS.reserved.map((t) => t.to)).toEqual(['delivered', 'available']);
    expect(NEXT_STATUS.delivered).toEqual([]);
  });
});

describe('validation', () => {
  it('NIT, correo y contraseña', () => {
    expect(validateNit('900123456-7')).toBe('');
    expect(validateNit('12')).not.toBe('');
    expect(validateEmail('a@b')).not.toBe('');
    expect(validatePassword('12345')).not.toBe('');
  });
  it('cantidad', () => {
    expect(validateQuantity('')).toMatch(/número/);
    expect(validateQuantity('0')).toMatch(/mayor que 0/);
    expect(validateQuantity('2.5')).toBe('');
  });
  it('validate() devuelve solo errores', () => {
    expect(validate({ a: validateNit }, { a: 'x' })).toHaveProperty('a');
  });
});
