"""Contrato común de repositorios: se ejecuta con memoria y con mongomock (ver conftest.repos)."""


def test_empresa_crud(repos):
    companies, _ = repos
    doc = companies.add({'owner_uid': 'u', 'name': 'X', 'created_at': '2030-01-01'})
    assert isinstance(doc['id'], str) and companies.get(doc['id'])['name'] == 'X'
    assert companies.update(doc['id'], {'name': 'Y'})['name'] == 'Y'
    assert companies.update('zzzz', {'name': 'Y'}) is None
    assert companies.delete(doc['id']) is True and companies.delete(doc['id']) is False
    assert companies.get(doc['id']) is None and companies.get('no-es-un-id') is None


def test_empresas_ordenadas_por_fecha_descendente(repos):
    companies, _ = repos
    old = companies.add({'owner_uid': 'u', 'name': 'old', 'created_at': '2030-01-01'})
    new = companies.add({'owner_uid': 'u', 'name': 'new', 'created_at': '2031-01-01'})
    companies.add({'owner_uid': 'otro', 'name': 'x', 'created_at': '2032-01-01'})
    assert [c['id'] for c in companies.list_by_owner('u')] == [new['id'], old['id']]


def test_materiales_filtran_por_empresa_y_estado(repos):
    companies, materials = repos
    c1 = companies.add({'owner_uid': 'u', 'name': 'A', 'created_at': '1'})
    c2 = companies.add({'owner_uid': 'u', 'name': 'B', 'created_at': '2'})
    m1 = materials.add({'company_id': c1['id'], 'status': 'available', 'created_at': '1'})
    materials.add({'company_id': c2['id'], 'status': 'reserved', 'created_at': '2'})
    assert m1['company_id'] == c1['id']
    assert len(materials.list_by_companies([c1['id'], c2['id']])) == 2
    assert len(materials.list_by_companies([c1['id'], c2['id']], status='reserved')) == 1
    assert materials.list_by_companies([]) == []
    assert materials.list_by_companies(['basura']) == []
    assert materials.update(m1['id'], {'status': 'reserved'})['status'] == 'reserved'
    assert materials.delete_by_company(c1['id']) == 1 and materials.get(m1['id']) is None
    assert materials.delete_by_company('basura') == 0
    assert materials.delete('basura') is False
