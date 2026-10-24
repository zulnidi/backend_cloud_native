import mongomock
import pytest
from rest_framework.test import APIClient

from companies.container import set_services
from companies.repositories.memory import MemoryCompanyRepository, MemoryMaterialRepository
from companies.repositories.mongo import MongoCompanyRepository, MongoMaterialRepository
from companies.services import CompanyService, MaterialService


@pytest.fixture(params=['memory', 'mongomock'])
def repos(request):
    """Mismo contrato, dos implementaciones: memoria y Mongo simulado con mongomock."""
    if request.param == 'memory':
        return MemoryCompanyRepository(), MemoryMaterialRepository()
    db = mongomock.MongoClient()['test']
    return MongoCompanyRepository(db['companies']), MongoMaterialRepository(db['material_listings'])


@pytest.fixture
def services(repos):
    companies, materials = repos
    return CompanyService(companies, materials), MaterialService(companies, materials)


@pytest.fixture
def api(services):
    set_services(services)
    yield APIClient()
    set_services(None)


@pytest.fixture
def as_user(api):
    def _as(uid):
        client = APIClient()
        client.credentials(HTTP_AUTHORIZATION=f'Bearer dev:{uid}:{uid}@mail.com')
        return client
    return _as


COMPANY = {'name': 'EcoRed Demo', 'nit': '900000001-5', 'city': 'Bogotá', 'sector': 'Manufactura'}
MATERIAL = {'material_type': 'Cartón', 'quantity': 80, 'unit': 'kg', 'location': 'Bogotá'}
