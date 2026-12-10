# Módulo `departures`

**Responsabilidad:** Salidas programadas de cada paquete: fechas, cupos y bloqueos confirmados con el mayorista.

**Tablas propias:** ninguna por ahora. Las salidas del módulo de cruceros viven en `packages` (`package_departures`, D-04).

**Depende de (solo vía servicios públicos exportados):** packages, audit

**Estado:** esqueleto. Solo existen las carpetas de las cuatro capas y `departures.module.ts`.
Sigue la guía "Crear un módulo nuevo" de `AGENTS.md` y usa `health` como referencia.
