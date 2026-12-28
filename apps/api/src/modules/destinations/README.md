# Módulo `destinations`

**Responsabilidad:** Regiones de destino y eventos especiales del módulo de cruceros (HU-CRU-09). Más adelante, los destinos del sitio (país, ciudad, colecciones del mega menú).

**Tablas propias:** `regions`, `special_events`

**Depende de (solo vía servicios públicos exportados):** audit

**Servicios públicos:** `DestinationLookupService` (región y evento especial del paquete, con si se pueden elegir; para el sitio público, `regionBySlug` y `publicRegions` con nombre, slug y orden, D-77) y `DestinationUsageRegistry`. `packages` registra ahí cuántos paquetes usan cada región o evento; así una región o un evento en uso no se elimina (409) sin que este módulo consulte tablas ajenas.

**Endpoints** (todos con `catalogs.manage`, salvo los selectores, que también aceptan `packages.create` o `packages.edit`):

| Método y ruta                                                                              | Qué hace                                                          |
| ------------------------------------------------------------------------------------------ | ----------------------------------------------------------------- |
| `GET /api/v1/admin/regions`                                                                | Listado paginado con `search` y `status`                          |
| `GET /api/v1/admin/regions/options`                                                        | Regiones activas, en su orden (selector del paquete)              |
| `PUT /api/v1/admin/regions/order`                                                          | Orden por arrastre: todos los ids                                 |
| `GET`, `PUT`, `DELETE /api/v1/admin/regions/:id` y `PATCH .../:id/active`                  | Ficha, edición, borrado (409 si está en uso) y activar/desactivar |
| `GET /api/v1/admin/special-events` y `/options`                                            | Listado y eventos activos no vencidos                             |
| `POST`, `GET`, `PUT`, `DELETE /api/v1/admin/special-events[/:id]` y `PATCH .../:id/active` | Igual que las regiones                                            |

La vigencia de los eventos se recibe y entrega como fechas de Santiago (`AAAA-MM-DD`, ambos días incluidos) y se guarda en UTC.
