# Módulo `exchange-rates`

**Responsabilidad:** Tipo de cambio USD → CLP: sincronización periódica del dólar, configuración del cálculo en pesos y valor vigente para mostrar precios en CLP (HU-CRU-40, HU-CRU-41, HU-CRU-14).

**Tablas propias:** `exchange_rates` (cada intento de sincronización, válido o no).

**Depende de (solo vía servicios públicos exportados):**

- `settings` (`SystemSettingsService`): claves `fx.*` (margen, redondeo, valor manual, minutos entre consultas, horas para el aviso).
- `notifications` (`NotificationsService`): aviso FX_STALE.
- `users` (`UserAccountsService.findActiveIdsByRole`): a quién avisar.
- `audit` (`AuditService`): `cron.sync-exchange-rate` y `settings.exchange.update`.
- `shared/web-revalidation`: revalida el tag `exchange-rate` del sitio.

**Servicio público:** `ExchangeRatesService.current()` (valor vigente con margen y redondeo; el manual gana; caché de 5 minutos) e `invalidate()`.

**Endpoints:**

| Método y ruta                                   | Acceso              | Historia  |
| ----------------------------------------------- | ------------------- | --------- |
| `POST /api/v1/internal/cron/sync-exchange-rate` | `X-Cron-Token`      | HU-CRU-40 |
| `GET /api/v1/admin/exchange-rates/history`      | `settings.exchange` | HU-CRU-40 |
| `GET` y `PUT /api/v1/admin/settings/exchange`   | `settings.exchange` | HU-CRU-41 |
| `GET /api/v1/exchange-rate/current`             | Público             | HU-CRU-14 |

**Fuente (D-27):** Banco Central de Chile si hay `BCCH_API_USER` y `BCCH_API_PASSWORD`; si no, mindicador.cl (`FX_API_URL`).
