const required =
  (label, fem = false) =>
  (v) =>
    String(v ?? '').trim() ? '' : `${label} es obligatori${fem ? 'a' : 'o'}`;
export const validateName = (v) =>
  required('El nombre')(v) ||
  (String(v).trim().length < 2 ? 'El nombre debe tener al menos 2 caracteres' : '');
export const validateNit = (v) =>
  /^\d{5,12}(-\d)?$/.test(String(v ?? '').trim())
    ? ''
    : 'El NIT debe tener entre 5 y 12 dígitos (opcional: -dígito de verificación)';
export const validateCity = required('La ciudad', true);
export const validateSector = required('El sector');
export const validateType = required('El tipo de material');
export const validateLocation = required('La ubicación', true);
export const validateCompany = required('La empresa', true);
export const validateEmail = (v) =>
  /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(v ?? '').trim()) ? '' : 'Ingresa un correo válido';
export const validatePassword = (v) =>
  String(v ?? '').length >= 6 ? '' : 'La contraseña debe tener al menos 6 caracteres';

export function validateQuantity(v) {
  const n = Number(v);
  if (String(v ?? '').trim() === '' || Number.isNaN(n)) return 'La cantidad debe ser un número';
  return n > 0 ? '' : 'La cantidad debe ser mayor que 0';
}

export function validate(schema, values) {
  const errors = {};
  for (const [field, rule] of Object.entries(schema)) {
    const message = rule(values[field]);
    if (message) errors[field] = message;
  }
  return errors;
}
