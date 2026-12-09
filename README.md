# Atlas Travel: sitio público + panel administrador

Sistema de venta de paquetes turísticos y cruceros de **Atlas Travel**, organizado como monolito modular en un solo repositorio:

| Parte                              | Carpeta             | Tecnología                                      | En producción               |
| ---------------------------------- | ------------------- | ----------------------------------------------- | --------------------------- |
| API REST                           | `apps/api`          | NestJS 11 · Prisma 7 · MySQL 8 / MariaDB        | `atlastravel.cl/api/v1/...` |
| Sitio público + panel `/admin`     | `apps/web`          | Next.js 16 (App Router) · React 19 · Tailwind 4 | `atlastravel.cl/`           |
| Contratos compartidos              | `packages/shared`   | Zod 4 · TypeScript                              | (se incluye en ambas)       |
| Front anterior (referencia visual) | `legacy/vite-front` | Vite · React 18                                 | no se despliega             |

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

| Script                                                                       | Qué hace                                                                                             |
| ---------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `npm run dev`                                                                | shared (watch) + API + web en paralelo                                                               |
| `npm run build`                                                              | Compila shared, api y web                                                                            |
| `npm run lint` · `typecheck` · `test`                                        | Ejecuta la tarea en todos los workspaces                                                             |
| `npm run format` · `format:check`                                            | Prettier                                                                                             |
| `npm run db:generate` · `db:migrate` · `db:deploy` · `db:seed` · `db:studio` | Atajos de Prisma (API)                                                                               |
| `npm run build:deploy`                                                       | Compila todo y arma `/deploy/api` y `/deploy/web` para cPanel (`-- --skip-build` reutiliza el build) |

Tests: la API usa **Jest**, con tests unitarios `*.spec.ts` y e2e en `apps/api/test`. La web usa **Vitest** (`*.test.ts`).

## Estructura

```
.
├── apps/
│   ├── api/                      NestJS
│   │   ├── prisma/               schema.prisma · migrations/ · seed.ts
│   │   ├── prisma.config.ts      configuración de Prisma 7 (DATABASE_URL)
│   │   ├── src/
│   │   │   ├── main.ts           entrada (Passenger: dist/main.js)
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
├── scripts/build-deploy.mjs
├── docker-compose.yml  docker/mysql/init.sql
└── .github/workflows/ci.yml
```

---

## Despliegue en cPanel

En el hosting quedan **dos aplicaciones Node.js** ("Setup Node.js App", Phusion Passenger) en el mismo dominio:

| App | Application root (ejemplo) | Application URL      | Startup file         |
| --- | -------------------------- | -------------------- | -------------------- |
| API | `atlas-api`                | `atlastravel.cl/api` | `dist/main.js`       |
| Web | `atlas-web`                | `atlastravel.cl`     | `apps/web/server.js` |

> Las carpetas de las apps deben quedar **fuera de `public_html`**.

### 1. Preparar el paquete (en tu equipo)

Las variables `NEXT_PUBLIC_*` se incrustan al compilar. Antes de compilar, pon en `apps/web/.env.local` los valores de producción:

```bash
NEXT_PUBLIC_API_URL=https://atlastravel.cl/api/v1
NEXT_PUBLIC_SITE_URL=https://atlastravel.cl
```

Luego genera el paquete:

```bash
npm run build:deploy
```

Esto deja:

- `deploy/api`: `dist`, `prisma`, `prisma.config.ts`, `package.json`, `package-lock.json` y `vendor/atlas-shared`.
- `deploy/web`: salida _standalone_ de Next.js con `public` y `.next/static`; incluye su `node_modules` dentro de `apps/web/`.

El script elimina cualquier archivo `.env` de la salida.

### 2. Base de datos (cPanel → MySQL® Databases)

1. Crea la base (`cpusuario_atlas`) y un usuario con una contraseña fuerte.
2. Asigna el usuario a la base con **ALL PRIVILEGES**.
3. Arma la URL de conexión: `mysql://cpusuario_atlas:CLAVE@localhost:3306/cpusuario_atlas?connection_limit=5`. Codifica los caracteres especiales de la clave con `%XX`.

### 3. App de la API

1. En **Setup Node.js App → Create Application**, configura:
   - Node.js 22
   - Application mode `Production`
   - Root `atlas-api`
   - URL `atlastravel.cl/api`
   - Startup file `dist/main.js`
2. Agrega las **Environment variables** de `apps/api/.env.example` con los valores de producción:
   - `NODE_ENV=production`
   - `DATABASE_URL`
   - la clave de cifrado 2FA y los tiempos de sesión
   - `WEB_REVALIDATE_URL=https://atlastravel.cl/_internal/revalidate`
   - `REVALIDATE_SECRET`
   - `CORS_ORIGINS` vacío (mismo dominio)

   No hace falta definir `PORT`.

3. Sube el contenido de `deploy/api` a `~/atlas-api` (File Manager con un .zip, o SFTP/rsync).
4. Por **SSH**, activa el entorno virtual con el comando que muestra cPanel arriba del formulario de la app y ejecuta:
   ```bash
   source /home/USUARIO/nodevenv/atlas-api/22/bin/activate && cd ~/atlas-api
   npm install --omit=dev
   export DATABASE_URL='mysql://...'           # las variables de cPanel no llegan a la sesión SSH
   npx prisma migrate deploy
   SEED_ADMIN_EMAIL='admin@atlastravel.cl' SEED_ADMIN_PASSWORD='...' node dist/seed.js   # solo la primera vez
   ```
5. Pulsa **Restart** en la app.
6. Comprueba que `https://atlastravel.cl/api/v1/health` responde `"db": "ok"`.
   - Si responde 404 y `https://atlastravel.cl/api/api/v1/health` sí funciona, Passenger está entregando la ruta sin el `/api`. En ese caso cambia `API_PREFIX` a `v1` y reinicia la app.

### 4. App de la web

1. Crea la segunda aplicación:
   - Node.js 22
   - `Production`
   - Root `atlas-web`
   - URL `atlastravel.cl`
   - Startup file `apps/web/server.js`
2. Agrega las variables `NODE_ENV=production` y `REVALIDATE_SECRET` (el mismo que en la API).
3. Sube el contenido de `deploy/web` a `~/atlas-web`. **No ejecutes `npm install`**: las dependencias ya vienen en `apps/web/node_modules`.
   - Van ahí y no en la raíz porque el NodeJS Selector de CloudLinux reserva `node_modules` en la raíz de la app.
4. Pulsa **Restart**.
5. Comprueba que `/` carga y que `/admin` redirige a `/admin/login`.

### Actualizaciones

1. Ejecuta `npm run build:deploy` y sube de nuevo la carpeta correspondiente.
2. En la API, si cambiaron las dependencias, ejecuta `npm install --omit=dev`, y después `npx prisma migrate deploy`.
3. Pulsa **Restart**.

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
17. **Despliegue de la web.** Su `node_modules` va en `apps/web/node_modules` por la restricción de CloudLinux. La API se instala en el servidor con `npm install --omit=dev`, y `@atlas/shared` viaja en `vendor/`.
18. **Swagger** solo fuera de producción. Helmet aplica su CSP solo en producción, para no romper Swagger UI en desarrollo.
19. **Usuarios desde la consola.** `npm run user:create` crea o restablece usuarios del panel (en el servidor: `node dist/create-user.js`). La contraseña se pide oculta y nunca va como argumento. Por defecto el usuario deberá cambiarla en su primer ingreso (HU-PWD-02; `--no-force-change` lo evita). El admin del seed también.
20. **Política de contraseñas (HU-PWD-04).** Reglas en `@atlas/shared` (`PASSWORD_POLICY`): mínimo 10 caracteres para el equipo interno (8 para clientes), máximo 128, al menos una letra y un número, distinta del correo. La API además rechaza las contraseñas comunes (lista SecLists top 10.000) y es la que valida de verdad.

## TODO principales

- Módulo `auth`: login, refresh con rotación, 2FA y cookies `httpOnly; Secure; SameSite=Lax`.
- Catálogo de permisos `recurso.accion` por rol (seed).
- Migrar a `apps/web` las secciones del front de `legacy/vite-front`.
- Integraciones: motor de reservas `e-agencias`, CRM o newsletter, GA4 o Meta Pixel, WhatsApp y pasarela de pago.
- Dominio y textos definitivos (`TODO(contenido)`).
