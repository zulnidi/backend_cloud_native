from django.core.management.base import BaseCommand

from companies.container import get_services

DEMO_UID = 'demo-owner'


class Command(BaseCommand):
    help = 'Carga una empresa y una publicación de demostración (idempotente).'

    def handle(self, *args, **options):
        companies, materials = get_services()
        if any(c['nit'] == '900000001' for c in companies.list(DEMO_UID)):
            self.stdout.write('Los datos de demostración ya existen.')
            return
        company = companies.create(
            DEMO_UID, {'name': 'EcoRed Demo', 'nit': '900000001', 'city': 'Bogotá', 'sector': 'Manufactura'}
        )
        materials.create(
            DEMO_UID,
            {'company_id': company['id'], 'material_type': 'Cartón', 'quantity': 80, 'unit': 'kg', 'location': 'Bogotá'},
        )
        self.stdout.write(self.style.SUCCESS('Datos de demostración creados.'))
