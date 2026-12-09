# Módulo `auth`

**Responsabilidad:** autenticación del panel con sesiones guardadas en base de datos (RNF-02):
login con email y contraseña (argon2id), bloqueo por intentos fallidos, expiración por inactividad,
«Recordarme» y logout. Más adelante: 2FA con TOTP (EP-03) y recuperación de contraseña (EP-02).

**Tablas propias:** `sessions`, `login_attempts`

**Depende de (solo vía servicios públicos exportados):** users (`UserAccountsService`), audit (`AuditService`)

## Endpoints

| Método | Ruta                          | Acceso   | Historia             |
| ------ | ----------------------------- | -------- | -------------------- |
| POST   | `/admin/auth/login`           | Público  | HU-AUT-01            |
| POST   | `/admin/auth/logout`          | Público¹ | HU-AUT-03            |
| GET    | `/admin/auth/me`              | Sesión²  | HU-AUT-02            |
| POST   | `/admin/auth/change-password` | Sesión²  | HU-PWD-02, HU-PWD-03 |

¹ Público para poder borrar la cookie aunque la sesión ya haya vencido.
² Disponibles aunque la contraseña inicial esté pendiente de cambio (`@AllowPendingPasswordChange()`).

## Cómo funciona la sesión

- El login genera un token aleatorio de 256 bits. Viaja solo en la cookie `atlas_admin_sid`
  (HttpOnly, SameSite=Lax, Secure en producción). En la base se guarda su hash SHA-256.
- `SessionAuthGuard` (guard global) valida la cookie en cada petición, renueva la inactividad
  (una escritura por minuto como máximo) y relee el usuario: si se desactiva o cambia de rol, aplica
  en la siguiente petición.
- Vencimiento: 30 min sin actividad para Admin, 60 min para el resto y 12 h como máximo.
  Con «Recordarme» (no disponible para Admin), 30 días. Todo configurable por env (`SESSION_*`).
- Bloqueo: 5 fallos en 15 min bloquean el **email** 15 min, exista o no la cuenta. Además, cada IP
  tiene un máximo de 20 intentos de login en esa ventana (respuesta 429). Configurable (`LOGIN_*`).
- Contraseña inicial (HU-PWD-02): mientras el usuario tenga `mustChangePassword`, el guard responde
  403 en todo endpoint salvo los marcados con `@AllowPendingPasswordChange()`. El cambio no pide la
  contraseña actual (el login ya la validó); un cambio voluntario sí la pide y, si es incorrecta,
  cuenta como intento fallido.
- Política de contraseñas (HU-PWD-04): reglas compartidas en `@atlas/shared` (`PASSWORD_POLICY`,
  mín. 10 para roles internos, máx. 128, letra y número, distinta del email) más la lista de
  contraseñas comunes de `domain/common-passwords.ts`, que solo vive en la API.
- Al cambiar la contraseña se cierran las demás sesiones del usuario (HU-SEG-02 · criterio 2).
- CSRF: `OriginGuard` rechaza peticiones que cambian datos desde otro origen (RNF-03).

## Pendiente

- HU-2FA-02: responder «requiere 2FA» antes de crear la sesión.
- HU-PWD-03: pantalla «Cambiar mi contraseña» en el perfil y email de aviso del cambio.
- HU-SEG-04: listar y cerrar sesiones propias.
