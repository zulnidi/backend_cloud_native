import os

os.environ.setdefault('DJANGO_SECRET_KEY', 'clave-solo-para-pruebas')
os.environ['ECORED_STORAGE'] = 'memory'
os.environ['ECORED_AUTH'] = 'dev'
os.environ['DJANGO_DEBUG'] = 'True'

from config.settings import *  # noqa: E402,F401,F403

REST_FRAMEWORK = {**REST_FRAMEWORK, 'DEFAULT_THROTTLE_CLASSES': []}  # noqa: F405
