from django.core.management import call_command

from companies import container
from companies.services import CompanyService, MaterialService


def test_construye_servicios_en_memoria_y_los_reutiliza(settings):
    container.set_services(None)
    settings.ECORED_STORAGE = 'memory'
    first = container.get_services()
    assert isinstance(first[0], CompanyService) and isinstance(first[1], MaterialService)
    assert container.get_services() is first
    container.set_services(None)


def test_construye_servicios_mongo_sin_conectar(settings):
    container.set_services(None)
    settings.ECORED_STORAGE = 'mongo'
    settings.MONGODB_URI = 'mongodb://localhost:1/'  # MongoClient conecta de forma perezosa
    companies, _ = container.build_services()
    assert companies.companies.collection.name == 'companies'
    container.set_services(None)


def test_seed_demo_es_idempotente(capsys):
    container.set_services(None)
    call_command('seed_demo')
    call_command('seed_demo')
    out = capsys.readouterr().out
    assert 'creados' in out and 'ya existen' in out
    companies, materials = container.get_services()
    assert len(companies.list('demo-owner')) == 1 and len(materials.list('demo-owner')) == 1
    container.set_services(None)


def test_manejador_de_errores_de_drf_usa_forma_uniforme(api):
    r = api.get('/api/companies/')
    assert r.status_code == 401 and set(r.json()) == {'error', 'fields'}
