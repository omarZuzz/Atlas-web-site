# Módulo `packages`

**Responsabilidad:** Paquetes de cruceros: ficha, salidas, tarifas, itinerarios, contenido comercial, estado (Publicado / Inactivo / Papelera, D-17) y revalidación ISR de la web al publicar, despublicar o vencer.

**Tablas propias:** `packages` y todas sus tablas hijas: `package_badges`, `package_slug_redirects`, `package_revisions`, `package_status_changes`, `package_departures`, `package_fare_variants`, `package_fares`, `package_itinerary_days`, `package_flight_segments`, `package_hotel_stays`, `package_transfers`, `package_inclusions`, `package_highlights`, `package_cancellation_tiers`, `package_extras`. Salidas y tarifas viven aquí porque guardar un paquete con sus hijos es una sola transacción (RNF-CRU-14).

**Depende de (solo vía servicios públicos exportados):** catalogs, destinations, media, audit

**Estado:** base del módulo 01: `TransitionPackageStatusUseCase` (punto único de cambio de estado, D-17 y D-22, acción auditada `package.status.update`), revalidación de la web (`HttpWebRevalidator`) y proveedor de usos de archivos para `media`. Desde el módulo 03 registra también sus proveedores de usos en `DestinationUsageRegistry` (regiones y eventos) y `CatalogUsageRegistry` (barcos, categorías de cabina, políticas, puertos e ítems "Incluye / No incluye"), consultando solo sus tablas (D-32). Al crear un paquete usará `ConditionTemplatesService` de `catalogs` para copiar la plantilla general (D-44). El resto llega en los módulos 04 a 08.
Sigue la guía "Crear un módulo nuevo" de `AGENTS.md` y usa `health` como referencia.
