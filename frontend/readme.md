# MB InmobiSV — Frontend

Aplicación web para la compra y venta de casas, lotes y terrenos en El Salvador.
**Next.js 15 (App Router) + React 19 + TypeScript**, con **Clean Architecture**, mapas de **Leaflet + OpenStreetMap** y vistas por **rol**.

## Requisitos

- Node.js 18.18 o superior (recomendado 20 LTS)

## Ejecutar

```bash
cd frontend
npm install
copy .env.example .env.local      # Mac/Linux: cp .env.example .env.local
npm run dev
```

Abrir **http://localhost:3001** (el backend NestJS usa el 3000).

### Modo de prueba (sin backend)

Con `NEXT_PUBLIC_USE_MOCK=true` todo funciona en el navegador con datos de ejemplo.
En la pantalla de inicio de sesión hay botones para entrar con cada rol (contraseña `demo12345`):

| Rol | Correo |
|-----|--------|
| CLIENTE | cliente@inmobisv.com |
| VENDEDOR | vendedor@inmobisv.com |
| ADMIN | admin@inmobisv.com |

Para reiniciar los datos de prueba: en el navegador, F12 → Application → Local Storage → borrar `inmobisv.mock.v3`.

### Conectar con el backend NestJS

`.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:3000/api
NEXT_PUBLIC_USE_MOCK=false
```

- El backend ya permite el origen `http://localhost:3001` (`CORS_ORIGINS` en su `.env`).
- La sesión usa la **cookie HttpOnly** del backend: el frontend envía `credentials: 'include'` en cada petición.
- Las rutas están en `src/infrastructure/http/endpoints.ts`. Las marcadas con ✔ se tomaron del log del backend;
  las marcadas con `?` son supuestas: si tu controlador usa otra ruta, cámbiala **sólo ahí**.
- Si el JSON trae otros nombres de campo, ajusta `src/infrastructure/http/mappers.ts`.

## Roles

Los roles vienen del backend (`usuarios.rol`): `CHECK (rol IN ('CLIENTE', 'VENDEDOR', 'ADMIN'))`.

| Rol | Qué hace | Vistas |
|-----|----------|--------|
| **Visitante** | Busca y ve propiedades | Inicio, Comprar, Lotes y Terrenos, Vender, Guías, detalle, ubicación, login, registro, recuperar contraseña |
| **CLIENTE** (toda cuenta nueva) | Guarda favoritos, escribe a vendedores, pide ser vendedor | `/perfil`, `/cliente/guardadas`, `/cliente/consultas`, `/cliente/ser-vendedor` |
| **VENDEDOR** | Publica, ve el estado de revisión, cambia disponibilidad, responde consultas | `/perfil`, `/publicar`, `/vendedor/publicaciones`, `/vendedor/consultas` |
| **ADMIN** | Modera publicaciones, aprueba vendedores, revisa documentos, gestiona usuarios, auditoría | `/perfil`, `/admin/publicaciones`, `/admin/solicitudes`, `/admin/documentos`, `/admin/usuarios`, `/admin/auditoria` |

Flujo entre roles:

1. Un **cliente** solicita ser vendedor → el **admin** la aprueba → la cuenta pasa a **VENDEDOR** (tabla `solicitudes_cambio_rol`).
2. El **vendedor** publica (queda *En revisión*) y adjunta la escritura → el **admin** aprueba o rechaza con motivo.
3. Al aprobarse, aparece en el catálogo; los **clientes** la guardan y envían consultas que el **vendedor** responde.

### Dónde aparece cada cosa (sin repetir)

| Lugar | Visitante | Cliente | Vendedor | Admin |
|-------|-----------|---------|----------|-------|
| Menú principal | Inicio, Comprar, Vender, Lotes y Terrenos, Guías | Igual que visitante | Sin "Vender" | Sin "Vender" |
| Botón del encabezado | Iniciar sesión / Registrarse | — | **Publicar propiedad** | — |
| Menú de cuenta (avatar) | — | Mi panel · Cerrar sesión | Mi panel · Cerrar sesión | Mi panel · Cerrar sesión |
| Banner de inicio | Crear cuenta | Solicitar ser vendedor (o estado de su solicitud) | Sólo si tiene consultas sin responder | Sólo si hay publicaciones o solicitudes pendientes |
| Panel lateral | — | Guardadas, Consultas, Quiero vender | Mis publicaciones, Consultas | Moderación, Solicitudes, Documentos, Usuarios, Auditoría |

### Cómo se diferencian los roles en el código

| Archivo | Qué decide |
|---------|-----------|
| `src/domain/entities/User.ts` | Tipo `UserRole` y `normalizeRole()` (convierte lo que envíe el backend) |
| `src/domain/services/permissions.ts` | **Tabla de permisos**: qué puede hacer cada rol (`can(user, 'publicarPropiedad')`) |
| `src/presentation/roles/roleConfig.ts` | **Textos, menús y accesos** de cada rol (mismo diseño, distinto contenido) |
| `src/presentation/components/layout/RequireRole.tsx` | Protege rutas: `<RequireRole roles={['VENDEDOR']}>` |
| `src/presentation/components/layout/PanelShell.tsx` | Plantilla común del panel (cajas "Mi actividad" y "Configuración" según el rol) |

El backend valida de nuevo el rol en cada petición (guards de NestJS); el frontend sólo adapta la interfaz.

## Arquitectura (Clean Architecture)

```
src/
├── domain/          Entidades (Property, User, Workflow), puertos (repositorios), permisos, geo
├── application/     Casos de uso con validaciones (publicar, consultar, moderar, solicitar rol…)
├── infrastructure/  HTTP (cookies, endpoints, mappers), repositorios HTTP y Mock, contenedor DI
├── presentation/    Componentes React, contexto de sesión, configuración por rol, hooks
└── app/             Rutas de Next.js (una carpeta por pantalla)
```

Regla de dependencias: `app/presentation → application → domain` e `infrastructure → domain`.
Las páginas usan los casos de uso desde `infrastructure/di/container.ts`, nunca `fetch` directo.

## Imágenes

Las fotos son de [Pexels](https://www.pexels.com/license/) y [Pixabay](https://pixabay.com/service/license-summary/) (uso libre).
La portada y la foto de acceso vienen incluidas en el proyecto. Las fotos de las propiedades de prueba
se descargan solas en `public/images/propiedades/` la primera vez que ejecutas `npm run dev` (o con `npm run imagenes`).
Si falta alguna, la página muestra un fondo neutro en su lugar.

| Archivo | Uso |
|---------|-----|
| `fotos/portada.jpg` | Portada y encabezados de Comprar y Guías |
| `fotos/acceso.jpg` | Inicio de sesión, registro, recuperar contraseña y Vender |
| `propiedades/casa-*.jpg`, `apartamento-*.jpg`, `terreno-*.jpg`, `lote-1.jpg`, `sala-*.jpg`, `dormitorio-*.jpg` | Propiedades de prueba |

Para cambiar una foto, reemplaza el `.jpg` por otro con el mismo nombre. Las fuentes están en `scripts/descargar-imagenes.mjs`.

## Menú principal

| Enlace | Ruta | Qué hace |
|--------|------|----------|
| Inicio | `/` | Portada con buscador (ubicación, tipo, precio máximo) y catálogo |
| Comprar | `/comprar` | Catálogo completo con filtros, mapa y búsqueda por radio |
| Vender | `/vender` | Explica el proceso y lleva al siguiente paso según tu rol |
| Lotes y Terrenos | `/lotes-y-terrenos` | Catálogo filtrado sólo a lotes y terrenos |
| Guías | `/guias` | Artículos para compradores y vendedores |
| + Publicar propiedad | `/publicar` | Botón del encabezado, sólo para vendedores |

`/recuperar` envía el enlace para restablecer la contraseña (ruta del backend en `endpoints.ts`).

## Scripts

- `npm run dev` – desarrollo en http://localhost:3001
- `npm run build` / `npm start` – producción
- `npm run lint` – ESLint
- `npm run typecheck` – verificación de tipos
