# Módulo `settings`

**Responsabilidad:** Configuración del sistema en clave / valor JSON: tipo de cambio, vigencia y avisos de paquetes (HU-CRU-30, HU-CRU-41).

**Tablas propias:** `system_settings`

**Depende de:** ninguno.

**Servicio público:** `SystemSettingsService` (`getMany`, `setMany`). Guarda en `updated_by_id` quién hizo el cambio. La auditoría la registra el módulo que usa la clave (dueño de la regla), porque sabe qué significa el cambio.

**Usado por:** `exchange-rates` (claves `fx.*`).

**Estado:** lectura y escritura de claves (módulo 02). Los valores por defecto los carga la migración `modulo_cruceros`.
