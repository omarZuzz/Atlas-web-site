# Prompt 02 — Tipo de cambio USD → CLP

En el panel de Claude escribe: `/cruceros 02`

---

Vas a construir el tipo de cambio del módulo de cruceros. Lee `docs/cruceros/CONTEXTO.md`, `docs/cruceros/decisiones.md`, `docs/cruceros/progreso.md` y en `docs/cruceros/historias-de-usuario.md` las historias **HU-CRU-40, HU-CRU-41 y HU-CRU-14**. Tablas: `exchange_rates` y `system_settings` (claves `fx.*` cargadas por el script). Presenta tu plan y espera aprobación.

## HU-CRU-40 Sincronizar el dólar

- En el módulo `exchange-rates`: caso de uso de sincronización con un puerto por fuente (adaptador en `infrastructure/`); implementa `mindicador.cl` (dólar observado). La URL va en `FX_API_URL`.
- Endpoint `POST /api/v1/internal/cron/sync-exchange-rate` con `@Public()` y un guard de `X-Cron-Token` reutilizable por todas las tareas (agrega `CRON_TOKEN` y `FX_API_URL` a `env.schema.ts` y `.env.example`). Guarda cada intento en `exchange_rates`: válido (`rate`, `observed_at`, `fetched_at`, `source`) o inválido (`is_valid` = 0, `error_message`, `raw_payload`).
- Valida el valor: numérico y entre 500 y 2.000; si no, es inválido.
- Servicio público `ExchangeRatesService.current()` (exportado por el módulo) que devuelve el último valor válido con su fecha (o el manual, ver HU-CRU-41); cachea en memoria 5 minutos. El sitio nunca llama a la fuente en una visita.
- Si el último válido tiene más de `fx.stale_alert_hours` horas, crea un aviso `FX_STALE` para cada administrador con el servicio público del módulo `notifications` (y los administradores, con el servicio público de `users`), uno por día (`dedupe_key` = `<userId>:FX_STALE:<yyyy-mm-dd>`).
- Pantalla de historial (últimos 90 días) para quien tenga `settings.exchange`.

## HU-CRU-41 Configurar el cálculo en CLP

- Pantalla de configuración (permiso `settings.exchange`): margen 0 a 10 %, redondeo (NONE, THOUSAND, TEN_THOUSAND) y valor manual opcional, guardados con el servicio público del módulo `settings` (`system_settings`, con `updated_by_id`) y registrados con `AuditService.record()`.
- Función pura `toClp(usd, { rate, spreadPct, rounding })` con decimales exactos, en `@atlas/shared` para que la API y la web calculen igual, con redondeo hacia arriba (decisión pendiente de confirmar: déjalo en una sola constante fácil de cambiar).
- Caso de prueba obligatorio: USD 799, dólar 950, margen 2 %, redondeo a mil → 775.000.
- Si hay valor manual activo, el panel muestra "Valor manual" de forma visible.

## HU-CRU-14 Moneda y conversión

- Componente `Money` para el administrador (con `formatUsd` y un `formatClp` nuevo en `src/lib/format.ts`): muestra USD y a su lado el CLP en gris con "Tipo de cambio de referencia al dd/mm hh:mm" (hora de America/Santiago).
- Si no hay tipo de cambio válido, muestra solo USD (nunca "CLP 0").
- Deja lista una utilidad para el sitio público que permita alternar USD/CLP sin recargar.

## Pruebas mínimas

Cálculo de `toClp` con los tres redondeos; fuente que falla mantiene el último válido; valor fuera de rango se guarda como inválido; aviso FX_STALE no se duplica en el mismo día; endpoint cron sin token responde 401.

## Al terminar

`npm run lint && npm run typecheck && npm run test` en verde. Actualiza `docs/cruceros/progreso.md` y dime qué Cron Job debo crear en cPanel (comando exacto y frecuencia).
