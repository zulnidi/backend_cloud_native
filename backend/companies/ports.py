"""Contratos de persistencia. Los servicios dependen de estas clases, no de MongoDB.

Los documentos son diccionarios con `id` (str) y, en materiales, `company_id` (str).
"""
from abc import ABC, abstractmethod


class CompanyRepository(ABC):
    @abstractmethod
    def add(self, document): ...

    @abstractmethod
    def list_by_owner(self, owner_uid): ...

    @abstractmethod
    def get(self, company_id): ...

    @abstractmethod
    def update(self, company_id, fields): ...

    @abstractmethod
    def delete(self, company_id): ...


class MaterialRepository(ABC):
    @abstractmethod
    def add(self, document): ...

    @abstractmethod
    def list_by_companies(self, company_ids, status=None): ...

    @abstractmethod
    def get(self, material_id): ...

    @abstractmethod
    def update(self, material_id, fields): ...

    @abstractmethod
    def delete(self, material_id): ...

    @abstractmethod
    def delete_by_company(self, company_id): ...
