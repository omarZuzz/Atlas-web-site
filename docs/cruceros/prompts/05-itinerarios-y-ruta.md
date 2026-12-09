# Prompt 05 — Itinerarios y ruta

En el panel de Claude escribe: `/cruceros 05`

---

Vas a construir los pasos 3, 4 y parte del 6 del formulario del paquete. Lee `docs/cruceros/CONTEXTO.md`, `docs/cruceros/decisiones.md`, `docs/cruceros/progreso.md` y en `docs/cruceros/historias-de-usuario.md` la **Épica EP-CRU-03 — Itinerarios y ruta (HU-CRU-15 a HU-CRU-18)**. Usa la estructura de formulario, `PortPicker`, `MediaPicker` y `packagePricing` ya construidos. Presenta tu plan y espera aprobación.

## HU-CRU-15 Itinerario del crucero (paso 3) · `package_itinerary_days`

- Lista de días reordenable por arrastre; al guardar, `day_number` queda consecutivo desde 1. Ojo: la llave única `(package_id, day_number)` impide renumerar fila por fila; borra y vuelve a insertar los días en la misma transacción.
- Tipo Puerto / Navegación. Navegación oculta puerto, horas e imagen (la base tiene un CHECK que exige horas vacías en Navegación; `port_id` vacío lo validas tú).
- Puerto con `PortPicker` (crear sin salir del formulario). Imagen y descripción propias del paquete opcionales, sin tocar el catálogo.
- Hora de llegada vacía el día 1; hora de salida vacía el último día; salida posterior a llegada.
- Recalcula `duration_days` y `duration_nights` (días − 1) salvo `duration_is_manual`.
- Función pura `itineraryDates(departureDate, days)` que da fecha y día de la semana de cada día (día 1 = zarpe), en America/Santiago y sin desfase por UTC. Pruébala con MSC: día 1 = domingo 10/01/2027.
- Regla para enviar a aprobación (se usará en el módulo 07): primer y último día deben ser Puerto. Déjala como función `validateItineraryForSubmit`.

## HU-CRU-16 Itinerario aéreo (paso 4) · `package_flight_segments`

- Visible solo con `includes_flights` activo.
- Tramos por salida: aerolínea, número, origen y destino (distintos), salida y llegada en hora local (`DATETIME` sin zona: no conviertas a UTC), tipo Ida / Regreso / Conexión.
- "+1 día" cuando la llegada es otro día (ej. SCL 28-abr 23:00 → MIA 29-abr 07:40).
- Copiar tramos de una salida a otra desplazando fechas por la diferencia de zarpes.
- Al activar vuelos: marca el ítem "Vuelos" en Incluye y deja indicado que la política de cancelación debe mostrar la nota de aerolínea (HU-CRU-22 CA3).
- Función `validateFlightsForSubmit`: con vuelo activo, cada salida ACTIVE tiene al menos un tramo.

## HU-CRU-17 Hotel y traslados (paso 4) · `package_hotel_stays`, `package_transfers`

- Hotel pre o post crucero, por salida o para todas, con fechas y régimen; aviso si la salida del hotel pre crucero no coincide con el zarpe.
- Traslados como lista de textos ordenable.
- Al guardar, sus ítems quedan marcados en Incluye.

## HU-CRU-18 Ruta (paso 6, primera parte) · `packages.route_map_media_id`, `route_map_mobile_media_id`

- Mapa con perfil `map` y versión móvil opcional.

## Pruebas mínimas

Reordenar días deja 1..N sin huecos; Navegación con hora rechazada; duración 8 días / 7 noches recalculada; fechas MSC correctas; vuelo con origen = destino rechazado; "+1 día" correcto; copiar vuelos entre salidas desplaza fechas.

## Al terminar

`npm run lint && npm run typecheck && npm run test` en verde; actualiza `docs/cruceros/progreso.md`; resumen y pendientes.
