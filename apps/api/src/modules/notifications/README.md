# Módulo `notifications`

**Responsabilidad:** Avisos en el panel (y correo opcional) para los usuarios: paquetes por vencer o vencidos, dólar desactualizado (HU-CRU-32, HU-CRU-40, HU-CRU-53).

**Tablas propias:** `notifications`

**Depende de:** audit (registra `notification.read`).

**Servicio público:** `NotificationsService.notifyOnce()`: crea un aviso una sola vez por `dedupe_key` (la clave única de la tabla evita duplicados aunque dos tareas corran a la vez).

**Usado por:** `exchange-rates` (aviso `FX_STALE`, HU-CRU-40).

**Estado:** creación de avisos (módulo 02) y bandeja (HU-CRU-53, módulo 07, D-71). Pendiente: correo (HU-CRU-32, módulo 08).

**Endpoints** (cualquier persona con sesión; cada una ve solo sus avisos):

| Método y ruta                                  | Qué hace                                              |
| ---------------------------------------------- | ----------------------------------------------------- |
| `GET /api/v1/admin/notifications`              | Bandeja paginada, sin leer primero, con `unreadCount` |
| `GET /api/v1/admin/notifications/unread-count` | Número de la campana                                  |
| `POST /api/v1/admin/notifications/:id/read`    | Marca como leído (404 si no es propio)                |
