# Módulo `audit`

**Responsabilidad:** Bitácora de auditoría: registra quién hizo qué, sobre qué entidad, con datos antes/después, IP y user agent. Expone un servicio público `AuditService.record()` para los demás módulos.

**Tablas propias:** `audit_logs`

**Depende de (solo vía servicios públicos exportados):** ninguno

**Estado:** esqueleto. Solo existen las carpetas de las cuatro capas y `audit.module.ts`.
Sigue la guía "Crear un módulo nuevo" de `AGENTS.md` y usa `health` como referencia.
