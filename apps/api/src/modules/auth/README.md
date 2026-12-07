# Módulo `auth`

**Responsabilidad:** Autenticación del panel: login con email y contraseña (argon2id), bloqueo por intentos fallidos, 2FA con TOTP (otplib), emisión de access token (JWT) y refresh token con rotación por familia en cookies httpOnly, y logout.

**Tablas propias:** `refresh_tokens`

**Depende de (solo vía servicios públicos exportados):** users (servicio público para buscar/actualizar credenciales), audit

**Estado:** esqueleto. Solo existen las carpetas de las cuatro capas y `auth.module.ts`.
Sigue la guía "Crear un módulo nuevo" de `AGENTS.md` y usa `health` como referencia.
