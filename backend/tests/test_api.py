from tests.conftest import COMPANY, MATERIAL


def test_health_es_publico(api):
    assert api.get('/api/health/').json() == {'status': 'ok'}


def test_endpoints_exigen_token(api):
    for url in ('/api/companies/', '/api/materials/'):
        assert api.get(url).status_code == 401
    assert api.post('/api/companies/', COMPANY, format='json').status_code == 401


def test_cabeceras_invalidas(api):
    for header in ('Bearer', 'Basic abc', 'Bearer a b', 'Bearer malo', 'Bearer dev:'):
        api.credentials(HTTP_AUTHORIZATION=header)
        assert api.get('/api/companies/').status_code == 401


def test_flujo_completo_de_empresas(as_user):
    c = as_user('uid-a')
    creada = c.post('/api/companies/', COMPANY, format='json')
    assert creada.status_code == 201 and creada.json()['owner_uid'] == 'uid-a'
    cid = creada.json()['id']
    assert len(c.get('/api/companies/').json()) == 1
    assert c.get(f'/api/companies/{cid}/').json()['name'] == 'EcoRed Demo'
    assert c.patch(f'/api/companies/{cid}/', {'city': 'Cali'}, format='json').json()['city'] == 'Cali'
    assert c.delete(f'/api/companies/{cid}/').status_code == 204
    assert c.get(f'/api/companies/{cid}/').status_code == 404


def test_validacion_devuelve_campos(as_user):
    r = as_user('uid-a').post('/api/companies/', {'name': 'A', 'nit': 'x'}, format='json')
    assert r.status_code == 400 and {'name', 'nit', 'city', 'sector'} <= set(r.json()['fields'])


def test_un_usuario_no_toca_datos_de_otro(as_user):
    a, b = as_user('uid-a'), as_user('uid-b')
    cid = a.post('/api/companies/', COMPANY, format='json').json()['id']
    mid = a.post('/api/materials/', {**MATERIAL, 'company_id': cid}, format='json').json()['id']
    assert b.get('/api/companies/').json() == [] and b.get('/api/materials/').json() == []
    assert b.get(f'/api/companies/{cid}/').status_code == 404
    assert b.delete(f'/api/companies/{cid}/').status_code == 404
    assert b.patch(f'/api/materials/{mid}/', {'status': 'reserved'}, format='json').status_code == 404
    assert b.post('/api/materials/', {**MATERIAL, 'company_id': cid}, format='json').status_code == 404


def test_flujo_de_publicaciones(as_user):
    c = as_user('uid-a')
    cid = c.post('/api/companies/', COMPANY, format='json').json()['id']
    r = c.post('/api/materials/', {**MATERIAL, 'company_id': cid}, format='json')
    assert r.status_code == 201 and r.json()['status'] == 'available' and r.json()['company_id'] == cid
    mid = r.json()['id']
    assert c.patch(f'/api/materials/{mid}/', {'status': 'delivered'}, format='json').status_code == 400
    assert c.patch(f'/api/materials/{mid}/', {'status': 'reserved'}, format='json').json()['status'] == 'reserved'
    assert len(c.get('/api/materials/?status=reserved').json()) == 1
    assert c.get('/api/materials/?status=available').json() == []
    assert c.post('/api/materials/', {**MATERIAL, 'company_id': cid, 'quantity': 'mucho'}, format='json').status_code == 400
    assert c.delete(f'/api/materials/{mid}/').status_code == 204
    assert c.get(f'/api/materials/{mid}/').status_code == 404


def test_limite_de_peticiones_por_usuario(monkeypatch, as_user):
    """Regresión: el usuario de Firebase debe tener `pk` para que DRF pueda limitarlo."""
    from django.core.cache import cache
    from rest_framework.throttling import UserRateThrottle

    from companies.views import OwnedResourceViewSet

    class DosPorMinuto(UserRateThrottle):
        rate = '2/min'

    cache.clear()
    monkeypatch.setattr(OwnedResourceViewSet, 'throttle_classes', [DosPorMinuto])
    c = as_user('uid-limite')
    assert [c.get('/api/companies/').status_code for _ in range(3)] == [200, 200, 429]
    assert set(c.get('/api/companies/').json()) == {'error', 'fields'}
    cache.clear()
