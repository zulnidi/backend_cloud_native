# 🌱 EcoRed: intercambio de materiales aprovechables entre empresas

Plataforma full stack de economía circular: las empresas registran su perfil y publican materiales (cartón, vidrio, plástico…) que otras pueden aprovechar. API en **Django REST + MongoDB + Firebase Auth** y cliente **React + Vite**.

[![CI](https://github.com/zulnidi/backend_cloud_native/actions/workflows/ci.yml/badge.svg)](https://github.com/zulnidi/backend_cloud_native/actions/workflows/ci.yml)

**English summary:** Circular-economy marketplace. Django REST API with ports/adapters (services depend on repository interfaces; MongoDB and in-memory adapters), Firebase ID-token authentication behind a swappable verifier, per-owner access control, validation and a material lifecycle (available → reserved → delivered). React 19 + Vite client with Firebase Auth. 71 pytest tests (repository contract run against memory and mongomock) and 30 Vitest tests. **Not verified here:** real MongoDB Atlas and real Firebase; both were exercised only through test doubles and a dev-mode end-to-end run.

## Qué hace

- Cada usuario (Firebase) gestiona **sus empresas**: nombre, NIT, ciudad y sector.
- Cada empresa publica **materiales** con tipo, cantidad, unidad y ubicación, y los mueve por un ciclo de vida: *disponible → reservado → entregado* (o liberar una reserva).
- Un usuario nunca ve ni modifica datos de otro; borrar una empresa borra sus publicaciones.

## Capturas

| Materiales | Móvil | Login |
|---|---|---|
| ![Materiales](docs/screenshots/materiales.png) | ![Móvil](docs/screenshots/movil.png) | ![Login](docs/screenshots/login.png) |

_Capturas tomadas en modo desarrollo (almacenamiento en memoria)._

## Arquitectura

```mermaid
flowchart LR
  UI[React] -->|Bearer ID token| A[FirebaseAuthentication]
  A --> V[views: OwnedResourceViewSet]
  V --> S[services: CompanyService, MaterialService]
  S -->|puertos| P{{CompanyRepository / MaterialRepository}}
  P --> M[(MongoDB)]
  P --> I[memoria: pruebas y desarrollo]
  A -. verificador intercambiable .-> F[Firebase / dev]
```

- [`companies/ports.py`](backend/companies/ports.py): contratos de repositorio (inversión de dependencias).
- [`companies/services.py`](backend/companies/services.py): reglas de negocio y autorización por dueño; una empresa ajena se reporta como inexistente (404), sin revelar que existe.
- [`companies/validators.py`](backend/companies/validators.py): validación pura y ciclo de vida del material.
- [`companies/container.py`](backend/companies/container.py): *composition root*; elige Mongo o memoria según `ECORED_STORAGE`.
- [`companies/auth.py`](backend/companies/auth.py): `FirebaseTokenVerifier` (se inicializa de forma perezosa) y `DevTokenVerifier` (solo con `DEBUG=True`).
- [`companies/views.py`](backend/companies/views.py): una vista base reutilizada por empresas y materiales.
- Frontend: [`auth/providers.js`](frontend/src/auth/providers.js) (Firebase o dev), [`api/client.js`](frontend/src/api/client.js), páginas con `useForm` y `useAsyncData` compartidos.

## Cambios respecto a la versión anterior

- Antes, cualquier usuario podía publicar materiales en **empresas ajenas**; ahora se valida la propiedad.
- Entradas inválidas (p. ej. cantidad no numérica) provocaban 500; ahora devuelven 400 con detalle por campo.
- La app ya no falla al importar si falta el archivo de Firebase (inicialización perezosa) y valida su configuración al arrancar.
- Se añadieron `GET/PATCH/DELETE` por id, filtro `?status=`, límite de peticiones y el cliente web.
- `requirements.txt` estaba en UTF-16 (pip no lo leía bien): se reescribió.
- Contrato: `POST` devuelve el documento completo (incluye `id`) en lugar de solo `{ "id": ... }`.

## Cómo ejecutarlo

### Modo desarrollo (sin Mongo ni Firebase)

```bash
cd backend && python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
DJANGO_SECRET_KEY=dev DJANGO_DEBUG=True ECORED_STORAGE=memory ECORED_AUTH=dev python manage.py runserver

cd ../frontend && npm install
VITE_AUTH_MODE=dev npm run dev        # http://localhost:5173
```

Los datos viven en memoria y se pierden al reiniciar. `ECORED_AUTH=dev` solo arranca con `DJANGO_DEBUG=True`.

### Producción (MongoDB Atlas + Firebase)

1. Copia `backend/.env.example` a `backend/.env` y completa `DJANGO_SECRET_KEY`, `MONGODB_URI`, `FIREBASE_CREDENTIALS_PATH` (cuenta de servicio, **no se sube al repositorio**).
2. Copia `frontend/.env.example` a `frontend/.env` con `VITE_AUTH_MODE=firebase` y la configuración web de tu proyecto Firebase.
3. `python manage.py runserver` y `npm run dev`. Opcional: `python manage.py seed_demo` crea datos de ejemplo.

## API (`/api/`, todo exige `Authorization: Bearer <ID token>` salvo `health`)

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/health/` | Estado del servicio (público) |
| GET, POST | `/companies/` | Listar / crear empresas propias |
| GET, PATCH, DELETE | `/companies/<id>/` | Ver / editar / eliminar (borra sus publicaciones) |
| GET, POST | `/materials/` | Listar (`?status=`) / publicar |
| GET, PATCH, DELETE | `/materials/<id>/` | Ver / editar o cambiar estado / eliminar |

Errores: `{"error": "...", "fields": {"campo": "mensaje"}}` con 400, 401, 404 o 429.

## Pruebas

```bash
cd backend && pip install -r requirements-dev.txt && pytest      # 71 pruebas, ~99 %
cd frontend && npm test && npm run coverage                       # 30 pruebas
```

- El **contrato de repositorios** se ejecuta contra la implementación en memoria y contra **mongomock** (simula la API de PyMongo; no es un MongoDB real).
- El verificador de Firebase se prueba con el SDK simulado.
- Recorrí el flujo completo (registro → empresa → publicar → reservar → aislamiento entre usuarios) contra la API real en modo desarrollo.
- **No verificado:** conexión a MongoDB Atlas, tokens reales de Firebase, despliegue.

## Próximos pasos

- Pruebas de integración con MongoDB real (`mongodb-memory-server` o servicio en CI) y con el emulador de Firebase.
- Búsqueda pública de materiales entre empresas y mensajería para coordinar entregas.

## Autora

**Zullie Nicole Díaz López** · [GitHub](https://github.com/zulnidi)
