# Módulo `catalogs`

**Responsabilidad:** Catálogos del módulo de cruceros (Épica EP-CRU-01, salvo regiones y eventos): navieras, barcos, cabinas, puertos, aerolíneas, aeropuertos, hoteles, ítems "Incluye / No incluye", plantillas de condiciones y de cancelación, y tarjetas "Lo mejor del viaje".

**Tablas propias:** `cruise_lines`, `ships`, `ship_images`, `cabin_categories`, `ports`, `port_images`, `airlines`, `airports`, `hotels`, `inclusion_items`, `cruise_line_inclusion_defaults`, `condition_templates`, `cancellation_policies`, `cancellation_policy_tiers`, `highlight_cards`

**Depende de (solo vía servicios públicos exportados):** media, audit

**Estado:** esqueleto con el proveedor de usos de archivos para `media` (logos, galerías, cabinas, hoteles y tarjetas). Las pantallas y endpoints llegan en el módulo 03 de `docs/cruceros/prompts/`.
