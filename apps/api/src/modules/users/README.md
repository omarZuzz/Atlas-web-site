# Módulo `users`

**Responsabilidad:** Gestión de usuarios del panel (alta, edición, activación/bloqueo, asignación de roles) y perfil propio.

**Tablas propias:** `users`, `user_roles`

**Depende de (solo vía servicios públicos exportados):** roles, audit

**Servicio público:** `UserAccountsService` (`findByEmail`, `findById`, `recordLogin`, `changePassword`, `findActiveIdsByRole`), usado por `auth` y `exchange-rates`.

**Nota:** el repositorio lee el nombre del rol a través de `user_roles → roles` (solo lectura).
Cuando el módulo `roles` exponga su servicio, esa lectura pasará por él.

**Estado:** lectura de cuentas para el login y cambio de contraseña (HU-PWD-02). Pendiente: CRUD del equipo (HU-USR-01 a 06).
