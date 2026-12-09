# Prompt 07 — Gestión y aprobación

En el panel de Claude escribe: `/cruceros 07` Está pensado para dos sprints: parte A (HU-CRU-24, HU-CRU-25, HU-CRU-26, HU-CRU-29) y parte B (HU-CRU-27, HU-CRU-28, HU-CRU-35, HU-CRU-52, HU-CRU-53, HU-CRU-34).

---

Vas a construir la gestión del ciclo de vida del paquete. Lee `docs/cruceros/CONTEXTO.md`, `docs/cruceros/decisiones.md`, `docs/cruceros/progreso.md` y en `docs/cruceros/historias-de-usuario.md` la **Épica EP-CRU-05 — Gestión y aprobación** (incluido su diagrama de estados), **HU-CRU-34**, **HU-CRU-52** y **HU-CRU-53**. Todo cambio de estado usa el servicio único de estados del módulo 01. Presenta tu plan y espera aprobación.

## Parte A

**HU-CRU-24 Listado y filtros** (`GET /api/v1/admin/packages`)

- Pestañas con contador por estado (Todos excluye TRASHED), filtros combinables (título, naviera, barco, región, evento, vigencia: vigentes / vencen en 7 días / vencidos, creación desde-hasta), columnas de la HU, alerta de vencimiento en 7 días, paginado de 20 y filtros en la URL.
- Usa `min_price_usd` y `next_departure_date` (no recalcules en la consulta). Cumple RNF-CRU-08 (500 ms con 1.000 paquetes): crea un seed de 1.000 paquetes para medirlo y revisa los índices con `EXPLAIN`.

**HU-CRU-29 Enviar, aprobar y rechazar**

- `POST /:id/submit` (`packages.submit`): corre todas las validaciones de envío (`validateItineraryForSubmit`, `validateFlightsForSubmit`, `validateInclusionsForSubmit`, tramos, salidas, fecha límite y datos generales) y devuelve la lista completa de faltantes con el paso de cada uno; el formulario los muestra con enlaces.
- `POST /:id/approve` y `POST /:id/reject` (`packages.approve`), rechazo con motivo obligatorio (máx. 500). Aprobado con `publish_from` futuro queda aprobado y lo publica la tarea del módulo 08.
- Un administrador puede publicar directamente un paquete completo (`POST /:id/publish`).
- Avisos en `notifications` (enviado → administradores; aprobado o rechazado → autor).

**HU-CRU-25 Editar**

- Agente editando un PUBLISHED: los guardados no tocan las tablas del paquete; se guardan como `package_revisions` (PENDING, `payload` con el paquete completo y sus hijos). El formulario trabaja sobre la revisión abierta.
- Aprobar una revisión aplica el `payload` en una transacción (reemplaza hijos) y la marca APPROVED; rechazar la marca REJECTED con comentario. Define y prueba el formato del `payload` (versionado con un campo `schemaVersion`).
- Administrador editando un PUBLISHED: aplica directo.
- Cambio de slug en un publicado crea `package_slug_redirects` (301).

**HU-CRU-26 Duplicar** (`POST /:id/duplicate`)

- Copia completa en una transacción con título "(copia)", slug libre, DRAFT, sin salidas vencidas, sin `sale_deadline_at` ni `publish_from`, reutilizando `media_files`.

## Parte B

- **HU-CRU-27 Despublicar** (`packages.publish`): PUBLISHED → DRAFT con motivo.
- **HU-CRU-28 Papelera**: eliminar con confirmación escribiendo el título → TRASHED; restaurar → DRAFT; vaciar papelera (`packages.purge`) con confirmación irreversible. Deja preparado el punto de control "tiene reservas o cotizaciones" como función que hoy devuelve `false`.
- **HU-CRU-35 Purga automática**: `POST /api/v1/internal/cron/purge-trash`, idempotente, usa `packages.trash_retention_days`; borra hijos y no toca imágenes de catálogos ni de biblioteca; registra en `audit_logs` cuántos y cuáles.
- **HU-CRU-52 Historial**: pestaña Historial del paquete que combina `package_status_changes` y `audit_logs` del paquete, con diff de campos por cambio y "Sistema" cuando corresponda.
- **HU-CRU-53 Avisos**: campana con contador de no leídos, bandeja, marcar como leído al abrir, enlace al paquete, `dedupe_key`.
- **HU-CRU-34 Vista previa**: ruta de la ficha pública con token temporal de 24 h, franja "Vista previa — no publicado", `noindex`, selector de salida que actualiza precio, vuelos y fechas. Si la ficha pública aún no existe, crea una versión mínima que muestre todas las secciones de la tabla "Vista del cliente" del documento.

## Pruebas mínimas

Envío incompleto devuelve todos los faltantes; aprobación registra `approved_by_id` y aviso; rechazo sin motivo → 400; agente editando un publicado no cambia lo que ve el sitio hasta aprobar; duplicado sin salidas vencidas; slug cambiado redirige 301; purga respeta 30 días y es idempotente; vista previa sin token → 404.

## Al terminar cada parte

`npm run lint && npm run typecheck && npm run test` en verde; actualiza `docs/cruceros/progreso.md`; resumen y pendientes.
