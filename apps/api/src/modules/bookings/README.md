# Módulo `bookings`

**Responsabilidad:** solicitudes de pre-reserva que se envían desde la ficha del crucero (D-93) y su bandeja en el panel. Más adelante, reservas y cotizaciones con el motor externo.

**Tablas propias:** `booking_requests`.

**Depende de (solo vía servicios públicos exportados):**

- `packages`: `PackageBookingLookupService`, que confirma que la salida sigue a la venta y da las cabinas con tarifa.
- `audit`: `AuditService`.

## Endpoints

| Método  | Ruta                                        | Acceso                              |
| ------- | ------------------------------------------- | ----------------------------------- |
| `POST`  | `/api/v1/booking-requests`                  | Público, con límite estricto por IP |
| `GET`   | `/api/v1/admin/booking-requests`            | `bookings.view`                     |
| `PATCH` | `/api/v1/admin/booking-requests/:id/status` | `bookings.manage`                   |

La solicitud guarda una copia del nombre del paquete, la salida, el puerto, las noches y la cabina, para que no cambie si después se edita o se borra el paquete. La auditoría del envío no guarda los datos de la persona.
