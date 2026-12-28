# Módulo `catalogs`

**Responsabilidad:** Catálogos del módulo de cruceros (Épica EP-CRU-01, salvo regiones y eventos): navieras, barcos, cabinas, puertos, ítems "Incluye / No incluye" (con los habituales de cada naviera), la plantilla general de condiciones, las políticas de cancelación y las tarjetas "Lo mejor del viaje". Sin catálogo de aerolíneas, aeropuertos ni hoteles: se escriben a mano en el paquete (D-42, D-43).

**Tablas propias:** `cruise_lines`, `ships`, `ship_images`, `cabin_categories`, `ports`, `port_images`, `airlines`, `airports` y `hotels` (sin uso, D-42 y D-43), `inclusion_items`, `cruise_line_inclusion_defaults`, `condition_templates`, `cancellation_policies`, `cancellation_policy_tiers`, `highlight_cards`

**Depende de (solo vía servicios públicos exportados):** media (`MediaLookupService` para logos y fotos; registra su proveedor de usos en `MediaUsageRegistry`), audit

**Servicios públicos:** `HighlightCardsService` (tarjetas del paquete en su orden y borrado de las que quedan sin uso y no son de la biblioteca). `CatalogLookupService`: lo que `packages` lee de los catálogos (barco y su vista previa, puerto, política de cancelación según las noches, ítems habituales de la naviera y categorías de cabina del barco con su foto; para el sitio público, `shipPreviews` de varios barcos y `portsByIds` con la descripción corta y la primera foto del puerto, D-77). `CatalogUsageRegistry` (D-32): `packages` registra ahí cuántos paquetes usan cada barco, categoría de cabina, política de cancelación, puerto o ítem; un registro en uso no se elimina (409), solo se desactiva. `ConditionTemplatesService.general()` (D-44): el texto de la plantilla general que el paquete nuevo copia. `CatalogImportService` (HU-CRU-54, D-87): busca naviera, barco, puerto, categorías de cabina e ítems por nombre y crea los puertos (sin foto, D-88), las categorías y los ítems que faltan, con los mismos casos de uso del panel.

**Estado:** módulo 03 terminado (partes A y B): HU-CRU-01, 02, 03, 04, 07 y 08. HU-CRU-05 y 06 descartadas (D-42, D-43). Desde el módulo 06 también guarda las tarjetas "Lo mejor del viaje" (`highlight_cards`, HU-CRU-20, D-61).

**Endpoints** (todos con `catalogs.manage`, salvo los selectores, que también aceptan `packages.create` o `packages.edit`, D-33):

| Método y ruta                                                                                         | Qué hace                                                                                                                  |
| ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `GET /api/v1/admin/cruise-lines` y `POST`                                                             | Listado paginado (`search`, `status`) y alta con logo (perfil `logo`)                                                     |
| `GET /api/v1/admin/cruise-lines/options`                                                              | Navieras activas (selector del barco)                                                                                     |
| `GET`, `PUT`, `DELETE /api/v1/admin/cruise-lines/:id` y `PATCH .../:id/active`                        | Ficha, edición, borrado (409 si tiene barcos) y activar/desactivar                                                        |
| `GET`, `POST /api/v1/admin/cruise-lines/:id/cancellation-policies`; `PUT`, `DELETE .../:policyId`     | Políticas por rango de noches con sus tramos (D-34); en uso no se eliminan                                                |
| `GET /api/v1/admin/ships` y `POST`                                                                    | Listado (`search`, `status`, `cruiseLineId`) y alta con galería de 4 a 12 fotos                                           |
| `GET /api/v1/admin/ships/options`                                                                     | Barcos activos, de naviera activa y con al menos una categoría activa (D-36)                                              |
| `GET /api/v1/admin/ships/:id/preview`                                                                 | Vista previa del barco para el formulario del paquete (también para editores de paquetes)                                 |
| `GET`, `PUT`, `DELETE /api/v1/admin/ships/:id` y `PATCH .../:id/active`                               | Ficha (con el ratio que calcula MySQL), edición con la galería, borrado y activar                                         |
| `GET`, `POST /api/v1/admin/ships/:id/cabin-categories` y `PUT .../order`                              | Categorías del barco en su orden; alta al final; orden por arrastre (todos los ids)                                       |
| `PUT`, `DELETE .../cabin-categories/:categoryId` y `PATCH .../:categoryId/active`                     | Edición, borrado (409 si tiene tarifas) y activar/desactivar                                                              |
| `GET /api/v1/admin/ports` y `POST`; `GET`, `PUT`, `DELETE .../:id` y `PATCH .../:id/active`           | Puertos con 1 a 5 fotos; nombre único por país; en uso no se eliminan                                                     |
| `GET /api/v1/admin/ports/options?search=`                                                             | Sugerencias del buscador del itinerario (activos, sin mayúsculas ni tildes)                                               |
| `GET /api/v1/admin/inclusion-items` y `POST`; `GET`, `PUT`, `DELETE .../:id` y `PATCH .../:id/active` | Lista maestra con ícono (D-41) y tipo sugerido; texto único                                                               |
| `GET /api/v1/admin/inclusion-items/options` y `POST .../quick`                                        | Ítems activos y alta rápida desde el paquete, que devuelve el existente (D-45)                                            |
| `GET`, `PUT /api/v1/admin/cruise-lines/:id/inclusions`                                                | Ítems habituales de la naviera en su orden (GET también para editores de paquetes)                                        |
| `GET`, `PUT /api/v1/admin/condition-template`                                                         | La plantilla general (D-44); `data: null` si no existe; GET también para editores de paquetes                             |
| `GET /api/v1/admin/highlight-cards?search=`, `GET .../:id`, `POST` y `PUT .../:id`                    | Tarjetas "Lo mejor del viaje": búsqueda en la biblioteca, ficha, alta y edición (también para editores de paquetes, D-61) |

**Reglas que no ve el DTO** (caso de uso):

- Barco: naviera activa al crearlo o al cambiarla; nombre único en la naviera; descripción en texto plano saneado de hasta 1.500 caracteres visibles (D-38); años hasta el año en curso de Santiago y renovación ≥ construcción; galería sin fotos repetidas, con una sola portada y solo fotos (perfil `photo`).
- `ships.space_ratio` la calcula MySQL: nunca se escribe. Queda nulo en los barcos fluviales sin tonelaje (D-86).
- La galería se reemplaza en la misma transacción que la ficha (también en puertos).
- Ítems habituales de la naviera: sin repetidos (400); los ítems deben existir (422) y no se agrega uno inactivo (422), aunque se conserva el que ya estaba.
- Plantilla general: texto plano saneado, no vacío y de hasta 10.000 caracteres; guardar sin cambios no audita.

**Datos de desarrollo:** `npm run db:seed:dev` carga regiones, Cyber Day, MSC Cruceros y Virgin Voyages, MSC Meraviglia y Resilient Lady con 4 fotos de relleno y 4 categorías, los puertos Miami, Ocean Cay y Barcelona, los 8 ítems de ejemplo de HU-CRU-07 y una plantilla general con los temas del criterio 1 marcada `TODO(contenido)` (D-40).
