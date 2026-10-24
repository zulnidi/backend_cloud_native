from rest_framework.response import Response
from rest_framework.views import exception_handler

from companies.errors import DomainError


def api_exception_handler(exc, context):
    """Una sola traducción de errores de dominio a HTTP; siempre {'error', 'fields'}."""
    if isinstance(exc, DomainError):
        return Response({'error': exc.message, 'fields': exc.fields}, status=exc.status_code)
    response = exception_handler(exc, context)
    if response is not None and isinstance(response.data, dict) and 'detail' in response.data:
        response.data = {'error': str(response.data['detail']), 'fields': {}}
    return response
