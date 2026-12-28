# Tareas programadas (Cron Jobs de hPanel)

Guía para crear los Cron Jobs del módulo de cruceros en Hostinger (**hPanel › Avanzado › Cron Jobs**).

## Antes de empezar

- En el `.env` de producción de la API debe estar `CRON_TOKEN`, con al menos 32 caracteres. Sin él, la API no arranca.
- En cada comando, reemplaza `<CRON_TOKEN>` por ese mismo valor y `<dominio-api>` por el dominio de la API (`api.atlastravel.cl`).
- Todas las tareas son idempotentes: si una corre dos veces seguidas, la segunda no repite nada.
- Las Web Apps de Hostinger se duermen sin tráfico: la primera llamada del cron la despierta y puede tardar unos segundos más.
- Si el token falta o no coincide, la API responde 401 y `curl -f` hace que el cron registre el error.

## Las tres tareas

| Tarea                | Frecuencia                 | Expresión cron | Qué hace                                                                                                                                                        |
| -------------------- | -------------------------- | -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `sync-exchange-rate` | Cada 30 minutos            | `*/30 * * * *` | Trae el dólar observado y lo guarda (HU-CRU-40).                                                                                                                |
| `expire-packages`    | Cada 15 minutos            | `*/15 * * * *` | Publica los programados, vence salidas pasadas o con la venta cerrada, y apaga los paquetes con la fecha límite cumplida o sin salidas (HU-CRU-30 y HU-CRU-31). |
| `purge-trash`        | Una vez al día, a las 4:00 | `0 4 * * *`    | Borra definitivamente lo que lleva más de `packages.trash_retention_days` días en la papelera (HU-CRU-35).                                                      |

El cron usa la hora del servidor. Si el servidor no está en hora de Chile, ajusta la hora de `purge-trash`; las otras dos no dependen de la hora.

## Comandos

```
curl -fsS -X POST -H "X-Cron-Token: <CRON_TOKEN>" https://<dominio-api>/api/v1/internal/cron/sync-exchange-rate
```

```
curl -fsS -X POST -H "X-Cron-Token: <CRON_TOKEN>" https://<dominio-api>/api/v1/internal/cron/expire-packages
```

```
curl -fsS -X POST -H "X-Cron-Token: <CRON_TOKEN>" https://<dominio-api>/api/v1/internal/cron/purge-trash
```

Para no recibir un correo en cada ejecución, agrega al final de cada comando `> /dev/null`. Los errores igual llegan, porque `curl -fsS` los escribe en la salida de error.

## Cómo verificar que corrieron

Cada ejecución queda en la tabla `audit_logs` con `user_id` vacío. En phpMyAdmin (hPanel › Bases de datos):

```sql
SELECT action, created_at, after
FROM audit_logs
WHERE action IN ('cron.sync-exchange-rate', 'cron.expire-packages', 'cron.purge-trash')
ORDER BY created_at DESC
LIMIT 20;
```

- **`cron.expire-packages`:** debería aparecer cada 15 minutos. En `after` están los contadores (`published`, `notReady`, `departuresExpired`, `expiredByDeadline` y `expiredWithoutDepartures`) y `notReadyTitles`, los programados que no se publicaron porque les falta algo.
- **`cron.purge-trash`:** una vez al día, con cuántos paquetes borró y cuáles.
- **`cron.sync-exchange-rate`:** cada 30 minutos, con el valor obtenido o el error de la fuente.

Cada paquete que la tarea publica o apaga queda además en su historial (Paquetes › Historial) con "Sistema" como origen y su motivo.

También puedes probar una tarea a mano por SSH con el mismo comando: debe responder un JSON con los contadores.
