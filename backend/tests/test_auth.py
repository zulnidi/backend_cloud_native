import pytest
from django.core.exceptions import ImproperlyConfigured
from rest_framework import exceptions

from companies import auth
from companies.auth import DevTokenVerifier, FirebaseTokenVerifier


def test_dev_verifier_extrae_uid_y_correo():
    user = DevTokenVerifier().verify('dev:abc:ana@mail.com')
    assert (user.uid, user.email, user.is_authenticated) == ('abc', 'ana@mail.com', True)
    assert str(user) == 'ana@mail.com' and str(DevTokenVerifier().verify('dev:abc')) == 'abc'


@pytest.mark.parametrize('token', ['abc', 'dev', 'dev:', 'x:y'])
def test_dev_verifier_rechaza(token):
    with pytest.raises(exceptions.AuthenticationFailed):
        DevTokenVerifier().verify(token)


def test_firebase_verifier_acepta_token_valido(monkeypatch):
    from firebase_admin import auth as fb_auth

    monkeypatch.setattr(FirebaseTokenVerifier, '_ensure_initialized', lambda self: None)
    monkeypatch.setattr(fb_auth, 'verify_id_token', lambda token: {'uid': 'u1', 'email': 'u1@mail.com'})
    assert FirebaseTokenVerifier().verify('token').uid == 'u1'


def test_firebase_verifier_rechaza_token_invalido(monkeypatch):
    from firebase_admin import auth as fb_auth

    def boom(token):
        raise ValueError('malo')

    monkeypatch.setattr(FirebaseTokenVerifier, '_ensure_initialized', lambda self: None)
    monkeypatch.setattr(fb_auth, 'verify_id_token', boom)
    with pytest.raises(exceptions.AuthenticationFailed):
        FirebaseTokenVerifier().verify('token')


def test_firebase_sin_credenciales_falla_con_mensaje_claro(settings):
    settings.FIREBASE_CREDENTIALS_PATH = None
    with pytest.raises(RuntimeError, match='FIREBASE_CREDENTIALS_PATH'):
        FirebaseTokenVerifier()._ensure_initialized()


def test_get_verifier_segun_configuracion(settings):
    settings.ECORED_AUTH = 'firebase'
    assert isinstance(auth.get_verifier(), FirebaseTokenVerifier)
    settings.ECORED_AUTH = 'dev'
    assert isinstance(auth.get_verifier(), DevTokenVerifier)


def test_el_modo_dev_se_prohibe_en_produccion(monkeypatch):
    import importlib

    import config.settings as base

    monkeypatch.setenv('ECORED_AUTH', 'dev')
    monkeypatch.setenv('DJANGO_DEBUG', 'False')
    monkeypatch.setenv('ECORED_STORAGE', 'memory')
    with pytest.raises(ImproperlyConfigured):
        importlib.reload(base)
    monkeypatch.setenv('ECORED_AUTH', 'dev')
    monkeypatch.setenv('DJANGO_DEBUG', 'True')
    importlib.reload(base)
    monkeypatch.setenv('ECORED_AUTH', 'firebase')
    monkeypatch.setenv('ECORED_STORAGE', 'mongo')
    monkeypatch.delenv('MONGODB_URI', raising=False)
    with pytest.raises(ImproperlyConfigured):
        importlib.reload(base)
