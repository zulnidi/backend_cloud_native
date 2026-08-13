# Backend - Cloud Backend Application

## Descripción General

Este es un **backend de Django** que proporciona una API REST para gestionar materiales de empresas, con integración de Firebase para autenticación y almacenamiento de datos en MongoDB.

## Estructura del Proyecto

### Archivos Principales
- **`manage.py`** - Script de gestión de Django (migraciones, servidor de desarrollo, comandos personalizados)
- **`requirements.txt`** - Dependencias de Python necesarias para ejecutar el proyecto
- **`firebase-service-account.json`** - Credenciales de Firebase para autenticación y acceso a servicios
- **`firebase-materials-simple.http`** - Archivo de pruebas HTTP para la API de materiales en Firebase

### Carpeta `config/`
Configuración principal de Django:
- **`settings.py`** - Configuración del proyecto (bases de datos, apps instaladas, middleware, seguridad)
- **`urls.py`** - Rutas principales de la aplicación
- **`wsgi.py`** - Punto de entrada para servidores WSGI (producción)
- **`asgi.py`** - Punto de entrada para servidores ASGI (aplicaciones asincrónicas)

### Carpeta `companies/`
Aplicación Django que gestiona empresas y materiales:
- **`models.py`** - Modelos de datos de empresas/materiales
- **`views.py`** - Lógica de negocio y endpoints de la API
- **`urls.py`** - Rutas específicas de la app de companies
- **`admin.py`** - Interfaz de administración de Django
- **`apps.py`** - Configuración de la aplicación
- **`tests.py`** - Pruebas unitarias
- **`firebase_auth.py`** - Autenticación mediante Firebase
- **`mongo.py`** - Integración con MongoDB
- **`migrations/`** - Historial de cambios en modelos de base de datos
- **`management/commands/seed_demo.py`** - Comando para cargar datos de demostración

## Tecnologías Utilizadas

| Tecnología | Propósito |
|------------|-----------|
| **Django** | Framework web Python para la API REST |
| **Firebase** | Autenticación de usuarios y gestión de credenciales |
| **MongoDB** | Base de datos NoSQL para persistencia de datos |
| **Python** | Lenguaje de programación |

## Funcionalidades Principales

✅ Gestión de empresas  
✅ Gestión de materiales  
✅ Autenticación con Firebase  
✅ Integración con MongoDB  
✅ API REST  
✅ Interfaz admin de Django  
✅ Datos de demostración (seed)

## Cómo Comenzar

1. **Instalar dependencias:**
   ```bash
   pip install -r requirements.txt
   ```

2. **Ejecutar migraciones:**
   ```bash
   python manage.py migrate
   ```

3. **Cargar datos de demostración (opcional):**
   ```bash
   python manage.py seed_demo
   ```

4. **Iniciar servidor de desarrollo:**
   ```bash
   python manage.py runserver
   ```

5. **Acceder a la interfaz admin:**
   ```
   http://localhost:8000/admin/
   ```

## Configuración Requerida

- Archivo `firebase-service-account.json` con credenciales de Firebase
- Conexión a MongoDB configurada en `settings.py`
- Variables de entorno necesarias para producción

## Notas

- Este es un backend principalmente orientado a **empresas y materiales**
- Utiliza **Firebase para autenticación**
- Los datos se almacenan en **MongoDB** (NoSQL)
- Estructura típica de Django con aplicaciones modulares
