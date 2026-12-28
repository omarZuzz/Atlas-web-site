# Atlas Travel: sitio público + panel administrador

Sistema de venta de paquetes turísticos y cruceros de **Atlas Travel**, organizado como monolito modular en un solo repositorio:

| Parte                              | Carpeta             | Tecnología                                      | En producción                   |
| ---------------------------------- | ------------------- | ----------------------------------------------- | ------------------------------- |
| API REST                           | `apps/api`          | NestJS 11 · Prisma 7 · MySQL 8 / MariaDB        | `api.atlastravel.cl/api/v1/...` |
| Sitio público + panel `/admin`     | `apps/web`          | Next.js 16 (App Router) · React 19 · Tailwind 4 | `atlastravel.cl/`               |
| Contratos compartidos              | `packages/shared`   | Zod 4 · TypeScript                              | (se incluye en ambas)           |
| Front anterior (referencia visual) | `legacy/vite-front` | Vite · React 18                                 | no se despliega                 |

> **Estado:** estructura base (scaffolding). Solo el módulo `health` está implementado de punta a punta. Los demás módulos tienen sus carpetas y un README que describe su responsabilidad.
> Las convenciones obligatorias están en **[AGENTS.md](AGENTS.md)**.

---

## Requisitos

- **Node.js 22**. El mínimo es 20.19: `.nvmrc` indica 22, y Prisma 7 y Next 16 exigen ≥ 20.19.
- **npm 10 o superior.** El repo usa npm workspaces; no uses pnpm ni yarn.
- **Docker** (opcional), para levantar MySQL en local. Sin Docker sirve cualquier MySQL 8 o MariaDB 10.6+.

## Instalación

```bash
npm install
```

El `postinstall` compila `@atlas/shared` y genera el cliente de Prisma. Necesita `DATABASE_URL`, así que **crea primero los `.env`**:

```bash
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env.local
```

Completa los secretos. Cada `.env.example` explica cómo generar cada valor.
**`REVALIDATE_SECRET` debe ser idéntico en api y web.**

> npm 11.16 o superior solo ejecuta los scripts de instalación aprobados en `allowScripts` (`package.json`). Si actualizas Prisma, argon2 o esbuild y npm muestra el aviso `allow-scripts`, ejecuta:
>
> ```bash
> npm approve-scripts prisma @prisma/engines argon2 esbuild
> ```

## Base de datos local (Docker)

```bash
docker compose up -d     # MySQL 8.4 en localhost:3306 (base: atlas, usuario: atlas)
npm run db:migrate       # aplica las migraciones (y crea nuevas si cambiaste el esquema)
npm run db:seed          # roles ADMIN/AGENTE/VENDEDOR + admin (SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD)
```

`docker/mysql/init.sql` le da al usuario `atlas` permiso para crear la _shadow database_ que necesita `prisma migrate dev`. Ese permiso es solo para desarrollo.

## Desarrollo

```bash
npm run dev
```

Levanta tres procesos en paralelo:

- `@atlas/shared` en modo watch.
- La API en http://localhost:3001/api/v1. Swagger queda en http://localhost:3001/api/v1/docs.
- La web en http://localhost:3000.

Para comprobar que funciona:

- `GET http://localhost:3001/api/v1/health` responde `{ "status": "ok", "db": "ok", ... }`.
- http://localhost:3000/admin redirige a `/admin/login`.

## Scripts (raíz)

| Script                                                                       | Qué hace                                 |
| ---------------------------------------------------------------------------- | ---------------------------------------- |
| `npm run dev`                                                                | shared (watch) + API + web en paralelo   |
| `npm run build`                                                              | Compila shared, api y web                |
| `npm run lint` · `typecheck` · `test`                                        | Ejecuta la tarea en todos los workspaces |
| `npm run format` · `format:check`                                            | Prettier                                 |
| `npm run db:generate` · `db:migrate` · `db:deploy` · `db:seed` · `db:studio` | Atajos de Prisma (API)                   |

Tests: la API usa **Jest**, con tests unitarios `*.spec.ts` y e2e en `apps/api/test`. La web usa **Vitest** (`*.test.ts`).

## Estructura

```
.
├── apps/
│   ├── api/                      NestJS
│   │   ├── prisma/               schema.prisma · migrations/ · seed.ts
│   │   ├── prisma.config.ts      configuración de Prisma 7 (DATABASE_URL)
│   │   ├── src/
│   │   │   ├── main.ts           entrada (producción: dist/main.js)
│   │   │   ├── seed.ts           seed compilado para producción (dist/seed.js)
│   │   │   ├── app.module.ts
│   │   │   ├── config/           validación de variables de entorno con Zod
│   │   │   ├── database/         lógica del seed
│   │   │   ├── shared/           prisma, logger (pino), filtro de errores, paginación,
│   │   │   │                     guards (origen/CSRF, roles), decorators, seguridad (argon2, cifrado 2FA)
│   │   │   └── modules/          health (completo) · auth · users · roles · packages · destinations ·
│   │   │                         departures · fares · promotions · bookings · payments · partners · audit
│   │   └── test/                 e2e
│   └── web/                      Next.js
│       └── src/
│           ├── app/
│           │   ├── (public)/     home · /buscar · /paquetes/[slug] (ISR) · /cruceros/[slug] (ISR)
│           │   ├── admin/        /admin/login · (panel)/ con su layout (noindex)
│           │   └── %5Finternal/revalidate/route.ts   → POST /_internal/revalidate
│           ├── components/  data/  lib/api-client.ts
│           └── proxy.ts          protege /admin/*
├── packages/shared/              @atlas/shared: enums, esquemas Zod, contratos
├── legacy/vite-front/            front anterior (réplica del Figma), solo referencia
├── docker-compose.yml  docker/mysql/init.sql
└── .github/workflows/        ci.yml (verificación) · deploy.yml (promueve a production)
```

---

## Despliegue en Hostinger (CI/CD)

Producción corre en **Hostinger** (plan web con Node.js) como **dos Web Apps** conectadas a este repositorio de GitHub:

| Web App | Dominio              | Root directory | Framework | Build command   | Output directory | Entry file  | `DEPLOY_TARGET` |
| ------- | -------------------- | -------------- | --------- | --------------- | ---------------- | ----------- | --------------- |
| API     | `api.atlastravel.cl` | `./`           | NestJS    | `npm run build` | `apps/api/dist`  | `main.js`   | `api`           |
| Web     | `atlastravel.cl`     | `./`           | Next.js   | `npm run build` | `apps/web/.next` | (se ignora) | `web`           |

Ambas usan **Node.js 22** y la rama **`production`**.

**Por qué la raíz (`./`) y `DEPLOY_TARGET`:** con un subdirectorio como Root directory, Hostinger construye solo esa carpeta y deja afuera `packages/shared`. Para monorepos que necesitan el repositorio completo, Hostinger indica mantener la raíz y usar un build que compile una sola app. Por eso `npm run build` (`scripts/build.mjs`) lee `DEPLOY_TARGET` y compila solo la API o solo la web. Sin esa variable (CI y desarrollo) compila todo.

**Por qué `scripts/vendor-shared.mjs`:** Hostinger lleva a producción solo la salida (`apps/api/dist`) y `node_modules`, no `packages/`. El enlace de workspace `node_modules/@atlas/shared` queda roto y la API no arrancaría (`Cannot find module '@atlas/shared'`). Por eso `build:hostinger` de la API copia `@atlas/shared` compilado en `apps/api/dist/node_modules/@atlas/shared`, que sí viaja con la salida.

### Cómo llega un cambio a producción

```
feat/* ──PR──▶ develop ──PR──▶ main ──(CI ✅)──▶ production ──▶ Hostinger reconstruye API y web
```

1. `ci.yml` corre formato, lint, typecheck, tests y build en cada PR y en cada push a `develop` y `main`.
2. Cuando el CI de un push a `main` termina en verde, `deploy.yml` mueve `production` al commit validado.
3. Hostinger detecta el push a `production` y reconstruye las dos Web Apps.
   - **API:** compila `@atlas/shared`, genera el cliente de Prisma, compila la API y aplica las migraciones (`prisma migrate deploy`).
   - **Web:** compila `@atlas/shared` y ejecuta `next build`.

Reglas:

- **Nadie hace commits ni push directo a `production`.** Solo la mueve `deploy.yml`.
- Para deshacer un cambio en producción: `git revert` del commit en `main`. El pipeline publica la corrección.
- Los secretos de producción **no van en GitHub**: viven en las variables de entorno de cada Web App en hPanel.

### Configuración inicial (una sola vez)

**1. Base de datos** (hPanel › Bases de datos › MySQL): crea la base y el usuario. Arma la URL con el host que muestra hPanel y codifica los caracteres especiales de la clave con `%XX`:

```
mysql://USUARIO:CLAVE@HOST:3306/BASE?connection_limit=5
```

**2. Carpeta de archivos subidos.** Por SSH, crea una carpeta fuera de la carpeta del dominio, por ejemplo `mkdir -p ~/atlas-storage`. Cada despliegue reemplaza la carpeta de la app, así que **`MEDIA_STORAGE_DIR` debe ser esa ruta absoluta**. Si no, las imágenes del panel se pierden en cada despliegue.

**3. Web App de la API** (hPanel › Sitios web › Agregar › Web App › Importar repositorio de GitHub), con la tabla de arriba. Variables de entorno (ver `apps/api/.env.example`):

| Variable                                         | Valor en producción                           |
| ------------------------------------------------ | --------------------------------------------- |
| `DEPLOY_TARGET`                                  | `api`                                         |
| `NODE_ENV`                                       | `production`                                  |
| `DATABASE_URL`                                   | la URL del paso 1                             |
| `TWO_FACTOR_ENCRYPTION_KEY`                      | 64 caracteres hex (generar)                   |
| `CORS_ORIGINS`                                   | `https://atlastravel.cl`                      |
| `COOKIE_DOMAIN`                                  | `atlastravel.cl`                              |
| `WEB_REVALIDATE_URL`                             | `https://atlastravel.cl/_internal/revalidate` |
| `REVALIDATE_SECRET`                              | ≥ 32 caracteres (el mismo que en la web)      |
| `MEDIA_STORAGE_DIR`                              | `/home/<usuario>/atlas-storage`               |
| `CRON_TOKEN`                                     | ≥ 32 caracteres (generar)                     |
| `LOG_LEVEL`                                      | `info`                                        |
| `BCCH_API_USER` / `BCCH_API_PASSWORD` (opcional) | credenciales del Banco Central                |

No definas `PORT`: lo asigna Hostinger.

**4. Web App de la web**, con la tabla de arriba. Variables (ver `apps/web/.env.example`); las `NEXT_PUBLIC_*` se incrustan al compilar:

| Variable               | Valor en producción                 |
| ---------------------- | ----------------------------------- |
| `DEPLOY_TARGET`        | `web`                               |
| `NEXT_PUBLIC_API_URL`  | `https://api.atlastravel.cl/api/v1` |
| `NEXT_PUBLIC_SITE_URL` | `https://atlastravel.cl`            |
| `REVALIDATE_SECRET`    | el mismo que en la API              |

**5. Vistas previas de pull requests.** Desactívalas, o dales una base de datos aparte: el build de la API aplica migraciones y no debe correr contra la base de producción desde un PR.

**6. Cron Jobs** del módulo de cruceros: ver [docs/cruceros/cron-cpanel.md](docs/cruceros/cron-cpanel.md).

**7. Primer usuario administrador** (solo la primera vez), por SSH en la carpeta de la build actual de la API, con las mismas `DATABASE_URL` y variables de producción exportadas:

```bash
SEED_ADMIN_EMAIL='admin@atlastravel.cl' SEED_ADMIN_PASSWORD='...' node dist/seed.js
```

**8. Comprobaciones**

- `https://api.atlastravel.cl/api/v1/health` responde `"db": "ok"`.
- `/admin` redirige a `/admin/login`, y el login mantiene la sesión al navegar por el panel (cookie en `atlastravel.cl`).
- Una imagen subida en el panel se sigue viendo después de otro despliegue.

### GitHub

- **Settings › Rules:** `main` exige pull request y que pase el check `verify` del CI.
- **Settings › Environments › production:** opcionalmente, _Required reviewers_ para aprobar cada salida a producción.

---

## Decisiones tomadas

Decisiones que el prompt original dejaba abiertas o que hubo que ajustar:

1. **Nombre y alcance.** El prompt original hablaba de "Tu Destino" (`@tudestino/shared`, `tudestino.cl`). Se usa **Atlas Travel**: `@atlas/*` y `atlastravel.cl` como dominio de ejemplo. Tu Destino se trata como el mayorista. → TODO: confirmar el dominio definitivo.
2. **Front existente.** El front Vite (réplica del Figma) se movió a `legacy/vite-front/` como referencia visual. Sus secciones se migrarán a `apps/web` en las próximas fases.
3. **Tailwind con los tokens de Atlas.** Los colores, fuentes, radios y sombras del Figma están en `@theme` (`apps/web/src/app/globals.css`).
4. **Versiones** (las últimas estables que son compatibles entre sí):
   - **NestJS 11** y no 12. NestJS 12 se distribuye solo como ESM, lo que complica Passenger y Jest. La 11 es CommonJS y sigue recibiendo mantenimiento.
   - **TypeScript 6.0** y no 7. `typescript-eslint`, `ts-jest` y `eslint-config-next` todavía no soportan TS 7.
   - **ESLint 9** y no 10: los plugins de Next aún no declaran soporte para ESLint 10.
   - **Prisma 7.10**: la 8 está en RC. Prisma 7 no usa motor binario en tiempo de ejecución (usa un _driver adapter_), lo que evita problemas de binarios en hosting compartido.
5. **Driver de base de datos.** Se usa `@prisma/adapter-mariadb` (driver `mariadb`), compatible con MySQL 8 y MariaDB. El pool está limitado a 5 conexiones (ajustable con `?connection_limit=`).
6. **El cliente de Prisma generado** se compila con la API (`src/generated`, ignorado en git). En el servidor no hace falta `prisma generate`.
7. **La migración inicial** (`prisma/migrations/20261207000000_init`) se generó con `prisma migrate diff`, sin base de datos, para que `migrate deploy` funcione desde el primer despliegue.
8. **Seed en producción.** Se compila a `dist/seed.js`, así que no requiere `tsx` en el servidor. En desarrollo, `npm run db:seed` usa `prisma/seed.ts`. Si el admin ya existe, el seed no cambia su contraseña.
9. **Seguro por defecto.** `ThrottlerGuard`, `OriginGuard` (CSRF por verificación de Origin), `SessionAuthGuard` y `RolesGuard` se aplican de forma **global**; las rutas públicas se marcan con `@Public()`. Límite general de 100 req/min por IP y uno estricto en login (`@SensitiveRateLimit()`). `trust proxy` está activado para obtener la IP real detrás de Passenger.
10. **Sesiones en base de datos, no JWT.** El documento de requerimientos pide sesiones revocables (RNF-02, HU-SEG-02), así que se reemplazó el esquema JWT + refresh token por una sesión opaca: cookie `atlas_admin_sid` con un token de 256 bits y su hash SHA-256 en la tabla `sessions`. La cookie de clientes (`atlas_sid`) queda reservada para EP-07. Ver `apps/api/src/modules/auth/README.md`.
11. **Secretos 2FA** cifrados con AES-256-GCM (`TwoFactorSecretCipher`). La generación y verificación TOTP con `otplib` queda para el módulo `auth` (TODO).
12. **`/health`.** Siempre responde `status: "ok"` si el proceso vive, con `db: "ok" | "error"` según la base (`SELECT 1`, timeout de 3 s). La conexión inicial a la base no bloquea el arranque: Passenger necesita que la app escuche rápido.
13. **`middleware.ts` → `proxy.ts`.** Next.js 16 renombró la convención y avisa al usar `middleware.ts`. La lógica es la misma que pedía el prompt.
14. **`/_internal/revalidate`.** En App Router las carpetas que empiezan con `_` son privadas y no generan ruta. Por eso la carpeta se llama `%5Finternal` (`_` codificado), y la URL queda `/_internal/revalidate`. El secreto se compara en tiempo constante.
15. **CSP con `'unsafe-inline'`** en scripts y estilos, porque Next.js la necesita sin nonces. TODO: migrar a nonces en `proxy.ts`.
16. **Imágenes.** Se configuró `images.unoptimized: true` (sin CPU del hosting). `sharp` se excluye del paquete de despliegue.
17. **Despliegue en Hostinger con CI/CD.** Dos Web Apps (API y web) conectadas a la rama `production`, que solo mueve `deploy.yml` cuando el CI de `main` pasa. Las dos se despliegan desde la raíz del repositorio: `npm run build` (`scripts/build.mjs`) compila solo la app que indica `DEPLOY_TARGET`, con el `build:hostinger` de cada una, y la API aplica las migraciones en su build. La API vive en `api.atlastravel.cl`, por eso la cookie de sesión usa `COOKIE_DOMAIN=atlastravel.cl` y la web está en `CORS_ORIGINS`. Antes se desplegaba en cPanel con un paquete armado a mano (`build-deploy.mjs`), ya retirado.
18. **Swagger** solo fuera de producción. Helmet aplica su CSP solo en producción, para no romper Swagger UI en desarrollo.
19. **Usuarios desde la consola.** `npm run user:create` crea o restablece usuarios del panel (en el servidor: `node dist/create-user.js`). La contraseña se pide oculta y nunca va como argumento. Por defecto el usuario deberá cambiarla en su primer ingreso (HU-PWD-02; `--no-force-change` lo evita). El admin del seed también.
20. **Política de contraseñas (HU-PWD-04).** Reglas en `@atlas/shared` (`PASSWORD_POLICY`): mínimo 10 caracteres para el equipo interno (8 para clientes), máximo 128, al menos una letra y un número, distinta del correo. La API además rechaza las contraseñas comunes (lista SecLists top 10.000) y es la que valida de verdad.

## TODO principales

- Módulo `auth`: login, refresh con rotación, 2FA y cookies `httpOnly; Secure; SameSite=Lax`.
- Catálogo de permisos `recurso.accion` por rol (seed).
- Migrar a `apps/web` las secciones del front de `legacy/vite-front`.
- Integraciones: motor de reservas `e-agencias`, CRM o newsletter, GA4 o Meta Pixel, WhatsApp y pasarela de pago.
- Dominio y textos definitivos (`TODO(contenido)`).
