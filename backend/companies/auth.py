"""Autenticación por token Bearer con verificadores intercambiables (Firebase o desarrollo)."""
import logging

from django.conf import settings
from rest_framework import exceptions
from rest_framework.authentication import BaseAuthentication, get_authorization_header

logger = logging.getLogger(__name__)


class FirebaseUser:
    """Usuario mínimo compatible con IsAuthenticated de DRF."""

    is_authenticated = True
    is_anonymous = False

    def __init__(self, uid, email=None):
        self.uid = uid
        self.email = email

    @property
    def pk(self):
        """DRF usa `pk` como identificador de usuario al limitar peticiones."""
        return self.uid

    def __str__(self):
        return self.email or self.uid


class FirebaseTokenVerifier:
    """Valida ID tokens de Firebase. El SDK se inicializa solo la primera vez que se usa."""

    def _ensure_initialized(self):
        import firebase_admin
        from firebase_admin import credentials

        if not firebase_admin._apps:
            path = settings.FIREBASE_CREDENTIALS_PATH
            if not path or not path.exists():
                raise RuntimeError('FIREBASE_CREDENTIALS_PATH no apunta a un archivo válido')
            firebase_admin.initialize_app(credentials.Certificate(str(path)))

    def verify(self, token):
        from firebase_admin import auth
        from firebase_admin.exceptions import FirebaseError

        self._ensure_initialized()
        try:
            decoded = auth.verify_id_token(token)
        except (ValueError, FirebaseError) as exc:
            logger.warning('Token de Firebase rechazado: %s', type(exc).__name__)
            raise exceptions.AuthenticationFailed('Token inválido')
        return FirebaseUser(decoded['uid'], decoded.get('email'))


class DevTokenVerifier:
    """Solo para desarrollo y demos: acepta `dev:<uid>[:<correo>]`. Exige DEBUG=True."""

    def verify(self, token):
        parts = token.split(':', 2)
        if parts[0] != 'dev' or len(parts) < 2 or not parts[1]:
            raise exceptions.AuthenticationFailed('Token inválido')
        return FirebaseUser(parts[1], parts[2] if len(parts) > 2 else None)


_VERIFIERS = {'firebase': FirebaseTokenVerifier, 'dev': DevTokenVerifier}


def get_verifier():
    return _VERIFIERS[settings.ECORED_AUTH]()


class FirebaseAuthentication(BaseAuthentication):
    keyword = 'Bearer'

    def authenticate(self, request):
        header = get_authorization_header(request).split()
        if not header:
            return None
        if header[0].decode().lower() != self.keyword.lower() or len(header) != 2:
            raise exceptions.AuthenticationFailed('Cabecera Authorization mal formada')
        user = get_verifier().verify(header[1].decode())
        return (user, header[1].decode())

    def authenticate_header(self, request):
        return self.keyword
