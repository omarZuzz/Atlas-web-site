# Prompt 06 — Contenido comercial

En el panel de Claude escribe: `/cruceros 06`

---

Vas a construir los pasos 5, 6 (tarjetas) y 7 del formulario del paquete. Lee `docs/cruceros/CONTEXTO.md`, `docs/cruceros/decisiones.md`, `docs/cruceros/progreso.md` y en `docs/cruceros/historias-de-usuario.md` la **Épica EP-CRU-04 — Contenido comercial (HU-CRU-19 a HU-CRU-23)**. Presenta tu plan y espera aprobación.

## HU-CRU-19 Incluye / No incluye (paso 5) · `package_inclusions`

- Dos columnas sobre la lista maestra; marcar en una desmarca en la otra (la llave única `(package_id, inclusion_item_id)` lo garantiza en la base).
- Buscador y "+ Crear ítem" con el endpoint de creación rápida de HU-CRU-07.
- Detalle propio por ítem; orden por arrastre en cada columna.
- "Cargar plantilla de la naviera" desde `cruise_line_inclusion_defaults`, sin borrar lo ya marcado.
- Ítems automáticos: vuelos, hotel, traslados y propinas incluidas se marcan en Incluye al guardar sus secciones (centraliza esto en un servicio `inclusions.syncAutomatic(packageId)`).
- `validateInclusionsForSubmit`: al menos un ítem en Incluye.

## HU-CRU-20 Lo mejor del viaje (paso 6) · `highlight_cards`, `package_highlights`

- Crear tarjeta (imagen perfil `square`, título 60, descripción 160) o elegir de la biblioteca (`is_library`).
- Entre 3 y 10 por paquete al guardar (de 1 a 2 se permite en borrador, con aviso de que el carrusel no se mostrará).
- Editar una tarjeta de biblioteca avisa cuántos paquetes cambiarán.

## HU-CRU-21 Condiciones (paso 7) · `packages.conditions_body`, `condition_template_id`

- Editor de texto enriquecido con saneo en servidor.
- Aviso "Modificado respecto a la plantilla" comparando con la plantilla actual (normaliza espacios y HTML antes de comparar) y botón "Restaurar plantilla" con confirmación.

## HU-CRU-22 Política de cancelación (paso 7) · `package_cancellation_tiers`

- Tabla editable de tramos con la validación pura creada en el módulo 03 (sin solapes, cubre desde el día 0, % ≤ 100).
- Botón "Recargar política de la naviera" según la duración del paquete (menos de 15 noches o 15 o más).
- Con `includes_flights`, la vista previa de la política muestra la nota de aerolínea de HU-CRU-22 CA3 (texto fijo, no se guarda en tramos).
- Prueba con el ejemplo MSC del documento (6 tramos).

## HU-CRU-23 Propinas y adicionales (paso 7) · `packages.tips_*`, `package_extras`

- Propinas incluidas sí/no; montos precargados de la naviera.
- Adicionales con nombre, descripción, precio opcional y variante de tarifa ligada (`package_fare_variants`).

## Pruebas mínimas

Un ítem no puede quedar en las dos columnas; plantilla de naviera no borra marcas; 11 tarjetas rechazadas; tramos MSC válidos y un tramo con hueco rechazado; restaurar plantilla deja el texto igual a la plantilla; propinas incluidas marcan el ítem.

## Al terminar

`npm run lint && npm run typecheck && npm run test` en verde; actualiza `docs/cruceros/progreso.md`; resumen y pendientes.
