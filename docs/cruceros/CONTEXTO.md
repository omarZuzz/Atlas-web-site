# Atlas · Contexto del módulo de paquetes de cruceros

Contexto para Claude Code sobre el módulo de cruceros. Se importa desde el `CLAUDE.md` de la raíz. **Las convenciones del `CLAUDE.md` y del `AGENTS.md` de la raíz tienen prioridad**: si algo de este archivo choca con ellas, sigue las del repo y avísame.

## Qué es el proyecto

Atlas es una agencia de viajes. Este repositorio es su plataforma web: un sitio público y un **módulo administrador**. El trabajo actual es el administrador de **paquetes de cruceros**: crear, editar, aprobar, publicar, duplicar y eliminar paquetes, con apagado automático al vencer y precios en USD con su equivalente en CLP.

Documentos fuente (la verdad del proyecto; si el código y estos documentos no coinciden, pregunta antes de decidir):

- `docs/cruceros/historias-de-usuario.md`: 41 historias de usuario (HU-CRU-01 a HU-CRU-53) con criterios de aceptación, campos ligados a columnas y requerimientos no funcionales (RNF-CRU-01 a RNF-CRU-21).
- `docs/cruceros/atlas_modulo_cruceros.sql`: script que crea las 37 tablas del módulo en la base `atlas`. Contiene comentarios por tabla con la HU que cubre.
- `docs/cruceros/prompts/`: un prompt por módulo, en el orden en que se construyen.
- `docs/cruceros/decisiones.md`: decisiones tomadas y pendientes. **Mandan sobre las historias y los prompts.**
- `docs/cruceros/progreso.md`: estado de cada historia.

### Códigos

- Historias `HU-CRU-NN` (se mantiene la numeración original, con huecos), requerimientos no funcionales `RNF-CRU-NN` y épicas `EP-CRU-00` a `EP-CRU-07`.
- Los códigos sin prefijo (`HU-AUT-01`, `HU-SEG-03`, `RNF-02`, `EP-03`…) son del documento de requerimientos general del proyecto, no de este módulo. No los mezcles.

## Stack y decisiones tomadas

| Tema                    | Decisión                                                                                                                                                                                                                                                                                                                  |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Arquitectura            | Monolito modular con npm workspaces: `apps/api` (NestJS), `apps/web` (Next.js, sitio y panel `/admin`) y `packages/shared` (`@atlas/shared`, contratos). La web solo habla con la API por HTTP (`apiClient`).                                                                                                             |
| API                     | NestJS 11 en `apps/api`. Cada módulo tiene las capas `domain/`, `application/` (**un caso de uso por acción**), `infrastructure/` (Prisma) e `interface/` (controllers, DTO, mappers). Guía completa en `AGENTS.md` §2 y §6. Rutas bajo `/api/v1/` (`API_PREFIX`).                                                        |
| Web                     | Next.js 16 con App Router en `apps/web`. Panel bajo `/admin/(panel)/` con rutas en español (`/admin/paquetes`, `/admin/catalogos/navieras`…). Menú en `src/data/navigation.ts`.                                                                                                                                           |
| ORM                     | Prisma 7 sobre MySQL 8 **y MariaDB 10.6+** (driver `@prisma/adapter-mariadb`); esquema y migraciones en `apps/api/prisma`.                                                                                                                                                                                                |
| Autenticación           | Propia, en el módulo `auth`: sesión opaca en la tabla `sessions` (cookie `atlas_admin_sid`), guards globales `ThrottlerGuard` → `OriginGuard` (CSRF) → `SessionAuthGuard` → `RolesGuard`. Usuario actual con `@CurrentUser()`. **El 2FA todavía no está construido** (HU-2FA-02, EP-03). No crees otro sistema de sesión. |
| Roles                   | `ADMIN` (Administrador en las historias), `AGENTE` (Agente / editor) y `VENDEDOR` (permisos del módulo pendientes de definir; mientras tanto, ninguno).                                                                                                                                                                   |
| Hosting                 | cPanel (aplicación Node.js con Passenger) con la base MySQL del mismo hosting. Tareas programadas = Cron Jobs de cPanel.                                                                                                                                                                                                  |
| Zona horaria de negocio | America/Santiago. La base guarda en UTC.                                                                                                                                                                                                                                                                                  |
| Moneda                  | Todo precio se guarda en USD (`Decimal`). El CLP se calcula al mostrar; nunca se guarda por paquete. En pantalla, formato `$1.048 USD` (`formatUsd` de `src/lib/format.ts`).                                                                                                                                              |

## Reparto de tablas entre módulos Nest

Cada módulo es dueño de sus tablas y no consulta las de otro (`AGENTS.md` §2). Si necesita datos de otro módulo, usa el servicio público que ese módulo exporta. Evita dependencias circulares (por ejemplo, `catalogs` no importa `packages`); si hace falta, define un puerto en el módulo que lo necesita y propón la solución en el plan.

| Módulo                     | Tablas propias                                                                                                                                                                                                                                                                                                                                                                                  |
| -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `media` (nuevo)            | `media_files`                                                                                                                                                                                                                                                                                                                                                                                   |
| `catalogs` (nuevo)         | `cruise_lines`, `ships`, `ship_images`, `cabin_categories`, `ports`, `port_images`, `airlines`, `airports`, `hotels`, `inclusion_items`, `cruise_line_inclusion_defaults`, `condition_templates`, `cancellation_policies`, `cancellation_policy_tiers`, `highlight_cards`                                                                                                                       |
| `destinations` (existente) | `regions`, `special_events`                                                                                                                                                                                                                                                                                                                                                                     |
| `packages` (existente)     | `packages` y **todas** sus tablas hijas: `package_badges`, `package_slug_redirects`, `package_revisions`, `package_status_changes`, `package_departures`, `package_fare_variants`, `package_fares`, `package_itinerary_days`, `package_flight_segments`, `package_hotel_stays`, `package_transfers`, `package_inclusions`, `package_highlights`, `package_cancellation_tiers`, `package_extras` |
| `exchange-rates` (nuevo)   | `exchange_rates`                                                                                                                                                                                                                                                                                                                                                                                |
| `settings` (nuevo)         | `system_settings`                                                                                                                                                                                                                                                                                                                                                                               |
| `notifications` (nuevo)    | `notifications`                                                                                                                                                                                                                                                                                                                                                                                 |
| `roles` (existente)        | `permissions`, `role_permissions` (asignación de los permisos del módulo)                                                                                                                                                                                                                                                                                                                       |
| `audit` (existente)        | `audit_logs`                                                                                                                                                                                                                                                                                                                                                                                    |

- Salidas y tarifas viven en `packages` porque guardar un paquete con sus hijos es **una sola transacción** (RNF-CRU-14). Los esqueletos `departures` y `fares` no se usan en este módulo.
- `partners` no toma navieras ni hoteles: esos son catálogos del módulo `catalogs`.
- Al crear o usar un módulo, actualiza su `README.md` (responsabilidad, tablas, dependencias).

## Reglas de trabajo

1. **Explora antes de escribir.** En cada tarea, revisa primero la estructura del repo, el `schema.prisma`, los guards y decoradores de `apps/api/src/shared`, y los componentes del administrador que ya existen. Sigue los patrones que encuentres.
2. **Planifica antes de implementar.** Presenta un plan corto (archivos a crear o cambiar, endpoints, pantallas, pruebas) y espera aprobación antes de escribir código en tareas de más de un archivo.
3. **Una historia a la vez dentro de cada módulo**, en el orden del prompt. Al terminar cada una: `npm run lint && npm run typecheck && npm run test`.
4. **No cambies el esquema de base de datos por tu cuenta.** Si una historia necesita un cambio de tabla o columna, detente y propón la migración con su justificación.
5. **No inventes reglas de negocio ni datos comerciales.** Si una historia es ambigua o choca con otra, pregunta. Las decisiones abiertas están al final de `docs/cruceros/historias-de-usuario.md` y en `docs/cruceros/decisiones.md`.
6. Al terminar trabajo del módulo, actualiza `docs/cruceros/progreso.md` y registra en `docs/cruceros/decisiones.md` toda decisión nueva.

## Base de datos y Prisma

- Las tablas del módulo salen de `docs/cruceros/atlas_modulo_cruceros.sql`. El módulo 01 lo integra al historial de migraciones de Prisma con estos ajustes: sin la línea `USE atlas;`, y los permisos se cargan desde el seed en TypeScript (`apps/api/src/database/run-seed.ts`), no con el `INSERT ... UUID()` del script. Después de eso, **todo cambio de esquema es una migración** (`npm run db:migrate -- --name <descripcion>`); nunca edites una migración ya aplicada.
- El script se probó solo en MySQL 8.0.46. Verifica que funcione en MariaDB 10.6+ (columnas `GENERATED ... STORED`, CHECK y `JSON`, que en MariaDB es `LONGTEXT` con `json_valid`).
- Convenciones de `schema.prisma` (las del repo):
  - Ids `String @id @default(cuid())` (en MySQL ya es `VARCHAR(191)`; no agregues `@db.VarChar(191)`).
  - Modelos en PascalCase y campos en camelCase con `@@map` y `@map` hacia snake_case.
  - `createdAt DateTime @default(now()) @map("created_at")` y `updatedAt DateTime @updatedAt @map("updated_at")` en todas las tablas.
  - Cada bloque bajo un comentario `// ─── Módulo <modulo> ───`.
  - Índices `<tabla>_<columnas>_idx`, únicos `<tabla>_<columnas>_key`, llaves foráneas `<tabla>_<columna>_fkey` (los del script).
- **Columnas calculadas por MySQL** (nunca las escribas; solo léelas): `ships.space_ratio`, `package_fares.total_per_person_usd`, `package_fares.total_cabin_usd`. Prisma no las modela como calculadas: márcalas con `/// Calculada por MySQL: solo lectura` y no las incluyas en `create` ni `update`.
- **Restricciones CHECK**: existen en la base (ocupación 1 a 4, montos ≥ 0, años, fechas, etc.). Prisma no las modela. Valida lo mismo en el DTO o en el caso de uso para dar mensajes claros; la base es la última barrera.
- Si `prisma migrate dev` propone alterar una columna calculada o quitar un CHECK, genera con `--create-only`, elimina esas líneas de la migración y explica por qué.
- Montos: tipo `Decimal` de Prisma. Calcula con `Prisma.Decimal` (o decimal.js). **Nunca uses `number` para dinero.**
- Guardar un paquete con sus hijos se hace en **una transacción** (`prisma.$transaction`) dentro del repositorio de `infrastructure/`.
- `PrismaService` solo se usa en `infrastructure/`.

## Mapa de tablas del módulo

| Área      | Tablas                                                                                                                                                                                                                                                                                                                                                             |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Archivos  | `media_files`                                                                                                                                                                                                                                                                                                                                                      |
| Catálogos | `cruise_lines`, `ships`, `ship_images`, `cabin_categories`, `ports`, `port_images`, `airlines`, `airports`, `hotels`, `inclusion_items`, `cruise_line_inclusion_defaults`, `condition_templates`, `cancellation_policies`, `cancellation_policy_tiers`, `highlight_cards`, `regions`, `special_events`                                                             |
| Paquete   | `packages`, `package_badges`, `package_slug_redirects`, `package_revisions`, `package_status_changes`, `package_departures`, `package_fare_variants`, `package_fares`, `package_itinerary_days`, `package_flight_segments`, `package_hotel_stays`, `package_transfers`, `package_inclusions`, `package_highlights`, `package_cancellation_tiers`, `package_extras` |
| Sistema   | `exchange_rates`, `system_settings`, `notifications`                                                                                                                                                                                                                                                                                                               |

Estados del paquete (`packages.status`): **ver D-17 y D-22 de `decisiones.md`, que mandan sobre el diagrama de la Épica EP-CRU-05.** En pantalla solo hay Publicado (`PUBLISHED`) e Inactivo (`DRAFT` o `EXPIRED`), más la Papelera (`TRASHED`); `PENDING_REVIEW` y `REJECTED` no se usan. **Toda transición pasa por un único punto del módulo `packages`** (`TransitionPackageStatusUseCase`) que valida la transición, guarda `package_status_changes` y registra la auditoría.

## Convenciones de API

- Rutas del administrador bajo `/api/v1/admin/...`; tareas programadas bajo `/api/v1/internal/cron/...`. Cada ruta nueva se agrega a `ApiRoutes` en `@atlas/shared`, junto con el esquema Zod de su respuesta.
- Cada endpoint:
  1. Sesión válida: la da el `SessionAuthGuard` global. Las rutas de cron usan `@Public()` y un guard de token propio.
  2. Permiso: decorador `@RequirePermission('packages.edit')` y un guard global de permisos que lee los permisos de los roles del usuario **en cada petición** (los cambios aplican sin cerrar sesión). Se mantiene `@Roles()` para lo que ya existe (auth); los dos conviven.
  3. Validación de entrada con DTO (`class-validator` + `@ApiProperty`); el `ValidationPipe` global rechaza campos no declarados.
  4. Un caso de uso por endpoint.
  5. Respuesta mapeada con su mapper.
- Claves de permiso del módulo (formato `recurso.accion`): `catalogs.manage`, `packages.view`, `packages.create`, `packages.edit`, `packages.publish`, `packages.trash`, `packages.purge`, `settings.exchange`, `settings.packages`. (D-19: sin `packages.submit` ni `packages.approve`).
- Errores: lanza las `HttpException` de NestJS; el filtro global responde con la forma `ApiError` de `@atlas/shared` (`statusCode`, `error`, `message`, `path`, `timestamp`). Códigos HTTP: 400 validación, 401 sin sesión, 403 sin permiso, 404, 409 conflicto (duplicado o edición concurrente), 422 regla de negocio. Si se necesitan errores por campo para el formulario, ver la decisión pendiente en `decisiones.md`.
- Listados paginados: `?page=1&pageSize=20` con `PaginationQueryDto`; respuesta `{ data, meta: { page, pageSize, totalItems, totalPages } }` (`buildPaginationMeta`).
- Concurrencia: los PUT de paquete envían el `updatedAt` leído; si cambió, responde 409 (RNF-CRU-15).
- Mensajes al usuario en español de Chile, claros y con la cifra concreta ("Faltan 1 foto(s): el mínimo es 4"). En la web, el copy vive en `src/data/`, nunca en el JSX.
- Auditoría: toda mutación se registra con `AuditService.record()` del módulo `audit` (`userId`, `action` tipo `package.fares.update`, `entity`, `entityId`, `before`, `after`, `ip`, `userAgent`). El tipo `AuditData` hoy es plano; el módulo 01 lo amplía para aceptar JSON anidado (listas de tarifas, salidas…).
- Publicar, despublicar o vencer un paquete llama a `WEB_REVALIDATE_URL` para revalidar la ficha pública (ISR con tags `entidad:slug`, `AGENTS.md` §3 y §6).

## Seguridad (resumen de RNF-CRU-01 a RNF-CRU-06)

- Texto enriquecido saneado en el servidor con lista blanca (ej. `sanitize-html`).
- Archivos: tipo real por contenido (ej. `file-type`), tamaño y dimensiones con una librería sin binarios nativos (ej. `image-size`), porque `sharp` está excluido del despliegue en cPanel. SVG saneado. La conversión a WEBP y los tamaños por ancho (RNF-CRU-10) quedan pendientes (ver `decisiones.md`).
- CSRF: ya resuelto por el `OriginGuard` global (verificación de Origin) y cookies `SameSite=Lax`.
- Secretos solo en variables de entorno, validadas en `apps/api/src/config/env.schema.ts` y documentadas en `.env.example` (`DATABASE_URL`, `CRON_TOKEN`, `FX_API_URL`, `MEDIA_STORAGE_DIR`, credenciales de correo y almacenamiento).

## Tareas programadas (cPanel)

- Cada tarea es un endpoint `POST /api/v1/internal/cron/<tarea>` marcado con `@Public()` y protegido con el encabezado `X-Cron-Token` (comparación en tiempo constante).
- Debe ser **idempotente** y registrar su ejecución con `AuditService.record()` (`action` = `cron.<tarea>`).
- Cron Job de ejemplo en cPanel: `curl -fsS -X POST -H "X-Cron-Token: $CRON_TOKEN" https://<dominio>/api/v1/internal/cron/expire-packages`.
- Tareas: `sync-exchange-rate` (cada 30 min), `expire-packages` (cada 15 min; también publica los programados), `expiry-alerts` (cada hora), `purge-trash` (diaria).

## Pruebas y calidad

- API: Jest. Pruebas unitarias de cada caso de uso con repositorios falsos (`*.spec.ts`), y e2e de endpoints con Nest + supertest y repositorios falsos, como `apps/api/test/admin-auth.e2e-spec.ts`. Web: Vitest (`*.test.ts(x)`).
- **Por ahora no hay base de pruebas**: no crees pruebas de integración contra MySQL hasta que se decida (ver `decisiones.md`). Lo que depende de la base (CHECK, columnas calculadas, transacciones) se verifica a mano en la base local de Docker y se anota en `progreso.md`.
- Cada HU: pruebas unitarias de sus reglas y e2e de sus endpoints, incluidos permisos (401 y 403) y validaciones (400 o 422).
- Datos de ejemplo para pruebas (tomados de las fichas del cliente): **MSC Meraviglia – Caribe y Bahamas** (zarpe 2027-01-10, cabina Interior 457 + 342 = 799 por pasajero, 1.598 la cabina; barco 155.873 tn y 4.100 pasajeros = ratio 38) y **Resilient Lady – Miami 2027** (12 salidas, de $949 USD a $1.673 USD).
- Antes de dar algo por terminado: `npm run lint && npm run typecheck && npm run test && npm run build` en verde.
