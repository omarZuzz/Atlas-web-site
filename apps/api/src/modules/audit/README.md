# Módulo `audit`

**Responsabilidad:** Bitácora de auditoría: registra quién hizo qué, sobre qué entidad, con datos antes/después, IP y user agent. Expone un servicio público `AuditService.record()` para los demás módulos.

**Tablas propias:** `audit_logs`

**Depende de (solo vía servicios públicos exportados):** ninguno

**Estado:** registro implementado (`AuditService.record()`): acepta JSON anidado (listas y objetos, D-09) y oculta claves sensibles (contraseñas, tokens, cookies, 2FA) antes de guardar. No comparte transacción con la acción (D-16): si falla, queda en el log y la acción sigue.

- `ListEntityAuditUseCase` (servicio público): historial paginado de una entidad con los campos que cambiaron en cada registro (`diffAuditData`). Base de HU-CRU-52; la pestaña Historial llega en el módulo 07.
- Pendiente: pantalla de consulta y exportación CSV (HU-SEG-03).

**Acciones registradas hoy:** `auth.login`, `auth.login_failed`, `auth.locked`, `auth.logout`, `role.permissions.update`, `package.status.update`, `media.upload`, `media.update`, `media.delete`.
