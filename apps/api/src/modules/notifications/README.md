# Módulo `notifications`

**Responsabilidad:** Avisos en el panel (y correo opcional) para los usuarios: paquetes por vencer o vencidos, dólar desactualizado (HU-CRU-32, HU-CRU-40, HU-CRU-53).

**Tablas propias:** `notifications`

**Depende de:** ninguno.

**Servicio público:** `NotificationsService.notifyOnce()`: crea un aviso una sola vez por `dedupe_key` (la clave única de la tabla evita duplicados aunque dos tareas corran a la vez).

**Usado por:** `exchange-rates` (aviso `FX_STALE`, HU-CRU-40).

**Estado:** creación de avisos (módulo 02). Pendiente: lista, campana y marcar como leído (HU-CRU-53, módulo 07); correo (HU-CRU-32, módulo 08).
