# Módulo `audit`

**Responsabilidad:** Bitácora de auditoría: registra quién hizo qué, sobre qué entidad, con datos antes/después, IP y user agent. Expone un servicio público `AuditService.record()` para los demás módulos.

**Tablas propias:** `audit_logs`

**Depende de (solo vía servicios públicos exportados):** ninguno

**Estado:** registro implementado (`AuditService.record()`), usado por `auth` para login, login fallido, bloqueo y logout.
Pendiente: pantalla de consulta y exportación CSV (HU-SEG-03).

**Acciones registradas hoy:** `auth.login`, `auth.login_failed`, `auth.locked`, `auth.logout`.
