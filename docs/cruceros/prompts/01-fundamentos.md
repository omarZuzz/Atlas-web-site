# Prompt 01 — Fundamentos: base de datos en Prisma, archivos, permisos y auditoría

En el panel de Claude escribe: `/cruceros 01`

---

Vas a construir los fundamentos del módulo administrador de paquetes de cruceros de Atlas. Lee primero `docs/cruceros/CONTEXTO.md` y `docs/cruceros/decisiones.md` completos, luego en `docs/cruceros/historias-de-usuario.md` las secciones "Requerimientos no funcionales" y "Épica EP-CRU-00 — Transversal", y revisa `docs/cruceros/atlas_modulo_cruceros.sql`.

## Antes de escribir código

1. Explora el repositorio y resume en pocas líneas lo que vas a reutilizar: `apps/api/prisma` (`schema.prisma`, migraciones), `prisma.config.ts`, los guards y decoradores de `apps/api/src/shared`, `AuditService` del módulo `audit`, el seed (`apps/api/src/database/run-seed.ts`), las e2e de `apps/api/test` y el layout del panel en `apps/web/src/app/admin/(panel)`.
2. Pregúntame si ya ejecuté `docs/cruceros/atlas_modulo_cruceros.sql` en la base local. Según la respuesta, sigue el camino A o B de la tarea 1.
3. Presenta tu plan y espera mi aprobación.

## Tarea 1 — Integrar el esquema del módulo a Prisma

Objetivo: que las 37 tablas nuevas queden en `schema.prisma` y en el historial de migraciones, sin perder las CHECK ni las columnas calculadas, y que funcionen en MySQL 8 y MariaDB 10.6+.

- Prepara el SQL de la migración a partir del script: sin `USE atlas;` y sin los `INSERT` de `permissions` (los permisos se cargan desde el seed, tarea 2). Los `INSERT IGNORE` de `system_settings` pueden quedarse en la migración o pasar al seed; propónmelo en el plan.
- Camino A (el script ya se ejecutó en la base): crea `apps/api/prisma/migrations/<timestamp>_modulo_cruceros/migration.sql` y márcala aplicada con `npx prisma migrate resolve --applied <nombre>`.
- Camino B (aún no se ejecutó): crea la misma migración y aplícala con `npx prisma migrate deploy`.
- En ambos: ejecuta `npx prisma db pull` en una rama y reescribe los modelos nuevos con las convenciones de `schema.prisma` descritas en `docs/cruceros/CONTEXTO.md` (cada bloque bajo `// ─── Módulo <modulo> ───`, según el reparto de tablas). No cambies los modelos existentes de autenticación salvo para agregar las relaciones inversas hacia `User`.
- Marca con `/// Calculada por MySQL: solo lectura` las columnas `space_ratio`, `total_per_person_usd` y `total_cabin_usd`.
- Verifica: `npx prisma validate`, `npx prisma generate` y `npx prisma migrate dev --create-only --name verificacion`, que no debe proponer cambios (si propone tocar columnas calculadas o CHECK, explícamelo y descarta esa migración).
- Si tienes MariaDB a mano (o en Docker), aplica la migración también ahí y anota el resultado en `progreso.md`.
- Crea los módulos Nest vacíos del reparto (`media`, `catalogs`, `exchange-rates`, `settings`, `notifications`) con sus cuatro capas y su `README.md`, y actualiza los README de `packages`, `destinations`, `roles`, `departures` y `fares` con sus tablas.

## Tarea 2 — HU-CRU-51 Permisos del módulo

- Decorador `@RequirePermission(...claves)` en `apps/api/src/shared/decorators` y un `PermissionsGuard` global, después del `RolesGuard`. El guard lee los permisos de los roles del usuario en cada petición, a través del servicio público que exporte el módulo `roles` (no consultes sus tablas desde otro módulo). Sin permiso responde 403 con el `ApiError` del repo. `@Roles()` se mantiene tal cual: los dos mecanismos conviven.
- Las claves de permiso van en `@atlas/shared` (constante tipada) para que la web y la API usen las mismas.
- Exponer los permisos del usuario en `GET /admin/auth/me` (o en un endpoint nuevo; propónmelo) y una utilidad en la web para ocultar acciones sin permiso. La web solo oculta: el permiso lo valida siempre la API.
- Seed idempotente en `run-seed.ts` que cree las 11 claves y las asigne según la tabla de HU-CRU-51: `ADMIN` todas, `AGENTE` las de su columna, `VENDEDOR` ninguna por ahora.
- Los cambios de permisos se aplican en la siguiente petición, sin cerrar sesión, y quedan en la auditoría (CA4).

## Tarea 3 — HU-CRU-52 (base) Auditoría

- Reutiliza `AuditService.record()`. Amplía el tipo `AuditData` para aceptar JSON anidado (listas y objetos), sin permitir contraseñas, tokens ni cookies.
- Agrega al módulo `audit` una consulta por entidad (`entity`, `entityId`), paginada, para la pestaña Historial del módulo 07 (y que servirá para HU-SEG-03).
- Utilidad pura que calcula el diff de campos cambiados entre `before` y `after`.
- En el módulo `packages`, el punto único de transición de estado (`TransitionPackageStatusUseCase` o un servicio de dominio equivalente) con la tabla de transiciones permitidas del diagrama de la Épica EP-CRU-05. Escribe `package_status_changes` y registra la auditoría. Por ahora solo con pruebas unitarias y repositorio falso; las pantallas llegan en módulos siguientes.

## Tarea 4 — HU-CRU-50 Archivos (módulo `media`)

- Puerto `StorageAdapter` en `domain/` (`put`, `delete`, `url`) con su token. Implementación inicial en disco local en `infrastructure/` (carpeta configurable con `MEDIA_STORAGE_DIR`, fuera de lo público, servida por una ruta que valida existencia). Deja preparada la opción S3/R2 sin implementarla (decisión abierta).
- `POST /api/v1/admin/media` con perfiles de uso: `logo` (SVG/PNG/WEBP, 2 MB), `photo` (JPG/PNG/WEBP, 8 MB), `map` (JPG/PNG/WEBP/SVG, 8 MB), `square` (mín. 400 × 400, cuadrada), `pdf` (10 MB).
- Tipo real por contenido (`file-type`), dimensiones con una librería sin binarios nativos (`image-size`; **no uses `sharp`**, está excluido del despliegue), saneo de SVG y registro en `media_files`. No conviertas a WEBP: queda pendiente.
- `GET /api/v1/admin/media` con buscador y paginado; `DELETE` bloqueado si el archivo se usa (409 indicando dónde). Resuelve el "dónde se usa" sin que `media` consulte tablas de otros módulos (por ejemplo, con un puerto que implementen los módulos dueños); propónmelo en el plan.
- Componente `MediaPicker` en la web (subir o elegir de la biblioteca), con miniatura, texto alternativo y errores claros. Copy en `src/data/`.
- Agrega `MEDIA_STORAGE_DIR` a `env.schema.ts` y `.env.example`.

## Pruebas mínimas

Unitarias con repositorios falsos y e2e con supertest y repositorios falsos (como `admin-auth.e2e-spec.ts`). **No crees pruebas contra una base de pruebas** (decisión pendiente).

- Permisos: un agente recibe 403 en un endpoint con `catalogs.manage`; sin sesión, 401; quitar un permiso del rol se aplica en la siguiente petición.
- Archivos: un `.jpg` que en realidad es PDF se rechaza; un SVG con `<script>` se guarda sin el script; un archivo en uso no se borra.
- Estados: la transición válida DRAFT → PENDING_REVIEW se registra; DRAFT → EXPIRED se rechaza.

## Fuera de alcance

Pantallas de catálogos y de paquetes; tareas programadas.

## Al terminar

`npm run lint && npm run typecheck && npm run test && npm run build` en verde. Actualiza `docs/cruceros/progreso.md`, `docs/cruceros/decisiones.md` y `.env.example`. Dame un resumen de lo hecho y de lo que necesito decidir.
