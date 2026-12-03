# InmobiSV — Guía de despliegue local

Plataforma para publicar, buscar, comparar y contactar vendedores de inmuebles (casas, lotes y terrenos) en El Salvador.

El repositorio tiene dos aplicaciones:

| Carpeta | Tecnología | Puerto local | Documentación propia |
|---|---|---|---|
| [`backend/`](backend) | NestJS 11 + Prisma 6 + PostgreSQL 16 + PostGIS 3 | `3000` | [backend/README.md](backend/README.md) |
| [`frontend/`](frontend) | Next.js 15 + React 19 + Leaflet | `3001` | [frontend/readme.md](frontend/readme.md) |

Esta guía explica, paso a paso, cómo levantar **todo el proyecto en tu computadora** desde cero.

---

## 1. Requisitos previos

Instala lo siguiente antes de empezar:

| Herramienta | Versión | Para qué | Comprobar |
|---|---|---|---|
| [Git](https://git-scm.com/downloads) | cualquiera reciente | Clonar el repositorio | `git --version` |
| [Node.js](https://nodejs.org/) (incluye npm) | **20 LTS o superior** (probado con 22) | Backend y frontend | `node -v` y `npm -v` |
| **Base de datos**, elige UNA opción: | | | |
| · Opción A: [Docker Desktop](https://www.docker.com/products/docker-desktop/) | con Docker Compose | Levanta PostgreSQL + PostGIS en un contenedor (recomendado) | `docker compose version` |
| · Opción B: [PostgreSQL 16](https://www.postgresql.org/download/) + **PostGIS 3** | 16.x | Base de datos instalada directamente en tu equipo | `psql --version` |

> PostGIS es **obligatorio**: la búsqueda por cercanía lo usa. Con Docker ya viene incluido; con PostgreSQL local hay que instalarlo aparte (ver [paso 3, opción B](#opción-b-postgresql-instalado-localmente)).

Opcional, solo para el script de pruebas funcionales del backend: `bash`, `curl` y `jq` (en Windows puedes usar Git Bash).

---

## 2. Clonar el repositorio

```bash
git clone https://github.com/Steveen-z/Proyecto-DevMISS.git
cd Proyecto-DevMISS
```

---

## 3. Base de datos

### Opción A: Docker (recomendada)

El archivo [`backend/docker-compose.yml`](backend/docker-compose.yml) crea un contenedor `inmobisv-db` con PostgreSQL 16 + PostGIS y, **la primera vez**, aplica automáticamente todas las migraciones de `backend/db/migraciones/`.

```bash
cd backend
docker compose up -d
docker compose ps          # el servicio "db" debe aparecer como "running"
```

Datos de conexión del contenedor:

| Dato | Valor |
|---|---|
| Host | `localhost` |
| Puerto | **`5433`** (no 5432, para no chocar con un PostgreSQL local) |
| Usuario | `postgres` |
| Contraseña | `123` |
| Base de datos | `plataforma_terrenos` |

Tu `DATABASE_URL` (paso 4) será:

```env
DATABASE_URL="postgresql://postgres:123@localhost:5433/plataforma_terrenos?schema=public"
```

> Con Docker **no** necesitas ejecutar `npm run db:migrar` la primera vez: las migraciones ya se aplicaron al crear el volumen.
> Para empezar desde cero: `docker compose down -v && docker compose up -d` (borra todos los datos).

### Opción B: PostgreSQL instalado localmente

1. **Instala PostGIS** para PostgreSQL 16:
   - **Windows:** menú Inicio → PostgreSQL 16 → **Application Stack Builder** → elige tu servidor (puerto 5432) → *Spatial Extensions* → **PostGIS 3.x Bundle for PostgreSQL 16** → instalar con las opciones por defecto.
   - **Ubuntu/Debian:** `sudo apt install postgresql-16-postgis-3`
   - **macOS (Homebrew):** `brew install postgis`

2. **Agrega `psql` al PATH** (lo usa el script de migraciones). En Windows suele estar en `C:\Program Files\PostgreSQL\16\bin`.

3. **Crea la base de datos vacía:**

   ```bash
   psql -U postgres -c "CREATE DATABASE plataforma_terrenos;"
   ```

4. Comprueba que PostGIS está disponible:

   ```bash
   psql -U postgres -d plataforma_terrenos -c "SELECT name, default_version FROM pg_available_extensions WHERE name = 'postgis';"
   ```

Tu `DATABASE_URL` (paso 4) será, cambiando `TU_CONTRASEÑA` por la de tu usuario `postgres`:

```env
DATABASE_URL="postgresql://postgres:TU_CONTRASEÑA@localhost:5432/plataforma_terrenos?schema=public"
```

---

## 4. Backend (API NestJS)

Todos los comandos se ejecutan dentro de la carpeta `backend/`.

### 4.1 Variables de entorno

```bash
cd backend
cp .env.example .env            # Windows (cmd/PowerShell): copy .env.example .env
```

Abre `backend/.env` y ajusta como mínimo:

| Variable | Qué poner |
|---|---|
| `DATABASE_URL` | La cadena de conexión del paso 3 (opción A u opción B). **El valor del `.env.example` no coincide con Docker**, cámbialo. |
| `JWT_SECRET` | Un texto aleatorio de **al menos 32 caracteres**. Genéralo con: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | Credenciales del administrador inicial (la contraseña debe tener **mínimo 10 caracteres**). |

El resto puede quedarse con los valores por defecto. Referencia completa:

| Variable | Valor por defecto | Descripción |
|---|---|---|
| `NODE_ENV` | `development` | En `production` se desactiva Swagger. |
| `PORT` | `3000` | Puerto de la API. |
| `CORS_ORIGINS` | `http://localhost:5173,http://localhost:3001,http://localhost:4200` | Orígenes permitidos. Debe incluir `http://localhost:3001` (frontend). No se permite `*`. |
| `TRUST_PROXY` | `false` | `true` solo detrás de un proxy/balanceador. |
| `PUBLIC_BASE_URL` | `http://localhost:3000` | Se usa para construir las URLs de imágenes subidas. |
| `JWT_EXPIRES_IN` | `86400` | Duración de la sesión en segundos (mínimo 60). |
| `COOKIE_SAMESITE` | `lax` | `lax`, `strict` o `none` (`none` exige `COOKIE_SECURE=true`). |
| `COOKIE_SECURE` | *(vacío)* | Vacío = `true` solo en producción. En local déjalo vacío. |
| `UPLOAD_DIR` | `./uploads` | Carpeta donde se guardan las imágenes y documentos subidos. |
| `OVERPASS_URL` | `https://overpass-api.de/api/interpreter` | Servicio de OpenStreetMap para puntos de interés cercanos. |
| `ADMIN_NAME` | `Administrador InmobiSV` | Nombre del administrador del seed. |

> Si falta `DATABASE_URL` o `JWT_SECRET` es demasiado corto, la API **no arranca** y muestra el error en consola.

### 4.2 Instalar dependencias

```bash
npm install                     # también ejecuta "prisma generate" automáticamente
```

### 4.3 Crear el esquema de la base de datos

- **Opción A (Docker):** omite este paso la primera vez (ya se aplicó). Si más adelante llegan migraciones nuevas, ejecuta `npm run db:migrar` (requiere `psql` en el PATH) o recrea el volumen con `docker compose down -v && docker compose up -d`.
- **Opción B (PostgreSQL local):**

  ```bash
  npm run db:migrar               # aplica en orden las migraciones pendientes de db/migraciones/
  npm run db:migrar -- --estado   # (opcional) muestra cuáles están aplicadas y cuáles pendientes
  ```

> No uses `prisma migrate`: el esquema se gestiona con los scripts SQL de `db/migraciones/`. Prisma solo se usa para generar el cliente.

### 4.4 Crear el usuario administrador

```bash
npm run db:seed
```

Crea (o actualiza) el administrador con `ADMIN_EMAIL` y `ADMIN_PASSWORD` del `.env`. Debe mostrar `Administrador listo: ...`.

### 4.5 Arrancar la API

```bash
npm run start:dev               # modo desarrollo con recarga automática
```

Comprueba que funciona:

| Recurso | URL |
|---|---|
| API (prefijo) | http://localhost:3000/api |
| Documentación Swagger | http://localhost:3000/api/docs |
| Estado de salud | http://localhost:3000/api/health (debe responder 200; 503 indica un problema con la base de datos o PostGIS) |

Deja esta terminal abierta y abre otra para el frontend.

---

## 5. Frontend (Next.js)

Todos los comandos se ejecutan dentro de la carpeta `frontend/`.

### 5.1 Variables de entorno

```bash
cd frontend                     # desde la raíz del repositorio
cp .env.example .env.local      # Windows (cmd/PowerShell): copy .env.example .env.local
```

| Variable | Valor para usar el backend local | Descripción |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | `http://localhost:3000/api` | URL del backend **incluyendo** `/api` y **sin** `/` al final. |
| `NEXT_PUBLIC_USE_MOCK` | `false` | `false` = consume el backend. `true` = funciona solo en el navegador con datos de prueba (no necesita backend). |

### 5.2 Instalar dependencias y arrancar

```bash
npm install
npm run dev
```

La primera vez, `npm run dev` descarga automáticamente las fotos de las propiedades de prueba en `public/images/propiedades/` (necesita conexión a internet; si falla, la página muestra un fondo neutro).

Abre **http://localhost:3001** e inicia sesión con el administrador creado en el paso 4.4, o registra una cuenta nueva.

### Modo demostración (sin backend)

Si solo quieres ver la interfaz, pon `NEXT_PUBLIC_USE_MOCK=true` en `.env.local` y reinicia `npm run dev`. No hace falta base de datos ni backend. Usuarios de prueba (contraseña `demo12345`):

| Rol | Correo |
|---|---|
| CLIENTE | cliente@inmobisv.com |
| VENDEDOR | vendedor@inmobisv.com |
| ADMIN | admin@inmobisv.com |

> Las variables `NEXT_PUBLIC_*` se leen al arrancar: después de cambiarlas, detén y vuelve a ejecutar `npm run dev`.

---

## 6. Resumen rápido (Docker)

Para quien ya tiene Node.js 20+ y Docker instalados:

```bash
git clone https://github.com/Steveen-z/Proyecto-DevMISS.git
cd Proyecto-DevMISS

# Terminal 1 — base de datos y backend
cd backend
docker compose up -d
cp .env.example .env
#   editar .env:
#     DATABASE_URL="postgresql://postgres:123@localhost:5433/plataforma_terrenos?schema=public"
#     JWT_SECRET=<texto aleatorio de 32+ caracteres>
npm install
npm run db:seed
npm run start:dev

# Terminal 2 — frontend
cd frontend
cp .env.example .env.local
npm install
npm run dev
```

Frontend: http://localhost:3001 · API: http://localhost:3000/api · Swagger: http://localhost:3000/api/docs

---

## 7. Comandos útiles

### Backend (`backend/`)

| Comando | Descripción |
|---|---|
| `npm run start:dev` | Arranca la API en modo desarrollo (recarga automática). |
| `npm run build` y `npm run start:prod` | Compila y ejecuta la versión de producción (`dist/`). |
| `npm test` | Pruebas unitarias. |
| `npm run typecheck` | Verificación de tipos TypeScript. |
| `npm run db:migrar` | Aplica migraciones pendientes (requiere `psql`). |
| `npm run db:seed` | Crea/actualiza el administrador. |
| `npm run prisma:studio` | Explorador visual de la base de datos. |
| `npm run archivos:limpiar` | Borra archivos subidos sin uso (`-- --simulacion` solo informa). |
| `bash scripts/pruebas-funcionales.sh` | Pruebas funcionales contra la API levantada (requiere `bash`, `curl`, `jq` y el admin del seed). |

### Frontend (`frontend/`)

| Comando | Descripción |
|---|---|
| `npm run dev` | Desarrollo en http://localhost:3001. |
| `npm run build` y `npm start` | Compila y ejecuta la versión de producción. |
| `npm run lint` | ESLint. |
| `npm run typecheck` | Verificación de tipos TypeScript. |
| `npm run imagenes` | Vuelve a descargar las imágenes de prueba. |

---

## 8. Solución de problemas

| Síntoma | Causa probable y solución |
|---|---|
| `Configuración inválida: JWT_SECRET ...` al arrancar la API | `JWT_SECRET` falta o tiene menos de 32 caracteres en `backend/.env`. |
| `Can't reach database server at localhost:5432` | La `DATABASE_URL` no apunta a tu base. Con Docker el puerto es **5433** y la contraseña `123`. Verifica que el contenedor esté corriendo (`docker compose ps`). |
| `password authentication failed for user "postgres"` | La contraseña de `DATABASE_URL` no es la correcta para tu PostgreSQL. |
| `db:migrar: no se encontró psql` | Agrega la carpeta `bin` de PostgreSQL al PATH (p. ej. `C:\Program Files\PostgreSQL\16\bin`) y abre una terminal nueva. |
| La migración 002 falla / `GET /api/health` responde 503 mencionando PostGIS | PostGIS no está instalado en tu PostgreSQL local (ver paso 3, opción B) o usa Docker. |
| `relation "..." does not exist` | No se aplicaron las migraciones: ejecuta `npm run db:migrar` o recrea el volumen de Docker. |
| Errores de CORS en el navegador | Agrega `http://localhost:3001` a `CORS_ORIGINS` en `backend/.env` y reinicia la API. |
| Inicias sesión pero la sesión "se pierde" | Usa `localhost` (no `127.0.0.1`) tanto en el navegador como en `NEXT_PUBLIC_API_URL`, y deja `COOKIE_SECURE` vacío en local. |
| `429 Too Many Requests` al iniciar sesión | El login permite 5 intentos por minuto. Espera un minuto o reinicia la API. |
| `Port 3000/3001 is already in use` | Cierra el proceso que ocupa el puerto o cambia `PORT` (backend) y ajusta `NEXT_PUBLIC_API_URL`, `PUBLIC_BASE_URL` y `CORS_ORIGINS` en consecuencia. |
| El puerto 5433 está ocupado | Cambia `"5433:5432"` en `docker-compose.yml` por otro puerto libre y actualiza `DATABASE_URL`. |

---

## 9. Más documentación

- Backend: arquitectura, endpoints y decisiones → [backend/README.md](backend/README.md) y [backend/docs/](backend/docs)
- Frontend: roles, vistas y arquitectura → [frontend/readme.md](frontend/readme.md)
- Historial de cambios del backend → [backend/CHANGELOG.md](backend/CHANGELOG.md)
