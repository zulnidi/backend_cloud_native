from bson import ObjectId
from bson.errors import InvalidId

from companies.ports import CompanyRepository, MaterialRepository


def _oid(value):
    """ObjectId o None si el texto no es un id válido (se trata como 'no existe')."""
    try:
        return ObjectId(str(value))
    except (InvalidId, TypeError):
        return None


class _MongoBase:
    id_fields = ()  # campos que se guardan como ObjectId y se exponen como str

    def __init__(self, collection):
        self.collection = collection

    def _to_db(self, document):
        doc = dict(document)
        for field in self.id_fields:
            if field in doc:
                doc[field] = _oid(doc[field])
        return doc

    def _to_api(self, doc):
        if doc is None:
            return None
        out = {k: v for k, v in doc.items() if k != '_id'}
        out['id'] = str(doc['_id'])
        for field in self.id_fields:
            if field in out:
                out[field] = str(out[field])
        return out

    def add(self, document):
        result = self.collection.insert_one(self._to_db(document))
        return self.get(result.inserted_id)

    def get(self, doc_id):
        oid = _oid(doc_id)
        return self._to_api(self.collection.find_one({'_id': oid})) if oid else None

    def update(self, doc_id, fields):
        oid = _oid(doc_id)
        if not oid:
            return None
        doc = self.collection.find_one_and_update(
            {'_id': oid}, {'$set': self._to_db(fields)}, return_document=True
        )
        return self._to_api(doc)

    def delete(self, doc_id):
        oid = _oid(doc_id)
        return bool(oid) and self.collection.delete_one({'_id': oid}).deleted_count == 1


class MongoCompanyRepository(_MongoBase, CompanyRepository):
    def list_by_owner(self, owner_uid):
        cursor = self.collection.find({'owner_uid': owner_uid}).sort('created_at', -1)
        return [self._to_api(d) for d in cursor]


class MongoMaterialRepository(_MongoBase, MaterialRepository):
    id_fields = ('company_id',)

    def list_by_companies(self, company_ids, status=None):
        ids = [oid for oid in map(_oid, company_ids) if oid]
        query = {'company_id': {'$in': ids}}
        if status:
            query['status'] = status
        return [self._to_api(d) for d in self.collection.find(query).sort('created_at', -1)]

    def delete_by_company(self, company_id):
        oid = _oid(company_id)
        return self.collection.delete_many({'company_id': oid}).deleted_count if oid else 0
