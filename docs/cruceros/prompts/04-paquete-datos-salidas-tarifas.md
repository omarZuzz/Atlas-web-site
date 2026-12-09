# Prompt 04 — Paquete: datos generales, salidas y tarifas

En el panel de Claude escribe: `/cruceros 04`

---

Vas a construir el corazón del paquete de cruceros. Lee `docs/cruceros/CONTEXTO.md`, `docs/cruceros/decisiones.md`, `docs/cruceros/progreso.md` y en `docs/cruceros/historias-de-usuario.md` la introducción de la **Épica EP-CRU-02** y las historias **HU-CRU-10, HU-CRU-11, HU-CRU-12 y HU-CRU-13**. Usa los catálogos, `Money`, `MediaPicker`, `AuditService.record()` y el servicio de estados ya construidos. Presenta tu plan y espera aprobación.

## Estructura del formulario (para todo el módulo de paquetes)

- Formulario de 8 pasos con barra de progreso: 1 Datos generales · 2 Salidas y tarifas · 3 Itinerario · 4 Vuelos, hotel y traslados · 5 Incluye / No incluye · 6 Lo mejor del viaje y ruta · 7 Condiciones y cancelación · 8 Publicación y vigencia. En este prompt construyes la estructura completa, el paso 1 y el paso 2; los demás pasos quedan como placeholders.
- Guardar borrador en cualquier paso sin exigir los obligatorios de publicación. Aviso al salir con cambios sin guardar.
- Cada paso guarda con su propio endpoint (`PUT /api/v1/admin/packages/:id/general`, `/departures`, `/fares`, …) en una transacción, con control de concurrencia por `updatedAt` (409) y `audit_logs` con `action` = `package.<seccion>.update`.
- Endpoint de lectura `GET /api/v1/admin/packages/:id` que devuelve el paquete con todos sus hijos para el formulario.

## HU-CRU-10 Datos generales

- Crear (`POST /api/v1/admin/packages`) con al menos barco y título → estado DRAFT, `created_by_id`.
- Al elegir barco: vista previa de naviera, logo, portada y ficha técnica; precarga `conditions_body` (con `conditions.templateFor`), los tramos de cancelación de la política de la naviera que corresponda a la duración (copiados a `package_cancellation_tiers`) y las propinas.
- Slug generado del título, editable, único; si existe, propone `-2`, `-3`… (endpoint de verificación).
- Etiquetas en `package_badges` (máx. 4); SEO precargado.

## HU-CRU-11 Modalidad de fechas

- `date_mode` SINGLE o MULTIPLE y `fares_by_departure`.
- Cambiar de MULTIPLE a SINGLE con varias salidas: confirmación que explica que solo queda la primera salida activa con sus vuelos y tarifas; el resto se borra en la misma transacción.

## HU-CRU-12 Salidas

- Tabla editable de salidas con "Agregar" y "Duplicar" (+7 días); regreso = zarpe + noches; estados ACTIVE y SOLD_OUT a mano (EXPIRED solo el sistema).
- Importación desde CSV o tabla pegada (noches, fecha, puerto, precio) con vista previa y errores por fila antes de confirmar.
- `price_from_usd` obligatorio solo si la salida no tiene tarifas por cabina.
- Servicio `packagePricing.recalculate(packageId)` que actualiza `price_from_usd` de cada salida con tarifas, `packages.min_price_usd` (menor entre salidas ACTIVE) y `packages.next_departure_date`. Se llama al guardar salidas o tarifas y lo usarán las tareas programadas.

## HU-CRU-13 Tarifas por cabina

- Tabla de tarifas: categoría (solo del barco del paquete y activas), variante (`package_fare_variants`, se crean en línea), salida (vacía = todas; obligatoria si `fares_by_departure`), garantizada, personas 1 a 4, programa, impuestos, precio anterior.
- Totales `total_per_person_usd` y `total_cabin_usd`: los calcula MySQL; en pantalla calcúlalos en vivo con Decimal mientras se edita y, al guardar, relee los de la base.
- Cada monto con su CLP en gris (componente `Money`).
- Rechazos: precio anterior ≤ programa; misma categoría + variante + salida duplicada.

## Pruebas mínimas

Crear paquete MSC Meraviglia completo de pasos 1 y 2: tarifa Interior 457 + 342 → 799 y 1.598; precio desde del paquete = 799. Paquete Resilient Lady con 12 salidas importadas por CSV → precio desde 949. Fecha repetida rechazada. Cambio MULTIPLE → SINGLE deja una salida. Dos guardados concurrentes → el segundo recibe 409. Un agente sin `packages.edit` recibe 403.

## Al terminar

`npm run lint && npm run typecheck && npm run test` en verde; actualiza `docs/cruceros/progreso.md`; resumen y pendientes.
