import pytest

from companies.errors import ValidationError
from companies.validators import check_transition, validate_company, validate_material
from tests.conftest import COMPANY, MATERIAL


def fields(exc):
    return set(exc.value.fields)


def test_empresa_valida_se_limpia():
    assert validate_company({**COMPANY, 'name': '  Eco  '})['name'] == 'Eco'


@pytest.mark.parametrize('cambio, campo', [
    ({'name': 'A'}, 'name'), ({'name': 'x' * 121}, 'name'), ({'nit': 'abc'}, 'nit'),
    ({'city': ''}, 'city'), ({'sector': 5}, 'sector'),
])
def test_empresa_invalida(cambio, campo):
    with pytest.raises(ValidationError) as exc:
        validate_company({**COMPANY, **cambio})
    assert campo in fields(exc)


def test_empresa_parcial():
    assert validate_company({'city': 'Cali'}, partial=True) == {'city': 'Cali'}
    with pytest.raises(ValidationError):
        validate_company({}, partial=True)
    with pytest.raises(ValidationError):
        validate_company([], partial=False)


def test_material_valido_con_unidad_por_defecto():
    clean = validate_material({'company_id': 'abc', 'material_type': 'Vidrio', 'quantity': 3, 'location': 'Cali'})
    assert clean['unit'] == 'kg' and clean['quantity'] == 3.0


@pytest.mark.parametrize('cambio, campo', [
    ({'quantity': 0}, 'quantity'), ({'quantity': -1}, 'quantity'), ({'quantity': '5'}, 'quantity'),
    ({'quantity': True}, 'quantity'), ({'unit': 'libras'}, 'unit'), ({'status': 'raro'}, 'status'),
    ({'material_type': 'x'}, 'material_type'), ({'company_id': ''}, 'company_id'),
])
def test_material_invalido(cambio, campo):
    with pytest.raises(ValidationError) as exc:
        validate_material({'company_id': 'abc', **MATERIAL, **cambio})
    assert campo in fields(exc)


def test_material_parcial():
    assert validate_material({'status': 'reserved'}, partial=True) == {'status': 'reserved'}
    with pytest.raises(ValidationError):
        validate_material({}, partial=True)


def test_transiciones():
    assert check_transition('available', 'reserved') == 'reserved'
    assert check_transition('reserved', 'available') == 'available'
    assert check_transition('available', 'available') == 'available'
    with pytest.raises(ValidationError):
        check_transition('available', 'delivered')
    with pytest.raises(ValidationError):
        check_transition('delivered', 'available')
