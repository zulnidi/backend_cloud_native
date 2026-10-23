# ☁️ Backend Cloud Native: API de empresas y materiales

API REST en **Django + Django REST Framework** para registrar empresas y publicar materiales (por ejemplo, residuos aprovechables). Usa **Firebase Authentication** para validar usuarios y **MongoDB Atlas** para guardar los datos.

## ✨ Qué hace

- Valida el token de Firebase en cada petición y asocia los datos al usuario autenticado.
- Cada usuario gestiona **sus propias empresas** (nombre, NIT, ciudad, sector).
- Cada empresa publica **materiales** (tipo, cantidad, unidad).
- Endpoint de salud para monitoreo.
- Comando para cargar datos de demostración.

## 🧱 Tecnologías

Python · Django · Django REST Framework · Firebase Admin SDK · MongoDB (PyMongo) · django-cors-headers · python-dotenv · Gunicorn

## 🔌 Endpoints

Todos bajo `/api/`:

| Método | Ruta | Descripción | Requiere token |
|--------|------|-------------|----------------|
| GET | `/api/health/` | Estado del servicio | No |
| GET / POST | `/api/companies/` | Listar / crear empresas del usuario | Sí |
| GET / POST | `/api/materials/` | Listar / crear publicaciones de materiales | Sí |

Los endpoints protegidos esperan el encabezado `Authorization: Bearer <ID_TOKEN_DE_FIREBASE>`.

## 📁 Estructura

```
backend/
├── config/        # Configuración de Django (settings, urls, wsgi/asgi)
├── companies/     # App principal
│   ├── firebase_auth.py   # Autenticación con Firebase
│   ├── mongo.py           # Conexión y colecciones de MongoDB
│   ├── views.py           # Endpoints
│   └── management/commands/seed_demo.py  # Datos de demostración
├── manage.py
└── requirements.txt
```

## 🚀 Cómo ejecutarlo

```bash
cd backend
python -m venv venv
source venv/bin/activate        # En Windows: venv\Scripts\activate
pip install -r requirements.txt
```

Crea `backend/.env` (no se sube al repositorio):

```
DJANGO_SECRET_KEY=una_clave_larga_y_secreta
DJANGO_DEBUG=True
DJANGO_ALLOWED_HOSTS=127.0.0.1,localhost
CORS_ALLOWED_ORIGINS=http://localhost:5173
MONGODB_URI=tu_cadena_de_mongodb_atlas
MONGODB_DB_NAME=ecored_circular_db
FIREBASE_CREDENTIALS_PATH=firebase-service-account.json
```

Coloca tu archivo `firebase-service-account.json` en `backend/` (también ignorado por Git) y ejecuta:

```bash
python manage.py migrate
python manage.py seed_demo      # opcional: carga una empresa y un material de ejemplo
python manage.py runserver
```

La API queda en `http://localhost:8000/api/`.

## 🔐 Seguridad

Las credenciales (`.env`, cuenta de servicio de Firebase) están en `.gitignore` y nunca se suben al repositorio.

## 🔮 Próximos pasos

- Pruebas automatizadas de los endpoints.
- Edición y eliminación de empresas y materiales.
- Despliegue en la nube con Gunicorn.

## 👩‍💻 Autora

**Zullie Nicole Díaz López**: [GitHub](https://github.com/zulnidi)
