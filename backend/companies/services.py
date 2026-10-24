"""Casos de uso. Dependen de los puertos (ports.py), nunca de MongoDB ni de Django."""
from datetime import datetime, timezone

from companies.errors import NotFoundError
from companies.validators import check_transition, validate_company, validate_material


def _utcnow():
    return datetime.now(timezone.utc)


class CompanyService:
    def __init__(self, companies, materials, clock=_utcnow):
        self.companies = companies
        self.materials = materials
        self.clock = clock

    def list(self, owner_uid):
        return self.companies.list_by_owner(owner_uid)

    def create(self, owner_uid, data):
        clean = validate_company(data)
        return self.companies.add({**clean, 'owner_uid': owner_uid, 'created_at': self.clock().isoformat()})

    def get(self, owner_uid, company_id):
        """Una empresa ajena se reporta como inexistente (no revela que existe)."""
        company = self.companies.get(company_id)
        if not company or company['owner_uid'] != owner_uid:
            raise NotFoundError('Empresa no encontrada')
        return company

    def update(self, owner_uid, company_id, data):
        self.get(owner_uid, company_id)
        return self.companies.update(company_id, validate_company(data, partial=True))

    def delete(self, owner_uid, company_id):
        self.get(owner_uid, company_id)
        self.materials.delete_by_company(company_id)
        self.companies.delete(company_id)


class MaterialService:
    def __init__(self, companies, materials, clock=_utcnow):
        self.companies = companies
        self.materials = materials
        self.clock = clock

    def _owned_company_ids(self, owner_uid):
        return [c['id'] for c in self.companies.list_by_owner(owner_uid)]

    def list(self, owner_uid, status=None):
        return self.materials.list_by_companies(self._owned_company_ids(owner_uid), status)

    def create(self, owner_uid, data):
        clean = validate_material(data)
        company = self.companies.get(clean['company_id'])
        if not company or company['owner_uid'] != owner_uid:
            raise NotFoundError('Empresa no encontrada')
        clean.setdefault('status', 'available')
        clean['status'] = 'available'  # toda publicación nace disponible
        return self.materials.add(
            {**clean, 'published_by': owner_uid, 'created_at': self.clock().isoformat()}
        )

    def get(self, owner_uid, material_id):
        material = self.materials.get(material_id)
        if not material or material['company_id'] not in self._owned_company_ids(owner_uid):
            raise NotFoundError('Publicación no encontrada')
        return material

    def update(self, owner_uid, material_id, data):
        current = self.get(owner_uid, material_id)
        clean = validate_material(data, partial=True)
        if 'status' in clean:
            check_transition(current['status'], clean['status'])
        return self.materials.update(material_id, clean)

    def delete(self, owner_uid, material_id):
        self.get(owner_uid, material_id)
        self.materials.delete(material_id)
