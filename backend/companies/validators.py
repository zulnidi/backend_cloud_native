"""Validación y limpieza de datos de entrada. Funciones puras, sin Django ni Mongo."""
import re

from companies.errors import ValidationError

UNITS = ('kg', 'ton', 'l', 'm3', 'unidad')
STATUSES = ('available', 'reserved', 'delivered')
# Transiciones permitidas del ciclo de vida de una publicación.
TRANSITIONS = {
    'available': {'reserved'},
    'reserved': {'available', 'delivered'},
    'delivered': set(),
}
MAX_QUANTITY = 1_000_000_000
NIT_RE = re.compile(r'^\d{5,12}(-\d)?$')


def _text(data, field, label, errors, min_len=2, max_len=120, required=True):
    if field not in data or data[field] in (None, ''):
        if required:
            errors[field] = f'{label} es obligatorio'
        return None
    value = data[field]
    if not isinstance(value, str):
        errors[field] = f'{label} debe ser texto'
        return None
    value = value.strip()
    if len(value) < min_len:
        errors[field] = f'{label} debe tener al menos {min_len} caracteres'
    elif len(value) > max_len:
        errors[field] = f'{label} no puede superar {max_len} caracteres'
    else:
        return value
    return None


def _finish(clean, errors):
    if errors:
        raise ValidationError('Datos inválidos', fields=errors)
    return clean


def validate_company(data, partial=False):
    if not isinstance(data, dict):
        raise ValidationError('El cuerpo debe ser un objeto JSON')
    errors, clean = {}, {}
    specs = {'name': ('El nombre', 120), 'city': ('La ciudad', 80), 'sector': ('El sector', 80)}
    for field, (label, max_len) in specs.items():
        if partial and field not in data:
            continue
        value = _text(data, field, label, errors, max_len=max_len)
        if value is not None:
            clean[field] = value
    if not partial or 'nit' in data:
        nit = data.get('nit')
        if nit in (None, ''):
            errors['nit'] = 'El NIT es obligatorio'
        elif not isinstance(nit, str) or not NIT_RE.match(nit.strip()):
            errors['nit'] = 'El NIT debe tener entre 5 y 12 dígitos (opcional: -dígito de verificación)'
        else:
            clean['nit'] = nit.strip()
    if partial and not clean and not errors:
        errors['__all__'] = 'No se enviaron campos para actualizar'
    return _finish(clean, errors)


def validate_material(data, partial=False):
    if not isinstance(data, dict):
        raise ValidationError('El cuerpo debe ser un objeto JSON')
    errors, clean = {}, {}
    if not partial:
        company_id = data.get('company_id')
        if not isinstance(company_id, str) or not company_id.strip():
            errors['company_id'] = 'La empresa es obligatoria'
        else:
            clean['company_id'] = company_id.strip()
    if not partial or 'material_type' in data:
        value = _text(data, 'material_type', 'El tipo de material', errors, max_len=80)
        if value is not None:
            clean['material_type'] = value
    if not partial or 'location' in data:
        value = _text(data, 'location', 'La ubicación', errors, required=not partial)
        if value is not None:
            clean['location'] = value
    if not partial or 'quantity' in data:
        quantity = data.get('quantity')
        if isinstance(quantity, bool) or not isinstance(quantity, (int, float)):
            errors['quantity'] = 'La cantidad debe ser un número'
        elif not 0 < quantity <= MAX_QUANTITY:
            errors['quantity'] = 'La cantidad debe ser mayor que 0'
        else:
            clean['quantity'] = float(quantity)
    if 'unit' in data or not partial:
        unit = data.get('unit', 'kg')
        if unit not in UNITS:
            errors['unit'] = f'La unidad debe ser una de: {", ".join(UNITS)}'
        else:
            clean['unit'] = unit
    if 'status' in data:
        if data['status'] not in STATUSES:
            errors['status'] = f'El estado debe ser uno de: {", ".join(STATUSES)}'
        else:
            clean['status'] = data['status']
    if partial and not clean and not errors:
        errors['__all__'] = 'No se enviaron campos para actualizar'
    return _finish(clean, errors)


def check_transition(current, new):
    """Devuelve el nuevo estado si la transición es válida; si no, lanza ValidationError."""
    if new == current:
        return new
    if new not in TRANSITIONS.get(current, set()):
        raise ValidationError(
            'Transición de estado no permitida',
            fields={'status': f'No se puede pasar de "{current}" a "{new}"'},
        )
    return new
