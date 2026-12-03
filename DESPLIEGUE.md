# Despliegue en la nube (entorno de pruebas, gratis)

| Pieza | Servicio | Carpeta |
|---|---|---|
| Base de datos (PostgreSQL + PostGIS) | Neon | `backend/db/migraciones` |
| Backend NestJS | Render (Web Service, plan Free) | `backend/` |
| Frontend Next.js | Vercel (plan Hobby) | `frontend/` |
| Pruebas automáticas | GitHub Actions (`.github/workflows/ci.yml`) | ambas |

```
Navegador ──HTTPS──> Vercel (Next.js)
                       ├─ páginas
                       └─ /api/* y /uploads/*  ──reenvío──> Render (NestJS) ──SSL──> Neon (PostgreSQL + PostGIS)
```

El navegador solo habla con el dominio de Vercel; Next reenvía `/api` y `/uploads` al backend
(`frontend/next.config.mjs`, variable `BACKEND_URL`). Así la cookie de sesión es del mismo
dominio y no la bloquean los navegadores que rechazan cookies de terceros.

---

## Paso 0. Subir el código a GitHub

Render y Vercel despliegan desde la rama `main` del repositorio. `render.yaml`,
`.github/workflows/ci.yml` y `frontend/next.config.mjs` tienen que estar en `main`.

## Paso 1. Base de datos en Neon (hecho)

1. En Neon, copiar la cadena de conexión **directa** (sin `-pooler`) y aplicar las migraciones:
   ```powershell
   cd backend
   $env:DATABASE_URL="postgresql://USUARIO:CLAVE@ep-xxxx.c-8.us-east-2.aws.neon.tech/InmobiSV?sslmode=require"
   npm run db:migrar
   ```
2. Crear el administrador (con la cadena **con pooler** y una contraseña propia):
   ```powershell
   $env:DATABASE_URL="postgresql://USUARIO:CLAVE@ep-xxxx-pooler.c-8.us-east-2.aws.neon.tech/InmobiSV?sslmode=require&pgbouncer=true&schema=public"
   $env:ADMIN_EMAIL="admin@inmobisv.local"; $env:ADMIN_PASSWORD="una-clave-larga"; npm run db:seed
   ```
3. Comprobar: `npm run db:migrar -- --estado` debe mostrar 001–009 como aplicadas.

## Paso 2. Backend en Render

1. Entrar a https://render.com con la cuenta de GitHub.
2. **New → Blueprint** → elegir el repositorio `Proyecto-DevMISS`. Render lee `render.yaml`
   (servicio `inmobisv-api`, carpeta `backend`, plan free).
3. Escribir las variables que pide:

   | Variable | Valor |
   |---|---|
   | `DATABASE_URL` | Cadena de Neon **con** `-pooler` y `&pgbouncer=true&schema=public` |
   | `JWT_SECRET` | Cadena aleatoria de 32+ caracteres: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
   | `PUBLIC_BASE_URL` | `https://inmobisv-api.onrender.com` (la URL que asigne Render) |
   | `CORS_ORIGINS` | `https://TU-PROYECTO.vercel.app` (se completa después del paso 3) |

4. **Apply**. Al terminar el build, abrir `https://inmobisv-api.onrender.com/api/health`:
   debe responder `"estado":"ok"`, PostGIS y el esquema `001`…`009`.

## Paso 3. Frontend en Vercel

1. Entrar a https://vercel.com con la cuenta de GitHub → **Add New → Project** → importar `Proyecto-DevMISS`.
2. **Root Directory**: `frontend` (Vercel detecta Next.js solo).
3. **Environment Variables**:

   | Variable | Valor |
   |---|---|
   | `BACKEND_URL` | `https://inmobisv-api.onrender.com` (sin `/api`) |
   | `NEXT_PUBLIC_API_URL` | `/api` |
   | `NEXT_PUBLIC_USE_MOCK` | `false` |

4. **Deploy**. Copiar la URL que asigne (`https://TU-PROYECTO.vercel.app`).
5. Volver a Render → `inmobisv-api` → **Environment** → poner esa URL en `CORS_ORIGINS` → guardar
   (Render redespliega solo).

## Paso 4. Pruebas en la nube

1. `https://TU-PROYECTO.vercel.app/api/health` → `ok` (prueba el reenvío Vercel → Render → Neon).
2. Iniciar sesión con el administrador en `/login`.
3. Registrar un cliente, solicitar cambio a vendedor, aprobarlo como admin, publicar un inmueble,
   aprobarlo, buscarlo por cercanía y agregarlo a favoritos.
4. En GitHub → pestaña **Actions**: el flujo `CI` debe salir en verde en cada push/PR.

## Limitaciones del plan gratis

- **Render se duerme** tras ~15 min sin tráfico: la primera petición tarda 30–60 s. Abrir `/api/health` antes de una demo.
- **Disco temporal en Render**: las fotos y documentos subidos se borran al redesplegar o reiniciar.
  Para conservarlos habría que usar almacenamiento externo (S3, Cloudinary, Supabase Storage) detrás del puerto `FileStorage`.
- **Swagger** no se publica con `NODE_ENV=production`; usarlo en local (`/api/docs`).
- **Límite de peticiones por IP**: como las peticiones pasan por Vercel, el backend puede ver la IP de Vercel
  en lugar de la del usuario; con muchos usuarios a la vez podría aparecer el error 429 en login.
  En pruebas de clase no suele pasar.

## Actualizar la aplicación

- Cada merge a `main` redespliega Render y Vercel automáticamente.
- Si el cambio trae una migración nueva (`backend/db/migraciones/010_...sql`), aplicarla antes con
  `npm run db:migrar` usando la cadena directa de Neon (paso 1).
