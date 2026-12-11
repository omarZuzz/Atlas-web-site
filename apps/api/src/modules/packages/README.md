# Módulo `packages`

**Responsabilidad:** Paquetes de cruceros: ficha, salidas, tarifas, itinerarios, contenido comercial, estado (Publicado / Inactivo / Papelera, D-17) y revalidación ISR de la web al publicar, despublicar o vencer.

**Tablas propias:** `packages` y todas sus tablas hijas: `package_badges`, `package_slug_redirects`, `package_revisions`, `package_status_changes`, `package_departures`, `package_fare_variants`, `package_fares`, `package_itinerary_days`, `package_flight_segments`, `package_hotel_stays`, `package_transfers`, `package_inclusions`, `package_highlights`, `package_cancellation_tiers`, `package_extras`. Salidas y tarifas viven aquí porque guardar un paquete con sus hijos es una sola transacción (RNF-CRU-14).

**Depende de (solo vía servicios públicos exportados):** catalogs, destinations, media, audit

**Estado:** base del módulo 01: `TransitionPackageStatusUseCase` (punto único de cambio de estado, D-17 y D-22, acción auditada `package.status.update`), revalidación de la web (`HttpWebRevalidator`) y proveedor de usos de archivos para `media`. Desde el módulo 03 registra sus proveedores de usos en `DestinationUsageRegistry` y `CatalogUsageRegistry` (D-32). Módulo 04: pasos 1 y 2 del formulario (HU-CRU-10 a HU-CRU-13). Los pasos 3 a 8 llegan en los módulos 05 a 08.

Lee los catálogos con `CatalogLookupService`, `ConditionTemplatesService` y `HighlightCardsService` (catalogs), `DestinationLookupService` (destinations) y `MediaLookupService` (media); nunca sus tablas.

**Servicio público:** `PackagePricingService.recalculate(packageId)` (HU-CRU-12 · criterio 4): precio desde de cada salida con tarifas, `min_price_usd` y `next_departure_date` (D-49, D-54). Guardar salidas o tarifas ya lo aplica dentro de su transacción; el servicio es para las tareas programadas.

**Endpoints** (cada PUT recibe el `updatedAt` leído y responde 409 si cambió, RNF-CRU-15):

| Método y ruta                                                                        | Permiso                                              | Qué hace                                                                                                                  |
| ------------------------------------------------------------------------------------ | ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `GET /api/v1/admin/packages`                                                         | `packages.view`, `packages.create` o `packages.edit` | Listado simple, sin la papelera (el listado con filtros llega en el módulo 07)                                            |
| `GET /api/v1/admin/packages/slug-check`                                              | `packages.create` o `packages.edit`                  | Si el slug está libre y, si no, el siguiente libre (`-2`, `-3`…)                                                          |
| `POST /api/v1/admin/packages`                                                        | `packages.create`                                    | Borrador con barco, título, región, puerto y noches (D-47); copia propinas, plantilla, tramos e ítems                     |
| `GET /api/v1/admin/packages/:id`                                                     | `packages.view`, `packages.create` o `packages.edit` | El paquete con sus salidas, tarifas, variantes y las categorías del barco                                                 |
| `PUT /api/v1/admin/packages/:id/general`                                             | `packages.edit`                                      | Paso 1 (`package.general.update`)                                                                                         |
| `PUT /api/v1/admin/packages/:id/departures`                                          | `packages.edit`                                      | Paso 2: modalidad y salidas, reemplazo completo (`package.departures.update`, D-51, D-53)                                 |
| `PUT /api/v1/admin/packages/:id/fares`                                               | `packages.edit`                                      | Paso 2: tarifas y variantes, reemplazo completo (`package.fares.update`, D-53)                                            |
| `PUT /api/v1/admin/packages/:id/itinerary`                                           | `packages.edit`                                      | Paso 3: días del itinerario, reemplazo completo; fija la duración salvo que sea manual (`package.itinerary.update`, D-57) |
| `PUT /api/v1/admin/packages/:id/travel`                                              | `packages.edit`                                      | Paso 4: vuelos, hoteles y traslados escritos a mano (`package.travel.update`, D-56)                                       |
| `PUT /api/v1/admin/packages/:id/route`                                               | `packages.edit`                                      | Paso 6: mapa de la ruta y versión móvil (`package.route.update`)                                                          |
| `GET /api/v1/admin/packages/:id/cruise-line-defaults`                                | `packages.edit`                                      | Pasos 5 y 7: ítems habituales, política de cancelación según las noches y propinas de la naviera (solo lectura)           |
| `PUT /api/v1/admin/packages/:id/inclusions`                                          | `packages.edit`                                      | Paso 5: Incluye / No incluye, sin mínimo ni máximo (`package.inclusions.update`, D-60)                                    |
| `PUT /api/v1/admin/packages/:id/highlights`                                          | `packages.edit`                                      | Paso 6: hasta 10 tarjetas en orden; borra las tarjetas sin biblioteca que se quitan (`package.highlights.update`, D-61)   |
| `PUT /api/v1/admin/packages/:id/terms`                                               | `packages.edit`                                      | Paso 7: condiciones, tramos de cancelación, propinas y adicionales (`package.terms.update`, D-62)                         |
| Sigue la guía "Crear un módulo nuevo" de `AGENTS.md` y usa `health` como referencia. |
