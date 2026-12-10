# Módulo `catalogs`

**Responsabilidad:** Catálogos del módulo de cruceros (Épica EP-CRU-01, salvo regiones y eventos): navieras, barcos, cabinas, puertos, aerolíneas, aeropuertos, hoteles, ítems "Incluye / No incluye", plantillas de condiciones y de cancelación, y tarjetas "Lo mejor del viaje".

**Tablas propias:** `cruise_lines`, `ships`, `ship_images`, `cabin_categories`, `ports`, `port_images`, `airlines`, `airports`, `hotels`, `inclusion_items`, `cruise_line_inclusion_defaults`, `condition_templates`, `cancellation_policies`, `cancellation_policy_tiers`, `highlight_cards`

**Depende de (solo vía servicios públicos exportados):** media (`MediaLookupService` para logos y fotos; registra su proveedor de usos en `MediaUsageRegistry`), audit

**Servicio público:** `CatalogUsageRegistry` (D-32). `packages` registra ahí cuántos paquetes usan cada barco, categoría de cabina o política de cancelación; un registro en uso no se elimina (409), solo se desactiva.

**Estado:** parte A del módulo 03 terminada (HU-CRU-01, HU-CRU-02 y HU-CRU-03). Puertos, aerolíneas, aeropuertos, hoteles, ítems, plantillas y tarjetas llegan en la parte B.

**Endpoints** (todos con `catalogs.manage`, salvo los selectores, que también aceptan `packages.create` o `packages.edit`, D-33):

| Método y ruta                                                                                     | Qué hace                                                                            |
| ------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| `GET /api/v1/admin/cruise-lines` y `POST`                                                         | Listado paginado (`search`, `status`) y alta con logo (perfil `logo`)               |
| `GET /api/v1/admin/cruise-lines/options`                                                          | Navieras activas (selector del barco)                                               |
| `GET`, `PUT`, `DELETE /api/v1/admin/cruise-lines/:id` y `PATCH .../:id/active`                    | Ficha, edición, borrado (409 si tiene barcos) y activar/desactivar                  |
| `GET`, `POST /api/v1/admin/cruise-lines/:id/cancellation-policies`; `PUT`, `DELETE .../:policyId` | Políticas por rango de noches con sus tramos (D-34); en uso no se eliminan          |
| `GET /api/v1/admin/ships` y `POST`                                                                | Listado (`search`, `status`, `cruiseLineId`) y alta con galería de 4 a 12 fotos     |
| `GET /api/v1/admin/ships/options`                                                                 | Barcos activos, de naviera activa y con al menos una categoría activa (D-36)        |
| `GET`, `PUT`, `DELETE /api/v1/admin/ships/:id` y `PATCH .../:id/active`                           | Ficha (con el ratio que calcula MySQL), edición con la galería, borrado y activar   |
| `GET`, `POST /api/v1/admin/ships/:id/cabin-categories` y `PUT .../order`                          | Categorías del barco en su orden; alta al final; orden por arrastre (todos los ids) |
| `PUT`, `DELETE .../cabin-categories/:categoryId` y `PATCH .../:categoryId/active`                 | Edición, borrado (409 si tiene tarifas) y activar/desactivar                        |

**Reglas que no ve el DTO** (caso de uso):

- Barco: naviera activa al crearlo o al cambiarla; nombre único en la naviera; descripción en texto plano saneado de hasta 1.500 caracteres visibles (D-38); años hasta el año en curso de Santiago y renovación ≥ construcción; galería sin fotos repetidas, con una sola portada y solo fotos (perfil `photo`).
- `ships.space_ratio` la calcula MySQL: nunca se escribe.
- La galería se reemplaza en la misma transacción que la ficha.

**Datos de desarrollo:** `npm run db:seed:dev` carga regiones, Cyber Day, MSC Cruceros y Virgin Voyages, MSC Meraviglia y Resilient Lady con 4 fotos de relleno y 4 categorías (D-40).
