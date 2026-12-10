# Módulo `roles`

**Responsabilidad:** Roles (ADMIN, AGENTE, VENDEDOR) y permisos `recurso.accion`, con su asignación a roles.

**Tablas propias:** `roles`, `permissions`, `role_permissions`

**Depende de (solo vía servicios públicos exportados):** audit

**Estado:** HU-CRU-51 implementada: `PermissionsGuard` global con `@RequirePermission()`, servicio público `RolePermissionsService` y `GET`/`PUT /admin/roles/permissions` (solo `ADMIN`, D-21). Acción auditada: `role.permissions.update`.
Sigue la guía "Crear un módulo nuevo" de `AGENTS.md` y usa `health` como referencia.
