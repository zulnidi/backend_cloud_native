import copy
import uuid

from companies.ports import CompanyRepository, MaterialRepository


class _MemoryStore:
    """Colección en memoria con el mismo contrato que las de Mongo (ids como str)."""

    def __init__(self):
        self.items = {}

    def add(self, document):
        doc = {**document, 'id': uuid.uuid4().hex[:24]}
        self.items[doc['id']] = doc
        return copy.deepcopy(doc)

    def get(self, doc_id):
        doc = self.items.get(str(doc_id))
        return copy.deepcopy(doc) if doc else None

    def update(self, doc_id, fields):
        doc = self.items.get(str(doc_id))
        if not doc:
            return None
        doc.update(fields)
        return copy.deepcopy(doc)

    def delete(self, doc_id):
        return self.items.pop(str(doc_id), None) is not None


class MemoryCompanyRepository(_MemoryStore, CompanyRepository):
    def list_by_owner(self, owner_uid):
        found = [d for d in self.items.values() if d['owner_uid'] == owner_uid]
        return [copy.deepcopy(d) for d in sorted(found, key=lambda d: d['created_at'], reverse=True)]


class MemoryMaterialRepository(_MemoryStore, MaterialRepository):
    def list_by_companies(self, company_ids, status=None):
        found = [
            d for d in self.items.values()
            if d['company_id'] in set(company_ids) and (status is None or d['status'] == status)
        ]
        return [copy.deepcopy(d) for d in sorted(found, key=lambda d: d['created_at'], reverse=True)]

    def delete_by_company(self, company_id):
        ids = [k for k, d in self.items.items() if d['company_id'] == company_id]
        for key in ids:
            del self.items[key]
        return len(ids)
