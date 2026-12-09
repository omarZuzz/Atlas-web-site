# Prompt 03 — Catálogos

En el panel de Claude escribe: `/cruceros 03` Está pensado para dos sprints: parte A (HU-CRU-09, HU-CRU-01, HU-CRU-02, HU-CRU-03) y parte B (HU-CRU-04 a HU-CRU-08). Puedes pegarlo completo y pedir que se detenga al terminar la parte A.

---

Vas a construir los catálogos del módulo de cruceros. Lee `docs/cruceros/CONTEXTO.md`, `docs/cruceros/decisiones.md`, `docs/cruceros/progreso.md` y en `docs/cruceros/historias-de-usuario.md` la **Épica EP-CRU-01 — Catálogos (HU-CRU-01 a HU-CRU-09)**. Usa lo ya construido: `@RequirePermission`, `AuditService.record()`, `MediaPicker`. Presenta tu plan y espera aprobación.

## Patrón común (constrúyelo una vez y reutilízalo)

- Todo en el módulo `catalogs`, salvo regiones y eventos (módulo `destinations`). Para cada catálogo: casos de uso (uno por acción), DTO de validación, mapper, endpoints `GET` (lista paginada con buscador y filtro activo/inactivo), `GET /:id`, `POST`, `PUT /:id`, `PATCH /:id/active`, `DELETE /:id`.
- `DELETE` solo si el registro no está en uso; si lo está, responde 409 con el mensaje "Está en uso en N paquetes; puedes desactivarlo" y la interfaz ofrece desactivar. Para contar el uso en paquetes, `catalogs` no puede consultar las tablas de `packages` ni importarlo (`packages` ya depende de `catalogs`): propón en el plan cómo resolverlo (por ejemplo, un puerto que implementa `packages`, o el error de llave foránea RESTRICT de la base).
- Los inactivos no aparecen en los selectores de registros nuevos, pero los registros existentes que los usan no cambian.
- Pantallas del administrador: listado con búsqueda, formulario en página o panel lateral, confirmaciones y mensajes según las HU.
- Permiso `catalogs.manage` para todo, salvo lo indicado en HU-CRU-07 CA3.

## Parte A

- **HU-CRU-09 Regiones y eventos especiales** (`regions`, `special_events`): slug generado y único; orden por arrastre; eventos con vigencia.
- **HU-CRU-01 Navieras** (`cruise_lines` + sus plantillas): logo obligatorio con perfil `logo`; propinas por noche; desde la ficha de la naviera se gestionan sus políticas de cancelación (`cancellation_policies` con `min_nights`/`max_nights` y sus tramos) y sus ítems habituales (`cruise_line_inclusion_defaults`). La validación de tramos (sin solapes, desde el día 0) es una función pura reutilizable: la usará HU-CRU-22.
- **HU-CRU-02 Barcos** (`ships`, `ship_images`): galería de 4 a 12 fotos reordenable con una sola portada; mensajes con la cantidad que falta; año de renovación ≥ construcción; el ratio `space_ratio` lo calcula MySQL: muéstralo, no lo escribas.
- **HU-CRU-03 Categorías de cabina** (`cabin_categories`): dentro de la ficha del barco; únicas por barco; orden por arrastre.

## Parte B

- **HU-CRU-04 Puertos** (`ports`, `port_images`): 1 a 5 imágenes; selector de país ISO; buscador con sugerencias (normaliza mayúsculas y tildes). Crea el componente `PortPicker` con opción "Crear puerto" en un modal: el módulo 05 lo usará en el itinerario.
- **HU-CRU-05 Aerolíneas y aeropuertos** (`airlines`, `airports`): IATA en mayúsculas, longitud 2 y 3, únicos.
- **HU-CRU-06 Hoteles** (`hotels`).
- **HU-CRU-07 Ítems Incluye / No incluye** (`inclusion_items`): unicidad sin distinguir mayúsculas ni tildes; endpoint de creación rápida usable con `packages.edit` (para el formulario del paquete).
- **HU-CRU-08 Plantillas de condiciones** (`condition_templates`): exactamente una plantilla general activa; una por naviera; editor de texto enriquecido con saneo en servidor. Servicio público del módulo `catalogs` (`templateFor(cruiseLineId)`) que devuelve la de la naviera o la general.

## Datos semilla

Seed **de desarrollo** idempotente, separado del seed base y que no se ejecuta en producción, con los datos de las fichas del cliente: MSC Cruceros y Virgin Voyages; barcos MSC Meraviglia (155.873 tn, 4.100 pax) y Resilient Lady; categorías Interior, Exterior, Balcón y Suite; puertos Miami, Ocean Cay, Barcelona; aerolínea LATAM (LA); aeropuertos SCL y MIA; hotel Doral Inn & Suites Miami Airport West; los ítems de ejemplo de HU-CRU-07; plantilla general de condiciones; regiones Caribe, Mediterráneo y Sudamérica; evento Cyber Day. Las imágenes pueden ser de relleno generadas localmente.

## Pruebas mínimas

Por catálogo: crear, duplicado rechazado (409), borrar en uso rechazado, desactivar oculta del selector. Barco con 3 fotos rechazado con "Faltan 1 foto(s)". Ratio 38 para MSC Meraviglia. Tramos con solape o hueco rechazados. Solo una plantilla general activa.

## Al terminar cada parte

`npm run lint && npm run typecheck && npm run test` en verde; actualiza `docs/cruceros/progreso.md`; resumen y pendientes.
