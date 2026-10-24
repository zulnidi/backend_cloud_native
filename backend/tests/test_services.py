import pytest

from companies.errors import NotFoundError, ValidationError
from tests.conftest import COMPANY, MATERIAL


def test_crear_y_listar_empresas_por_dueno(services):
    companies, _ = services
    a = companies.create('uid-a', COMPANY)
    companies.create('uid-b', COMPANY)
    assert a['owner_uid'] == 'uid-a' and a['id']
    assert [c['id'] for c in companies.list('uid-a')] == [a['id']]


def test_empresa_ajena_se_reporta_como_inexistente(services):
    companies, _ = services
    a = companies.create('uid-a', COMPANY)
    for action in (companies.get, companies.delete):
        with pytest.raises(NotFoundError):
            action('uid-b', a['id'])
    with pytest.raises(NotFoundError):
        companies.update('uid-b', a['id'], {'city': 'Cali'})
    with pytest.raises(NotFoundError):
        companies.get('uid-a', 'no-existe')


def test_actualizar_empresa(services):
    companies, _ = services
    a = companies.create('uid-a', COMPANY)
    assert companies.update('uid-a', a['id'], {'city': 'Cali'})['city'] == 'Cali'
    with pytest.raises(ValidationError):
        companies.update('uid-a', a['id'], {'nit': 'x'})


def test_publicar_exige_empresa_propia(services):
    companies, materials = services
    ajena = companies.create('uid-b', COMPANY)
    with pytest.raises(NotFoundError):
        materials.create('uid-a', {**MATERIAL, 'company_id': ajena['id']})
    propia = companies.create('uid-a', COMPANY)
    m = materials.create('uid-a', {**MATERIAL, 'company_id': propia['id'], 'status': 'delivered'})
    assert m['status'] == 'available' and m['published_by'] == 'uid-a' and m['quantity'] == 80.0


def test_listar_filtrar_y_aislar_publicaciones(services):
    companies, materials = services
    ca, cb = companies.create('uid-a', COMPANY), companies.create('uid-b', COMPANY)
    m1 = materials.create('uid-a', {**MATERIAL, 'company_id': ca['id']})
    materials.create('uid-a', {**MATERIAL, 'company_id': ca['id']})
    materials.create('uid-b', {**MATERIAL, 'company_id': cb['id']})
    materials.update('uid-a', m1['id'], {'status': 'reserved'})
    assert len(materials.list('uid-a')) == 2
    assert [m['id'] for m in materials.list('uid-a', status='reserved')] == [m1['id']]
    assert len(materials.list('uid-b')) == 1
    with pytest.raises(NotFoundError):
        materials.get('uid-b', m1['id'])


def test_ciclo_de_vida_de_una_publicacion(services):
    companies, materials = services
    c = companies.create('uid-a', COMPANY)
    m = materials.create('uid-a', {**MATERIAL, 'company_id': c['id']})
    with pytest.raises(ValidationError):
        materials.update('uid-a', m['id'], {'status': 'delivered'})
    materials.update('uid-a', m['id'], {'status': 'reserved'})
    assert materials.update('uid-a', m['id'], {'status': 'delivered'})['status'] == 'delivered'
    with pytest.raises(ValidationError):
        materials.update('uid-a', m['id'], {'status': 'available'})


def test_borrar_empresa_borra_sus_publicaciones(services):
    companies, materials = services
    c = companies.create('uid-a', COMPANY)
    m = materials.create('uid-a', {**MATERIAL, 'company_id': c['id']})
    companies.delete('uid-a', c['id'])
    assert materials.list('uid-a') == []
    with pytest.raises(NotFoundError):
        materials.get('uid-a', m['id'])


def test_borrar_publicacion(services):
    companies, materials = services
    c = companies.create('uid-a', COMPANY)
    m = materials.create('uid-a', {**MATERIAL, 'company_id': c['id']})
    materials.delete('uid-a', m['id'])
    assert materials.list('uid-a') == []
