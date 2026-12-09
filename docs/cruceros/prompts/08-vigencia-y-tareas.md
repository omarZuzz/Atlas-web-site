# Prompt 08 — Vigencia y tareas programadas

En el panel de Claude escribe: `/cruceros 08`

---

Vas a construir la vigencia y el apagado automático de paquetes. Lee `docs/cruceros/CONTEXTO.md`, `docs/cruceros/decisiones.md`, `docs/cruceros/progreso.md` y en `docs/cruceros/historias-de-usuario.md` la **Épica EP-CRU-06 — Vigencia y apagado automático (HU-CRU-30 a HU-CRU-33)**. Usa el servicio de estados, `packagePricing.recalculate` y `notifications`. Presenta tu plan y espera aprobación.

## HU-CRU-30 Fecha límite (paso 8 del formulario)

- `sale_deadline_at` y `publish_from` con selector de fecha y hora en America/Santiago; se guardan en UTC.
- Sugerencia: `packages.default_deadline_days` antes de la primera salida, a las 23:59 de Santiago (`packages.default_deadline_time`).
- Aviso y propuesta si la fecha límite es posterior a la última salida activa.
- Calcula `sale_closes_at` de cada salida si `departures.sale_close_days_before` tiene valor (hoy es null: decisión abierta).

## HU-CRU-31 Apagado automático

- `POST /api/v1/internal/cron/expire-packages` (cada 15 minutos), idempotente, en este orden y en transacciones cortas:
  1. Publicar los aprobados cuyo `publish_from` llegó.
  2. Salidas ACTIVE con zarpe pasado o `sale_closes_at` cumplido → EXPIRED (`expired_at`), y `packagePricing.recalculate` del paquete.
  3. Paquetes PUBLISHED con `sale_deadline_at` cumplida → EXPIRED con `DEADLINE_REACHED`.
  4. Paquetes PUBLISHED sin salidas ACTIVE → EXPIRED con `NO_ACTIVE_DEPARTURES`.
- Cada cambio pasa por el servicio de estados con `triggered_by` = SYSTEM y motivo.
- Comprobación también al cargar la ficha pública (función `isPubliclyVisible(pkg, now)` compartida con la tarea).
- Ficha de un vencido: mensaje "Este paquete ya no está disponible", similares por región o naviera, respuesta HTTP 410. Excluye vencidos del listado público, buscador, home, landings de evento y sitemap.
- Usa un reloj inyectable (`now`) para poder probar sin esperar.

## HU-CRU-32 Avisos de vencimiento

- `POST /api/v1/internal/cron/expiry-alerts` (cada hora): para cada PUBLISHED que vence en `packages.expiry_alert_days` (7 y 1), un aviso por administrador con `dedupe_key` = `<userId>:<packageId>:EXPIRY_7D|EXPIRY_1D`; correo opcional con `emailed_at` (deja el envío detrás de una interfaz `Mailer`; la implementación SMTP depende de una decisión abierta).
- El aviso tiene acciones "Extender fecha" (abre el paso 8) y "Duplicar con nuevas fechas" (usa HU-CRU-26).

## HU-CRU-33 Reactivar

- En un EXPIRED, guardar fecha límite futura y al menos una salida ACTIVE futura lo pasa a PUBLISHED (administrador) o PENDING_REVIEW (agente); sin salidas, pide agregar una.

## Entrega para cPanel

Documenta en `docs/cruceros/cron-cpanel.md` los cuatro Cron Jobs (sync-exchange-rate, expire-packages, expiry-alerts, purge-trash) con comando `curl` exacto, frecuencia en sintaxis de cron y cómo verificar en `audit_logs` que corrieron.

## Pruebas mínimas

Con reloj simulado: paquete con fecha límite cumplida → EXPIRED con motivo; salida pasada → EXPIRED y precio desde recalculado; paquete sin salidas activas → EXPIRED aunque la fecha límite no haya llegado; correr dos veces no duplica `package_status_changes` ni avisos; programado se publica al llegar `publish_from`; vencido responde 410; reactivación según rol.

## Al terminar

`npm run lint && npm run typecheck && npm run test` en verde; actualiza `docs/cruceros/progreso.md` y dame la lista final de HU terminadas, pendientes y decisiones abiertas del módulo completo.
