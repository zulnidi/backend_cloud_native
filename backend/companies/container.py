"""Composition root: único lugar donde se eligen las implementaciones concretas."""
from django.conf import settings

from companies.repositories.memory import MemoryCompanyRepository, MemoryMaterialRepository
from companies.services import CompanyService, MaterialService

_services = None


def build_services():
    if settings.ECORED_STORAGE == 'mongo':
        from pymongo import MongoClient

        from companies.repositories.mongo import MongoCompanyRepository, MongoMaterialRepository

        db = MongoClient(settings.MONGODB_URI)[settings.MONGODB_DB_NAME]
        companies, materials = MongoCompanyRepository(db['companies']), MongoMaterialRepository(db['material_listings'])
    else:
        companies, materials = MemoryCompanyRepository(), MemoryMaterialRepository()
    return CompanyService(companies, materials), MaterialService(companies, materials)


def get_services():
    global _services
    if _services is None:
        _services = build_services()
    return _services


def set_services(services):
    """Permite a las pruebas inyectar servicios propios (o None para reconstruir)."""
    global _services
    _services = services
