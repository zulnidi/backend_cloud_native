import os
from pathlib import Path

from django.core.exceptions import ImproperlyConfigured
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / '.env')

SECRET_KEY = os.environ.get('DJANGO_SECRET_KEY')
if not SECRET_KEY:
    raise ImproperlyConfigured('DJANGO_SECRET_KEY no está definido (revisa backend/.env)')

DEBUG = os.getenv('DJANGO_DEBUG', 'False') == 'True'
ALLOWED_HOSTS = [h for h in os.getenv('DJANGO_ALLOWED_HOSTS', '127.0.0.1,localhost').split(',') if h]

# Almacenamiento: 'mongo' (producción) o 'memory' (desarrollo y pruebas, se pierde al reiniciar).
ECORED_STORAGE = os.getenv('ECORED_STORAGE', 'mongo')
MONGODB_URI = os.getenv('MONGODB_URI')
MONGODB_DB_NAME = os.getenv('MONGODB_DB_NAME', 'ecored_circular_db')
if ECORED_STORAGE == 'mongo' and not MONGODB_URI:
    raise ImproperlyConfigured('MONGODB_URI es obligatorio cuando ECORED_STORAGE=mongo')

# Autenticación: 'firebase' (producción) o 'dev' (tokens dev:<uid>, solo con DEBUG=True).
ECORED_AUTH = os.getenv('ECORED_AUTH', 'firebase')
if ECORED_AUTH == 'dev' and not DEBUG:
    raise ImproperlyConfigured('ECORED_AUTH=dev solo se permite con DJANGO_DEBUG=True')
_cred = os.getenv('FIREBASE_CREDENTIALS_PATH')
FIREBASE_CREDENTIALS_PATH = (BASE_DIR / _cred).resolve() if _cred else None

INSTALLED_APPS = [
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.staticfiles",
    "rest_framework",
    "corsheaders",
    "companies",
]

# Define la cadena de middlewares que procesa cada solicitud HTTP.
MIDDLEWARE = [
    "corsheaders.middleware.CorsMiddleware",
    "django.middleware.security.SecurityMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]

# En este taller, TEMPLATES se mantiene en settings.py porque Django lo necesita
# para componentes internos como el panel de administración. Esta configuración
# se usa cuando el backend debe renderizar HTML desde el servidor, aunque el foco
# principal del proyecto sea exponer una API REST.



TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [],
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
            ],
        },
    },
]

# Indica a Django dónde está el archivo principal de rutas.
ROOT_URLCONF = "config.urls"

# Define el punto de entrada WSGI del proyecto.
WSGI_APPLICATION = "config.wsgi.application"

# Lee los orígenes permitidos para las peticiones del frontend.
CORS_ALLOWED_ORIGINS = [o for o in os.getenv('CORS_ALLOWED_ORIGINS', 'http://localhost:5173').split(',') if o]

REST_FRAMEWORK = {
    'DEFAULT_AUTHENTICATION_CLASSES': ['companies.auth.FirebaseAuthentication'],
    'DEFAULT_PERMISSION_CLASSES': ['rest_framework.permissions.IsAuthenticated'],
    'EXCEPTION_HANDLER': 'companies.exceptions.api_exception_handler',
    'DEFAULT_THROTTLE_CLASSES': ['rest_framework.throttling.UserRateThrottle', 'rest_framework.throttling.AnonRateThrottle'],
    'DEFAULT_THROTTLE_RATES': {'user': os.getenv('API_USER_RATE', '300/min'), 'anon': os.getenv('API_ANON_RATE', '60/min')},
}

LANGUAGE_CODE = "es"
TIME_ZONE = "America/Bogota"
USE_I18N = True
USE_TZ = True

# Configuración de archivos estáticos.
STATIC_URL = "static/"

# Tipo de llave primaria por defecto para modelos Django.
DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"

# Configuración mínima de logs hacia consola.
LOGGING = {
    "version": 1,
    "disable_existing_loggers": False,
    "handlers": {"console": {"class": "logging.StreamHandler"}},
    "root": {"handlers": ["console"], "level": "INFO"},
}