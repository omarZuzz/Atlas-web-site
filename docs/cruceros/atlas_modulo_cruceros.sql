-- =====================================================================
-- ATLAS · Módulo administrador: Paquetes de cruceros
-- Script de creación para MySQL 8.0 (probado en 8.0.46)
-- Base: atlas · utf8mb4_unicode_ci · mismas convenciones que las tablas
-- actuales (ids VARCHAR(191) generados por la aplicación, created_at /
-- updated_at DATETIME(3), nombres de índice <tabla>_<columna>_idx|key|fkey).
--
-- Fechas y horas: se guardan en UTC, salvo las columnas *_local de los
-- vuelos (hora local del aeropuerto) y las columnas DATE / TIME del
-- itinerario. La zona de negocio es America/Santiago (se aplica en la app).
-- Montos: siempre en USD. El valor en CLP se calcula, nunca se guarda.
--
-- Orden: 1) archivos  2) catálogos  3) paquete e hijos  4) sistema
--        5) datos iniciales (permisos y configuración)
-- =====================================================================

USE `atlas`;
SET NAMES utf8mb4;

-- =====================================================================
-- 1. ARCHIVOS
-- =====================================================================

-- Imágenes, PDF y logos subidos. Las demás tablas apuntan aquí.
CREATE TABLE `media_files` (
  `id`             VARCHAR(191)  NOT NULL,
  `url`            VARCHAR(1024) NOT NULL,
  `storage_key`    VARCHAR(512)  NOT NULL,
  `original_name`  VARCHAR(255)  NULL,
  `mime_type`      VARCHAR(100)  NOT NULL,
  `size_bytes`     INT UNSIGNED  NOT NULL,
  `width`          INT UNSIGNED  NULL,
  `height`         INT UNSIGNED  NULL,
  `alt_text`       VARCHAR(255)  NULL,
  `uploaded_by_id` VARCHAR(191)  NULL,
  `created_at`     DATETIME(3)   NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at`     DATETIME(3)   NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `media_files_storage_key_key` (`storage_key`),
  KEY `media_files_uploaded_by_id_idx` (`uploaded_by_id`),
  CONSTRAINT `media_files_uploaded_by_id_fkey` FOREIGN KEY (`uploaded_by_id`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================================
-- 2. CATÁLOGOS (Épica EP-CRU-01)
-- =====================================================================

-- HU-CRU-01 Navieras
CREATE TABLE `cruise_lines` (
  `id`                         VARCHAR(191)  NOT NULL,
  `name`                       VARCHAR(120)  NOT NULL,
  `logo_media_id`              VARCHAR(191)  NOT NULL,
  `tips_prepaid_per_night_usd` DECIMAL(10,2) NULL,
  `tips_onboard_per_night_usd` DECIMAL(10,2) NULL,
  `tips_notes`                 VARCHAR(500)  NULL,
  `is_active`                  TINYINT(1)    NOT NULL DEFAULT '1',
  `created_at`                 DATETIME(3)   NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at`                 DATETIME(3)   NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `cruise_lines_name_key` (`name`),
  KEY `cruise_lines_logo_media_id_idx` (`logo_media_id`),
  CONSTRAINT `cruise_lines_logo_media_id_fkey` FOREIGN KEY (`logo_media_id`) REFERENCES `media_files` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `cruise_lines_tips_chk` CHECK (`tips_prepaid_per_night_usd` >= 0 AND `tips_onboard_per_night_usd` >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- HU-CRU-02 Barcos. El ratio tonelaje/pasajero es una columna calculada.
CREATE TABLE `ships` (
  `id`              VARCHAR(191)      NOT NULL,
  `cruise_line_id`  VARCHAR(191)      NOT NULL,
  `name`            VARCHAR(120)      NOT NULL,
  `description`     TEXT              NOT NULL,
  `video_url`       VARCHAR(500)      NULL,
  `year_built`      SMALLINT UNSIGNED NOT NULL,
  `year_renovated`  SMALLINT UNSIGNED NULL,
  `tonnage`         INT UNSIGNED      NOT NULL,
  `max_passengers`  INT UNSIGNED      NOT NULL,
  `total_cabins`    INT UNSIGNED      NULL,
  `crew`            INT UNSIGNED      NULL,
  `length_ft`       DECIMAL(8,2)      NULL,
  `beam_ft`         DECIMAL(8,2)      NULL,
  `flag`            VARCHAR(80)       NULL,
  `space_ratio`     INT UNSIGNED GENERATED ALWAYS AS (ROUND(`tonnage` / NULLIF(`max_passengers`, 0))) STORED,
  `is_active`       TINYINT(1)        NOT NULL DEFAULT '1',
  `created_at`      DATETIME(3)       NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at`      DATETIME(3)       NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `ships_cruise_line_id_name_key` (`cruise_line_id`, `name`),
  CONSTRAINT `ships_cruise_line_id_fkey` FOREIGN KEY (`cruise_line_id`) REFERENCES `cruise_lines` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `ships_years_chk` CHECK (`year_built` >= 1950 AND (`year_renovated` IS NULL OR `year_renovated` >= `year_built`)),
  CONSTRAINT `ships_capacity_chk` CHECK (`tonnage` > 0 AND `max_passengers` > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- HU-CRU-02 Galería del barco (mín. 4, máx. 12: se valida en la aplicación)
CREATE TABLE `ship_images` (
  `id`         VARCHAR(191)      NOT NULL,
  `ship_id`    VARCHAR(191)      NOT NULL,
  `media_id`   VARCHAR(191)      NOT NULL,
  `sort_order` SMALLINT UNSIGNED NOT NULL DEFAULT '0',
  `is_cover`   TINYINT(1)        NOT NULL DEFAULT '0',
  `created_at` DATETIME(3)       NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` DATETIME(3)       NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `ship_images_ship_id_media_id_key` (`ship_id`, `media_id`),
  KEY `ship_images_media_id_idx` (`media_id`),
  CONSTRAINT `ship_images_ship_id_fkey` FOREIGN KEY (`ship_id`) REFERENCES `ships` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `ship_images_media_id_fkey` FOREIGN KEY (`media_id`) REFERENCES `media_files` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- HU-CRU-03 Categorías de cabina del barco
CREATE TABLE `cabin_categories` (
  `id`          VARCHAR(191)      NOT NULL,
  `ship_id`     VARCHAR(191)      NOT NULL,
  `name`        VARCHAR(80)       NOT NULL,
  `description` TEXT              NULL,
  `size_min_m2` DECIMAL(6,2)      NULL,
  `size_max_m2` DECIMAL(6,2)      NULL,
  `media_id`    VARCHAR(191)      NULL,
  `sort_order`  SMALLINT UNSIGNED NOT NULL DEFAULT '0',
  `is_active`   TINYINT(1)        NOT NULL DEFAULT '1',
  `created_at`  DATETIME(3)       NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at`  DATETIME(3)       NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `cabin_categories_ship_id_name_key` (`ship_id`, `name`),
  KEY `cabin_categories_media_id_idx` (`media_id`),
  CONSTRAINT `cabin_categories_ship_id_fkey` FOREIGN KEY (`ship_id`) REFERENCES `ships` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `cabin_categories_media_id_fkey` FOREIGN KEY (`media_id`) REFERENCES `media_files` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `cabin_categories_size_chk` CHECK (`size_max_m2` IS NULL OR `size_min_m2` IS NULL OR `size_max_m2` >= `size_min_m2`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- HU-CRU-04 Puertos
CREATE TABLE `ports` (
  `id`                VARCHAR(191) NOT NULL,
  `name`              VARCHAR(150) NOT NULL,
  `country_code`      CHAR(2)      NOT NULL COMMENT 'ISO 3166-1 alfa-2',
  `short_description` VARCHAR(600) NULL,
  `map_url`           VARCHAR(500) NULL,
  `is_active`         TINYINT(1)   NOT NULL DEFAULT '1',
  `created_at`        DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at`        DATETIME(3)  NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `ports_name_country_code_key` (`name`, `country_code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- HU-CRU-04 Imágenes del puerto (1 a 5, carrusel)
CREATE TABLE `port_images` (
  `id`         VARCHAR(191)      NOT NULL,
  `port_id`    VARCHAR(191)      NOT NULL,
  `media_id`   VARCHAR(191)      NOT NULL,
  `sort_order` SMALLINT UNSIGNED NOT NULL DEFAULT '0',
  `created_at` DATETIME(3)       NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` DATETIME(3)       NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `port_images_port_id_media_id_key` (`port_id`, `media_id`),
  KEY `port_images_media_id_idx` (`media_id`),
  CONSTRAINT `port_images_port_id_fkey` FOREIGN KEY (`port_id`) REFERENCES `ports` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `port_images_media_id_fkey` FOREIGN KEY (`media_id`) REFERENCES `media_files` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- HU-CRU-05 Aerolíneas
CREATE TABLE `airlines` (
  `id`            VARCHAR(191) NOT NULL,
  `name`          VARCHAR(120) NOT NULL,
  `iata_code`     CHAR(2)      NOT NULL,
  `logo_media_id` VARCHAR(191) NULL,
  `is_active`     TINYINT(1)   NOT NULL DEFAULT '1',
  `created_at`    DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at`    DATETIME(3)  NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `airlines_iata_code_key` (`iata_code`),
  KEY `airlines_logo_media_id_idx` (`logo_media_id`),
  CONSTRAINT `airlines_logo_media_id_fkey` FOREIGN KEY (`logo_media_id`) REFERENCES `media_files` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- HU-CRU-05 Aeropuertos
CREATE TABLE `airports` (
  `id`           VARCHAR(191) NOT NULL,
  `iata_code`    CHAR(3)      NOT NULL,
  `name`         VARCHAR(150) NULL,
  `city`         VARCHAR(120) NOT NULL,
  `country_code` CHAR(2)      NOT NULL COMMENT 'ISO 3166-1 alfa-2',
  `is_active`    TINYINT(1)   NOT NULL DEFAULT '1',
  `created_at`   DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at`   DATETIME(3)  NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `airports_iata_code_key` (`iata_code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- HU-CRU-06 Hoteles
CREATE TABLE `hotels` (
  `id`                VARCHAR(191) NOT NULL,
  `name`              VARCHAR(150) NOT NULL,
  `city`              VARCHAR(120) NOT NULL,
  `country_code`      CHAR(2)      NULL,
  `media_id`          VARCHAR(191) NULL,
  `short_description` VARCHAR(600) NULL,
  `is_active`         TINYINT(1)   NOT NULL DEFAULT '1',
  `created_at`        DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at`        DATETIME(3)  NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `hotels_name_city_key` (`name`, `city`),
  KEY `hotels_media_id_idx` (`media_id`),
  CONSTRAINT `hotels_media_id_fkey` FOREIGN KEY (`media_id`) REFERENCES `media_files` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- HU-CRU-07 Lista maestra de "Incluye / No incluye"
CREATE TABLE `inclusion_items` (
  `id`             VARCHAR(191) NOT NULL,
  `label`          VARCHAR(150) NOT NULL,
  `icon`           VARCHAR(80)  NULL,
  `suggested_type` ENUM('INCLUDED','EXCLUDED','BOTH') NOT NULL DEFAULT 'BOTH',
  `is_active`      TINYINT(1)   NOT NULL DEFAULT '1',
  `created_at`     DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at`     DATETIME(3)  NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `inclusion_items_label_key` (`label`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- HU-CRU-01 / HU-CRU-07 / HU-CRU-19 Plantilla de ítems habituales por naviera
CREATE TABLE `cruise_line_inclusion_defaults` (
  `cruise_line_id`    VARCHAR(191)      NOT NULL,
  `inclusion_item_id` VARCHAR(191)      NOT NULL,
  `kind`              ENUM('INCLUDED','EXCLUDED') NOT NULL,
  `detail`            VARCHAR(500)      NULL,
  `sort_order`        SMALLINT UNSIGNED NOT NULL DEFAULT '0',
  `created_at`        DATETIME(3)       NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at`        DATETIME(3)       NOT NULL,
  PRIMARY KEY (`cruise_line_id`, `inclusion_item_id`),
  KEY `cruise_line_inclusion_defaults_inclusion_item_id_idx` (`inclusion_item_id`),
  CONSTRAINT `cruise_line_inclusion_defaults_cruise_line_id_fkey` FOREIGN KEY (`cruise_line_id`) REFERENCES `cruise_lines` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `cruise_line_inclusion_defaults_inclusion_item_id_fkey` FOREIGN KEY (`inclusion_item_id`) REFERENCES `inclusion_items` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- HU-CRU-01 / HU-CRU-08 Plantillas de condiciones. cruise_line_id NULL = plantilla general.
CREATE TABLE `condition_templates` (
  `id`             VARCHAR(191) NOT NULL,
  `cruise_line_id` VARCHAR(191) NULL,
  `name`           VARCHAR(120) NOT NULL,
  `body`           LONGTEXT     NOT NULL COMMENT 'HTML (texto enriquecido)',
  `is_active`      TINYINT(1)   NOT NULL DEFAULT '1',
  `created_at`     DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at`     DATETIME(3)  NOT NULL,
  PRIMARY KEY (`id`),
  KEY `condition_templates_cruise_line_id_idx` (`cruise_line_id`),
  CONSTRAINT `condition_templates_cruise_line_id_fkey` FOREIGN KEY (`cruise_line_id`) REFERENCES `cruise_lines` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- HU-CRU-01 / HU-CRU-22 Plantilla de política de cancelación por naviera,
-- con variante por duración (ej. menos de 15 noches / 15 o más).
CREATE TABLE `cancellation_policies` (
  `id`             VARCHAR(191)      NOT NULL,
  `cruise_line_id` VARCHAR(191)      NOT NULL,
  `name`           VARCHAR(120)      NOT NULL,
  `min_nights`     SMALLINT UNSIGNED NULL,
  `max_nights`     SMALLINT UNSIGNED NULL,
  `is_active`      TINYINT(1)        NOT NULL DEFAULT '1',
  `created_at`     DATETIME(3)       NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at`     DATETIME(3)       NOT NULL,
  PRIMARY KEY (`id`),
  KEY `cancellation_policies_cruise_line_id_idx` (`cruise_line_id`),
  CONSTRAINT `cancellation_policies_cruise_line_id_fkey` FOREIGN KEY (`cruise_line_id`) REFERENCES `cruise_lines` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `cancellation_policies_nights_chk` CHECK (`max_nights` IS NULL OR `min_nights` IS NULL OR `max_nights` >= `min_nights`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Tramos de la plantilla. days_before_max NULL = "o más" (ej. 60 o más).
CREATE TABLE `cancellation_policy_tiers` (
  `id`              VARCHAR(191)      NOT NULL,
  `policy_id`       VARCHAR(191)      NOT NULL,
  `days_before_min` SMALLINT UNSIGNED NOT NULL,
  `days_before_max` SMALLINT UNSIGNED NULL,
  `penalty_type`    ENUM('FIXED_USD_PER_PASSENGER','PERCENT_OF_TOTAL') NOT NULL,
  `penalty_value`   DECIMAL(10,2)     NOT NULL,
  `sort_order`      SMALLINT UNSIGNED NOT NULL DEFAULT '0',
  `created_at`      DATETIME(3)       NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at`      DATETIME(3)       NOT NULL,
  PRIMARY KEY (`id`),
  KEY `cancellation_policy_tiers_policy_id_idx` (`policy_id`),
  CONSTRAINT `cancellation_policy_tiers_policy_id_fkey` FOREIGN KEY (`policy_id`) REFERENCES `cancellation_policies` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `cancellation_policy_tiers_range_chk` CHECK (`days_before_max` IS NULL OR `days_before_max` >= `days_before_min`),
  CONSTRAINT `cancellation_policy_tiers_value_chk` CHECK (`penalty_value` >= 0 AND (`penalty_type` <> 'PERCENT_OF_TOTAL' OR `penalty_value` <= 100))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- HU-CRU-20 Tarjetas "Lo mejor del viaje". is_library = reutilizable.
CREATE TABLE `highlight_cards` (
  `id`          VARCHAR(191) NOT NULL,
  `media_id`    VARCHAR(191) NOT NULL,
  `title`       VARCHAR(60)  NOT NULL,
  `description` VARCHAR(160) NULL,
  `is_library`  TINYINT(1)   NOT NULL DEFAULT '0',
  `created_at`  DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at`  DATETIME(3)  NOT NULL,
  PRIMARY KEY (`id`),
  KEY `highlight_cards_media_id_idx` (`media_id`),
  KEY `highlight_cards_is_library_idx` (`is_library`),
  CONSTRAINT `highlight_cards_media_id_fkey` FOREIGN KEY (`media_id`) REFERENCES `media_files` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- HU-CRU-10 Región / destino (filtros)
CREATE TABLE `regions` (
  `id`         VARCHAR(191)      NOT NULL,
  `name`       VARCHAR(100)      NOT NULL,
  `slug`       VARCHAR(120)      NOT NULL,
  `sort_order` SMALLINT UNSIGNED NOT NULL DEFAULT '0',
  `is_active`  TINYINT(1)        NOT NULL DEFAULT '1',
  `created_at` DATETIME(3)       NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` DATETIME(3)       NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `regions_name_key` (`name`),
  UNIQUE KEY `regions_slug_key` (`slug`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- HU-CRU-10 Evento especial (ej. Cyber Day)
CREATE TABLE `special_events` (
  `id`         VARCHAR(191) NOT NULL,
  `name`       VARCHAR(120) NOT NULL,
  `slug`       VARCHAR(120) NOT NULL,
  `starts_at`  DATETIME(3)  NULL,
  `ends_at`    DATETIME(3)  NULL,
  `is_active`  TINYINT(1)   NOT NULL DEFAULT '1',
  `created_at` DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` DATETIME(3)  NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `special_events_slug_key` (`slug`),
  CONSTRAINT `special_events_dates_chk` CHECK (`ends_at` IS NULL OR `starts_at` IS NULL OR `ends_at` > `starts_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================================
-- 3. PAQUETE Y SUS HIJOS (Épicas 2 a 6)
-- =====================================================================

-- HU-CRU-10, HU-CRU-11, HU-CRU-21, HU-CRU-23, HU-CRU-27, HU-CRU-28, HU-CRU-30, HU-CRU-31
-- Estados: DRAFT (Borrador), PENDING_REVIEW (Pendiente), REJECTED (Rechazado),
--          PUBLISHED (Publicado), EXPIRED (Vencido), TRASHED (Papelera).
CREATE TABLE `packages` (
  `id`                         VARCHAR(191)      NOT NULL,
  `ship_id`                    VARCHAR(191)      NOT NULL,
  `region_id`                  VARCHAR(191)      NOT NULL,
  `departure_port_id`          VARCHAR(191)      NOT NULL,
  `special_event_id`           VARCHAR(191)      NULL,
  `title`                      VARCHAR(120)      NOT NULL,
  `slug`                       VARCHAR(160)      NOT NULL,
  `summary`                    VARCHAR(300)      NOT NULL,
  `description`                LONGTEXT          NOT NULL COMMENT 'HTML',
  `duration_days`              SMALLINT UNSIGNED NOT NULL,
  `duration_nights`            SMALLINT UNSIGNED NOT NULL,
  `duration_is_manual`         TINYINT(1)        NOT NULL DEFAULT '0' COMMENT '1 = editada a mano; 0 = calculada desde el itinerario',
  `cover_media_id`             VARCHAR(191)      NULL COMMENT 'NULL = usar la portada del barco',
  `pdf_media_id`               VARCHAR(191)      NULL,
  `pdf_url`                    VARCHAR(500)      NULL,
  `route_map_media_id`         VARCHAR(191)      NULL,
  `route_map_mobile_media_id`  VARCHAR(191)      NULL,
  `meta_title`                 VARCHAR(70)       NULL,
  `meta_description`           VARCHAR(160)      NULL,
  `date_mode`                  ENUM('SINGLE','MULTIPLE') NOT NULL DEFAULT 'SINGLE',
  `fares_by_departure`         TINYINT(1)        NOT NULL DEFAULT '0' COMMENT 'HU-CRU-13 CA3: 1 = tarifas por salida',
  `includes_flights`           TINYINT(1)        NOT NULL DEFAULT '0',
  `tips_included`              TINYINT(1)        NOT NULL DEFAULT '0',
  `tips_prepaid_per_night_usd` DECIMAL(10,2)     NULL,
  `tips_onboard_per_night_usd` DECIMAL(10,2)     NULL,
  `condition_template_id`      VARCHAR(191)      NULL,
  `conditions_body`            LONGTEXT          NULL COMMENT 'Copia editable de la plantilla (HU-CRU-21)',
  `cancellation_policy_id`     VARCHAR(191)      NULL COMMENT 'Plantilla de origen; los tramos propios están en package_cancellation_tiers',
  `status`                     ENUM('DRAFT','PENDING_REVIEW','REJECTED','PUBLISHED','EXPIRED','TRASHED') NOT NULL DEFAULT 'DRAFT',
  `rejection_reason`           VARCHAR(500)      NULL,
  `publish_from`               DATETIME(3)       NULL COMMENT 'HU-CRU-30 publicación programada',
  `sale_deadline_at`           DATETIME(3)       NULL COMMENT 'HU-CRU-30 fecha límite; obligatoria para enviar a aprobación',
  `published_at`               DATETIME(3)       NULL,
  `expired_at`                 DATETIME(3)       NULL,
  `expired_reason`             ENUM('DEADLINE_REACHED','NO_ACTIVE_DEPARTURES') NULL,
  `trashed_at`                 DATETIME(3)       NULL COMMENT 'Borrado definitivo a los 30 días',
  `min_price_usd`              DECIMAL(12,2)     NULL COMMENT 'Precio "desde" calculado (caché para listado y orden)',
  `next_departure_date`        DATE              NULL COMMENT 'Próxima salida activa (caché)',
  `created_by_id`              VARCHAR(191)      NULL,
  `updated_by_id`              VARCHAR(191)      NULL,
  `approved_by_id`             VARCHAR(191)      NULL,
  `approved_at`                DATETIME(3)       NULL,
  `created_at`                 DATETIME(3)       NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at`                 DATETIME(3)       NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `packages_slug_key` (`slug`),
  KEY `packages_ship_id_idx` (`ship_id`),
  KEY `packages_region_id_idx` (`region_id`),
  KEY `packages_departure_port_id_idx` (`departure_port_id`),
  KEY `packages_special_event_id_idx` (`special_event_id`),
  KEY `packages_cover_media_id_idx` (`cover_media_id`),
  KEY `packages_pdf_media_id_idx` (`pdf_media_id`),
  KEY `packages_route_map_media_id_idx` (`route_map_media_id`),
  KEY `packages_route_map_mobile_media_id_idx` (`route_map_mobile_media_id`),
  KEY `packages_condition_template_id_idx` (`condition_template_id`),
  KEY `packages_cancellation_policy_id_idx` (`cancellation_policy_id`),
  KEY `packages_status_sale_deadline_at_idx` (`status`, `sale_deadline_at`),
  KEY `packages_status_trashed_at_idx` (`status`, `trashed_at`),
  KEY `packages_created_by_id_idx` (`created_by_id`),
  KEY `packages_updated_by_id_idx` (`updated_by_id`),
  KEY `packages_approved_by_id_idx` (`approved_by_id`),
  KEY `packages_created_at_idx` (`created_at`),
  CONSTRAINT `packages_ship_id_fkey` FOREIGN KEY (`ship_id`) REFERENCES `ships` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `packages_region_id_fkey` FOREIGN KEY (`region_id`) REFERENCES `regions` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `packages_departure_port_id_fkey` FOREIGN KEY (`departure_port_id`) REFERENCES `ports` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `packages_special_event_id_fkey` FOREIGN KEY (`special_event_id`) REFERENCES `special_events` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `packages_cover_media_id_fkey` FOREIGN KEY (`cover_media_id`) REFERENCES `media_files` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `packages_pdf_media_id_fkey` FOREIGN KEY (`pdf_media_id`) REFERENCES `media_files` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `packages_route_map_media_id_fkey` FOREIGN KEY (`route_map_media_id`) REFERENCES `media_files` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `packages_route_map_mobile_media_id_fkey` FOREIGN KEY (`route_map_mobile_media_id`) REFERENCES `media_files` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `packages_condition_template_id_fkey` FOREIGN KEY (`condition_template_id`) REFERENCES `condition_templates` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `packages_cancellation_policy_id_fkey` FOREIGN KEY (`cancellation_policy_id`) REFERENCES `cancellation_policies` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `packages_created_by_id_fkey` FOREIGN KEY (`created_by_id`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `packages_updated_by_id_fkey` FOREIGN KEY (`updated_by_id`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `packages_approved_by_id_fkey` FOREIGN KEY (`approved_by_id`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `packages_duration_chk` CHECK (`duration_days` >= 1 AND `duration_nights` <= `duration_days`),
  CONSTRAINT `packages_tips_chk` CHECK (`tips_prepaid_per_night_usd` >= 0 AND `tips_onboard_per_night_usd` >= 0),
  CONSTRAINT `packages_publish_window_chk` CHECK (`publish_from` IS NULL OR `sale_deadline_at` IS NULL OR `sale_deadline_at` > `publish_from`),
  CONSTRAINT `packages_published_deadline_chk` CHECK (`status` NOT IN ('PENDING_REVIEW','PUBLISHED') OR `sale_deadline_at` IS NOT NULL)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- HU-CRU-10 Ventajas / etiquetas (sellos en la tarjeta, ej. "50% descuento")
CREATE TABLE `package_badges` (
  `id`         VARCHAR(191)      NOT NULL,
  `package_id` VARCHAR(191)      NOT NULL,
  `label`      VARCHAR(60)       NOT NULL,
  `sort_order` SMALLINT UNSIGNED NOT NULL DEFAULT '0',
  `created_at` DATETIME(3)       NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` DATETIME(3)       NOT NULL,
  PRIMARY KEY (`id`),
  KEY `package_badges_package_id_idx` (`package_id`),
  CONSTRAINT `package_badges_package_id_fkey` FOREIGN KEY (`package_id`) REFERENCES `packages` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- HU-CRU-25 CA4 Redirecciones 301 al cambiar el slug de un paquete publicado
CREATE TABLE `package_slug_redirects` (
  `id`         VARCHAR(191) NOT NULL,
  `package_id` VARCHAR(191) NOT NULL,
  `old_slug`   VARCHAR(160) NOT NULL,
  `created_at` DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` DATETIME(3)  NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `package_slug_redirects_old_slug_key` (`old_slug`),
  KEY `package_slug_redirects_package_id_idx` (`package_id`),
  CONSTRAINT `package_slug_redirects_package_id_fkey` FOREIGN KEY (`package_id`) REFERENCES `packages` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- HU-CRU-25 CA1 Cambios de un agente sobre un paquete publicado: quedan aquí
-- pendientes de aprobación; el sitio sigue leyendo la tabla packages.
CREATE TABLE `package_revisions` (
  `id`              VARCHAR(191) NOT NULL,
  `package_id`      VARCHAR(191) NOT NULL,
  `status`          ENUM('PENDING','APPROVED','REJECTED','DISCARDED') NOT NULL DEFAULT 'PENDING',
  `payload`         JSON         NOT NULL COMMENT 'Paquete completo con sus hijos, tal como quedaría al aprobar',
  `submitted_by_id` VARCHAR(191) NULL,
  `reviewed_by_id`  VARCHAR(191) NULL,
  `reviewed_at`     DATETIME(3)  NULL,
  `review_comment`  VARCHAR(500) NULL,
  `created_at`      DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at`      DATETIME(3)  NOT NULL,
  PRIMARY KEY (`id`),
  KEY `package_revisions_package_id_status_idx` (`package_id`, `status`),
  KEY `package_revisions_submitted_by_id_idx` (`submitted_by_id`),
  KEY `package_revisions_reviewed_by_id_idx` (`reviewed_by_id`),
  CONSTRAINT `package_revisions_package_id_fkey` FOREIGN KEY (`package_id`) REFERENCES `packages` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `package_revisions_submitted_by_id_fkey` FOREIGN KEY (`submitted_by_id`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `package_revisions_reviewed_by_id_fkey` FOREIGN KEY (`reviewed_by_id`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- HU-CRU-31 CA5 / HU-CRU-33 Historial de estados (quién o el sistema, cuándo, motivo).
-- El detalle de qué cambió en cada sección (HU-CRU-25 CA2) va en audit_logs.
CREATE TABLE `package_status_changes` (
  `id`           VARCHAR(191) NOT NULL,
  `package_id`   VARCHAR(191) NOT NULL,
  `from_status`  ENUM('DRAFT','PENDING_REVIEW','REJECTED','PUBLISHED','EXPIRED','TRASHED') NULL,
  `to_status`    ENUM('DRAFT','PENDING_REVIEW','REJECTED','PUBLISHED','EXPIRED','TRASHED') NOT NULL,
  `triggered_by` ENUM('USER','SYSTEM') NOT NULL,
  `user_id`      VARCHAR(191) NULL,
  `reason`       VARCHAR(255) NULL,
  `created_at`   DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at`   DATETIME(3)  NOT NULL,
  PRIMARY KEY (`id`),
  KEY `package_status_changes_package_id_created_at_idx` (`package_id`, `created_at`),
  KEY `package_status_changes_user_id_idx` (`user_id`),
  CONSTRAINT `package_status_changes_package_id_fkey` FOREIGN KEY (`package_id`) REFERENCES `packages` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `package_status_changes_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- HU-CRU-11, HU-CRU-12 Salidas
CREATE TABLE `package_departures` (
  `id`             VARCHAR(191)  NOT NULL,
  `package_id`     VARCHAR(191)  NOT NULL,
  `departure_date` DATE          NOT NULL,
  `return_date`    DATE          NOT NULL,
  `price_from_usd` DECIMAL(12,2) NULL COMMENT 'Obligatorio si la salida no tiene tarifas por cabina; si las tiene, se calcula',
  `taxes_usd`      DECIMAL(12,2) NULL,
  `capacity`       INT UNSIGNED  NULL,
  `status`         ENUM('ACTIVE','SOLD_OUT','EXPIRED') NOT NULL DEFAULT 'ACTIVE',
  `sale_closes_at` DATETIME(3)   NULL COMMENT 'Cierre de venta de la salida (HU-CRU-31 CA2)',
  `expired_at`     DATETIME(3)   NULL,
  `sort_order`     SMALLINT UNSIGNED NOT NULL DEFAULT '0',
  `created_at`     DATETIME(3)   NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at`     DATETIME(3)   NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `package_departures_package_id_departure_date_key` (`package_id`, `departure_date`),
  KEY `package_departures_status_departure_date_idx` (`status`, `departure_date`),
  CONSTRAINT `package_departures_package_id_fkey` FOREIGN KEY (`package_id`) REFERENCES `packages` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `package_departures_dates_chk` CHECK (`return_date` >= `departure_date`),
  CONSTRAINT `package_departures_amounts_chk` CHECK (`price_from_usd` >= 0 AND `taxes_usd` >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- HU-CRU-13 / HU-CRU-23 Variantes de tarifa del paquete (ej. "Solo crucero", "+ Bebidas Easy")
CREATE TABLE `package_fare_variants` (
  `id`         VARCHAR(191)      NOT NULL,
  `package_id` VARCHAR(191)      NOT NULL,
  `name`       VARCHAR(80)       NOT NULL,
  `sort_order` SMALLINT UNSIGNED NOT NULL DEFAULT '0',
  `created_at` DATETIME(3)       NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` DATETIME(3)       NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `package_fare_variants_package_id_name_key` (`package_id`, `name`),
  CONSTRAINT `package_fare_variants_package_id_fkey` FOREIGN KEY (`package_id`) REFERENCES `packages` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- HU-CRU-13 Tarifas por cabina. departure_id NULL = aplica a todas las salidas.
-- Total por pasajero y total cabina son columnas calculadas.
CREATE TABLE `package_fares` (
  `id`                    VARCHAR(191)      NOT NULL,
  `package_id`            VARCHAR(191)      NOT NULL,
  `departure_id`          VARCHAR(191)      NULL,
  `cabin_category_id`     VARCHAR(191)      NOT NULL,
  `variant_id`            VARCHAR(191)      NULL,
  `is_guaranteed`         TINYINT(1)        NOT NULL DEFAULT '1',
  `occupancy`             TINYINT UNSIGNED  NOT NULL DEFAULT '2',
  `program_price_usd`     DECIMAL(12,2)     NOT NULL,
  `taxes_usd`             DECIMAL(12,2)     NOT NULL DEFAULT '0.00',
  `total_per_person_usd`  DECIMAL(12,2) GENERATED ALWAYS AS (`program_price_usd` + `taxes_usd`) STORED,
  `total_cabin_usd`       DECIMAL(12,2) GENERATED ALWAYS AS ((`program_price_usd` + `taxes_usd`) * `occupancy`) STORED,
  `previous_price_usd`    DECIMAL(12,2)     NULL COMMENT 'Se muestra tachado con % de descuento',
  `sort_order`            SMALLINT UNSIGNED NOT NULL DEFAULT '0',
  `created_at`            DATETIME(3)       NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at`            DATETIME(3)       NOT NULL,
  PRIMARY KEY (`id`),
  KEY `package_fares_package_id_idx` (`package_id`),
  KEY `package_fares_departure_id_idx` (`departure_id`),
  KEY `package_fares_cabin_category_id_idx` (`cabin_category_id`),
  KEY `package_fares_variant_id_idx` (`variant_id`),
  CONSTRAINT `package_fares_package_id_fkey` FOREIGN KEY (`package_id`) REFERENCES `packages` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `package_fares_departure_id_fkey` FOREIGN KEY (`departure_id`) REFERENCES `package_departures` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `package_fares_cabin_category_id_fkey` FOREIGN KEY (`cabin_category_id`) REFERENCES `cabin_categories` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `package_fares_variant_id_fkey` FOREIGN KEY (`variant_id`) REFERENCES `package_fare_variants` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `package_fares_occupancy_chk` CHECK (`occupancy` BETWEEN 1 AND 4),
  CONSTRAINT `package_fares_amounts_chk` CHECK (`program_price_usd` >= 0 AND `taxes_usd` >= 0 AND (`previous_price_usd` IS NULL OR `previous_price_usd` >= 0))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- HU-CRU-15 Itinerario del crucero (día a día).
-- Regla de app: port_id obligatorio si day_type = 'PORT' y NULL si es 'AT_SEA'
-- (MySQL no permite CHECK sobre columnas con FK en cascada).
CREATE TABLE `package_itinerary_days` (
  `id`                      VARCHAR(191)      NOT NULL,
  `package_id`              VARCHAR(191)      NOT NULL,
  `day_number`              SMALLINT UNSIGNED NOT NULL,
  `day_type`                ENUM('PORT','AT_SEA') NOT NULL DEFAULT 'PORT',
  `port_id`                 VARCHAR(191)      NULL,
  `arrival_time`            TIME              NULL,
  `departure_time`          TIME              NULL,
  `note`                    VARCHAR(150)      NULL,
  `image_override_media_id` VARCHAR(191)      NULL COMMENT 'HU-CRU-15 CA4: imagen solo para este paquete',
  `description_override`    VARCHAR(600)      NULL COMMENT 'HU-CRU-15 CA4: descripción solo para este paquete',
  `created_at`              DATETIME(3)       NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at`              DATETIME(3)       NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `package_itinerary_days_package_id_day_number_key` (`package_id`, `day_number`),
  KEY `package_itinerary_days_port_id_idx` (`port_id`),
  KEY `package_itinerary_days_image_override_media_id_idx` (`image_override_media_id`),
  CONSTRAINT `package_itinerary_days_package_id_fkey` FOREIGN KEY (`package_id`) REFERENCES `packages` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `package_itinerary_days_port_id_fkey` FOREIGN KEY (`port_id`) REFERENCES `ports` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `package_itinerary_days_image_override_media_id_fkey` FOREIGN KEY (`image_override_media_id`) REFERENCES `media_files` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `package_itinerary_days_sea_chk` CHECK (`day_type` = 'PORT' OR (`arrival_time` IS NULL AND `departure_time` IS NULL)),
  CONSTRAINT `package_itinerary_days_times_chk` CHECK (`arrival_time` IS NULL OR `departure_time` IS NULL OR `departure_time` > `arrival_time`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- HU-CRU-16 Itinerario aéreo. Siempre ligado a una salida (HU-CRU-16 CA3).
-- Horas en hora local de cada aeropuerto, sin conversión a UTC.
-- Regla de app: origen distinto de destino y llegada posterior a la salida.
CREATE TABLE `package_flight_segments` (
  `id`                     VARCHAR(191)      NOT NULL,
  `departure_id`           VARCHAR(191)      NOT NULL,
  `airline_id`             VARCHAR(191)      NOT NULL,
  `flight_number`          VARCHAR(10)       NOT NULL,
  `origin_airport_id`      VARCHAR(191)      NOT NULL,
  `destination_airport_id` VARCHAR(191)      NOT NULL,
  `departs_at_local`       DATETIME          NOT NULL,
  `arrives_at_local`       DATETIME          NOT NULL,
  `segment_type`           ENUM('OUTBOUND','RETURN','CONNECTION') NOT NULL,
  `sort_order`             SMALLINT UNSIGNED NOT NULL DEFAULT '0',
  `created_at`             DATETIME(3)       NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at`             DATETIME(3)       NOT NULL,
  PRIMARY KEY (`id`),
  KEY `package_flight_segments_departure_id_idx` (`departure_id`),
  KEY `package_flight_segments_airline_id_idx` (`airline_id`),
  KEY `package_flight_segments_origin_airport_id_idx` (`origin_airport_id`),
  KEY `package_flight_segments_destination_airport_id_idx` (`destination_airport_id`),
  CONSTRAINT `package_flight_segments_departure_id_fkey` FOREIGN KEY (`departure_id`) REFERENCES `package_departures` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `package_flight_segments_airline_id_fkey` FOREIGN KEY (`airline_id`) REFERENCES `airlines` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `package_flight_segments_origin_airport_id_fkey` FOREIGN KEY (`origin_airport_id`) REFERENCES `airports` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `package_flight_segments_destination_airport_id_fkey` FOREIGN KEY (`destination_airport_id`) REFERENCES `airports` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- HU-CRU-17 Noches de hotel pre / post crucero. departure_id NULL = todas las salidas.
CREATE TABLE `package_hotel_stays` (
  `id`             VARCHAR(191)      NOT NULL,
  `package_id`     VARCHAR(191)      NOT NULL,
  `departure_id`   VARCHAR(191)      NULL,
  `hotel_id`       VARCHAR(191)      NOT NULL,
  `timing`         ENUM('PRE_CRUISE','POST_CRUISE') NOT NULL,
  `check_in_date`  DATE              NOT NULL,
  `check_out_date` DATE              NOT NULL,
  `board_basis`    VARCHAR(100)      NULL COMMENT 'Régimen, ej. alojamiento y desayuno',
  `sort_order`     SMALLINT UNSIGNED NOT NULL DEFAULT '0',
  `created_at`     DATETIME(3)       NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at`     DATETIME(3)       NOT NULL,
  PRIMARY KEY (`id`),
  KEY `package_hotel_stays_package_id_idx` (`package_id`),
  KEY `package_hotel_stays_departure_id_idx` (`departure_id`),
  KEY `package_hotel_stays_hotel_id_idx` (`hotel_id`),
  CONSTRAINT `package_hotel_stays_package_id_fkey` FOREIGN KEY (`package_id`) REFERENCES `packages` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `package_hotel_stays_departure_id_fkey` FOREIGN KEY (`departure_id`) REFERENCES `package_departures` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `package_hotel_stays_hotel_id_fkey` FOREIGN KEY (`hotel_id`) REFERENCES `hotels` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `package_hotel_stays_dates_chk` CHECK (`check_out_date` > `check_in_date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- HU-CRU-17 Traslados
CREATE TABLE `package_transfers` (
  `id`         VARCHAR(191)      NOT NULL,
  `package_id` VARCHAR(191)      NOT NULL,
  `route`      VARCHAR(255)      NOT NULL COMMENT 'ej. aeropuerto – hotel – puerto – aeropuerto',
  `sort_order` SMALLINT UNSIGNED NOT NULL DEFAULT '0',
  `created_at` DATETIME(3)       NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` DATETIME(3)       NOT NULL,
  PRIMARY KEY (`id`),
  KEY `package_transfers_package_id_idx` (`package_id`),
  CONSTRAINT `package_transfers_package_id_fkey` FOREIGN KEY (`package_id`) REFERENCES `packages` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- HU-CRU-19 Ítems marcados en el paquete. La llave única impide marcar
-- un mismo ítem en las dos columnas (CA1).
CREATE TABLE `package_inclusions` (
  `id`                VARCHAR(191)      NOT NULL,
  `package_id`        VARCHAR(191)      NOT NULL,
  `inclusion_item_id` VARCHAR(191)      NOT NULL,
  `kind`              ENUM('INCLUDED','EXCLUDED') NOT NULL,
  `detail`            VARCHAR(500)      NULL,
  `sort_order`        SMALLINT UNSIGNED NOT NULL DEFAULT '0',
  `created_at`        DATETIME(3)       NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at`        DATETIME(3)       NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `package_inclusions_package_id_inclusion_item_id_key` (`package_id`, `inclusion_item_id`),
  KEY `package_inclusions_inclusion_item_id_idx` (`inclusion_item_id`),
  CONSTRAINT `package_inclusions_package_id_fkey` FOREIGN KEY (`package_id`) REFERENCES `packages` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `package_inclusions_inclusion_item_id_fkey` FOREIGN KEY (`inclusion_item_id`) REFERENCES `inclusion_items` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- HU-CRU-20 Tarjetas del paquete (entre 3 y 10, se valida en la aplicación)
CREATE TABLE `package_highlights` (
  `package_id`        VARCHAR(191)      NOT NULL,
  `highlight_card_id` VARCHAR(191)      NOT NULL,
  `sort_order`        SMALLINT UNSIGNED NOT NULL DEFAULT '0',
  `created_at`        DATETIME(3)       NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at`        DATETIME(3)       NOT NULL,
  PRIMARY KEY (`package_id`, `highlight_card_id`),
  KEY `package_highlights_highlight_card_id_idx` (`highlight_card_id`),
  CONSTRAINT `package_highlights_package_id_fkey` FOREIGN KEY (`package_id`) REFERENCES `packages` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `package_highlights_highlight_card_id_fkey` FOREIGN KEY (`highlight_card_id`) REFERENCES `highlight_cards` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- HU-CRU-22 Tramos de cancelación propios del paquete (copiados de la plantilla)
CREATE TABLE `package_cancellation_tiers` (
  `id`              VARCHAR(191)      NOT NULL,
  `package_id`      VARCHAR(191)      NOT NULL,
  `days_before_min` SMALLINT UNSIGNED NOT NULL,
  `days_before_max` SMALLINT UNSIGNED NULL,
  `penalty_type`    ENUM('FIXED_USD_PER_PASSENGER','PERCENT_OF_TOTAL') NOT NULL,
  `penalty_value`   DECIMAL(10,2)     NOT NULL,
  `sort_order`      SMALLINT UNSIGNED NOT NULL DEFAULT '0',
  `created_at`      DATETIME(3)       NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at`      DATETIME(3)       NOT NULL,
  PRIMARY KEY (`id`),
  KEY `package_cancellation_tiers_package_id_idx` (`package_id`),
  CONSTRAINT `package_cancellation_tiers_package_id_fkey` FOREIGN KEY (`package_id`) REFERENCES `packages` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `package_cancellation_tiers_range_chk` CHECK (`days_before_max` IS NULL OR `days_before_max` >= `days_before_min`),
  CONSTRAINT `package_cancellation_tiers_value_chk` CHECK (`penalty_value` >= 0 AND (`penalty_type` <> 'PERCENT_OF_TOTAL' OR `penalty_value` <= 100))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- HU-CRU-23 Adicionales opcionales (ej. paquete de bebidas), ligables a una variante
CREATE TABLE `package_extras` (
  `id`          VARCHAR(191)      NOT NULL,
  `package_id`  VARCHAR(191)      NOT NULL,
  `variant_id`  VARCHAR(191)      NULL,
  `name`        VARCHAR(120)      NOT NULL,
  `description` TEXT              NULL,
  `price_usd`   DECIMAL(12,2)     NULL,
  `sort_order`  SMALLINT UNSIGNED NOT NULL DEFAULT '0',
  `created_at`  DATETIME(3)       NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at`  DATETIME(3)       NOT NULL,
  PRIMARY KEY (`id`),
  KEY `package_extras_package_id_idx` (`package_id`),
  KEY `package_extras_variant_id_idx` (`variant_id`),
  CONSTRAINT `package_extras_package_id_fkey` FOREIGN KEY (`package_id`) REFERENCES `packages` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `package_extras_variant_id_fkey` FOREIGN KEY (`variant_id`) REFERENCES `package_fare_variants` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `package_extras_price_chk` CHECK (`price_usd` IS NULL OR `price_usd` >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================================
-- 4. SISTEMA (Épicas 6 y 7)
-- =====================================================================

-- HU-CRU-40 Historial del tipo de cambio. El sitio lee el último válido.
CREATE TABLE `exchange_rates` (
  `id`             VARCHAR(191)  NOT NULL,
  `base_currency`  CHAR(3)       NOT NULL DEFAULT 'USD',
  `quote_currency` CHAR(3)       NOT NULL DEFAULT 'CLP',
  `rate`           DECIMAL(14,4) NULL COMMENT 'NULL cuando la consulta falló',
  `source`         VARCHAR(60)   NOT NULL COMMENT 'ej. mindicador.cl, manual',
  `observed_at`    DATETIME(3)   NULL COMMENT 'Fecha del indicador según la fuente',
  `fetched_at`     DATETIME(3)   NOT NULL,
  `is_valid`       TINYINT(1)    NOT NULL DEFAULT '1',
  `error_message`  VARCHAR(500)  NULL,
  `raw_payload`    JSON          NULL,
  `created_at`     DATETIME(3)   NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at`     DATETIME(3)   NOT NULL,
  PRIMARY KEY (`id`),
  KEY `exchange_rates_pair_valid_fetched_at_idx` (`base_currency`, `quote_currency`, `is_valid`, `fetched_at`),
  CONSTRAINT `exchange_rates_rate_chk` CHECK (`is_valid` = 0 OR `rate` > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- HU-CRU-30, HU-CRU-31, HU-CRU-40, HU-CRU-41 Configuración (clave / valor JSON). Ver datos iniciales.
CREATE TABLE `system_settings` (
  `key`           VARCHAR(100) NOT NULL,
  `value`         JSON         NOT NULL,
  `description`   VARCHAR(255) NULL,
  `updated_by_id` VARCHAR(191) NULL,
  `created_at`    DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at`    DATETIME(3)  NOT NULL,
  PRIMARY KEY (`key`),
  KEY `system_settings_updated_by_id_idx` (`updated_by_id`),
  CONSTRAINT `system_settings_updated_by_id_fkey` FOREIGN KEY (`updated_by_id`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- HU-CRU-32 Avisos en el panel (y correo opcional). dedupe_key evita enviar
-- dos veces el mismo aviso (ej. "<user>:<paquete>:EXPIRY_7D").
CREATE TABLE `notifications` (
  `id`         VARCHAR(191)  NOT NULL,
  `user_id`    VARCHAR(191)  NOT NULL,
  `type`       ENUM('PACKAGE_EXPIRING','PACKAGE_EXPIRED','PACKAGE_SUBMITTED','PACKAGE_APPROVED','PACKAGE_REJECTED','FX_STALE') NOT NULL,
  `package_id` VARCHAR(191)  NULL,
  `title`      VARCHAR(150)  NOT NULL,
  `body`       VARCHAR(1000) NULL,
  `dedupe_key` VARCHAR(191)  NULL,
  `read_at`    DATETIME(3)   NULL,
  `emailed_at` DATETIME(3)   NULL,
  `created_at` DATETIME(3)   NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` DATETIME(3)   NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `notifications_dedupe_key_key` (`dedupe_key`),
  KEY `notifications_user_id_read_at_idx` (`user_id`, `read_at`),
  KEY `notifications_package_id_idx` (`package_id`),
  CONSTRAINT `notifications_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `notifications_package_id_fkey` FOREIGN KEY (`package_id`) REFERENCES `packages` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================================
-- 5. DATOS INICIALES
-- =====================================================================

-- Permisos del módulo (se asignan a roles en role_permissions).
INSERT IGNORE INTO `permissions` (`id`, `key`, `description`, `created_at`, `updated_at`) VALUES
  (UUID(), 'catalogs.manage',      'Gestionar catálogos: navieras, barcos, puertos, aerolíneas, hoteles, ítems y plantillas', NOW(3), NOW(3)),
  (UUID(), 'packages.view',        'Ver paquetes en el administrador',                   NOW(3), NOW(3)),
  (UUID(), 'packages.create',      'Crear paquetes y duplicarlos',                       NOW(3), NOW(3)),
  (UUID(), 'packages.edit',        'Editar paquetes',                                    NOW(3), NOW(3)),
  (UUID(), 'packages.submit',      'Enviar paquetes a aprobación',                       NOW(3), NOW(3)),
  (UUID(), 'packages.approve',     'Aprobar o rechazar paquetes y revisiones',           NOW(3), NOW(3)),
  (UUID(), 'packages.publish',     'Publicar, despublicar y reactivar paquetes',         NOW(3), NOW(3)),
  (UUID(), 'packages.trash',       'Enviar a la papelera y restaurar paquetes',          NOW(3), NOW(3)),
  (UUID(), 'packages.purge',       'Borrar definitivamente y vaciar la papelera',        NOW(3), NOW(3)),
  (UUID(), 'settings.exchange',    'Configurar el tipo de cambio USD → CLP',             NOW(3), NOW(3)),
  (UUID(), 'settings.packages',    'Configurar reglas de vigencia y avisos de paquetes', NOW(3), NOW(3));

-- Configuración por defecto (valores tomados de las historias de usuario).
INSERT IGNORE INTO `system_settings` (`key`, `value`, `description`, `created_at`, `updated_at`) VALUES
  ('business.timezone',                   '"America/Santiago"', 'Zona horaria del negocio',                                        NOW(3), NOW(3)),
  ('fx.source',                           '"mindicador.cl"',    'HU-CRU-40 Fuente del dólar observado',                                NOW(3), NOW(3)),
  ('fx.refresh_minutes',                  '30',                 'HU-CRU-40 Frecuencia de consulta del dólar',                          NOW(3), NOW(3)),
  ('fx.stale_alert_hours',                '24',                 'HU-CRU-40 Avisar si el último valor válido es más antiguo',           NOW(3), NOW(3)),
  ('fx.spread_pct',                       '0',                  'HU-CRU-41 Margen sobre el tipo de cambio (0 a 10)',                   NOW(3), NOW(3)),
  ('fx.rounding',                         '"THOUSAND"',         'HU-CRU-41 NONE | THOUSAND | TEN_THOUSAND',                            NOW(3), NOW(3)),
  ('fx.manual_rate',                      'null',               'HU-CRU-41 Valor manual; si no es null reemplaza al automático',       NOW(3), NOW(3)),
  ('packages.default_deadline_days',      '30',                 'HU-CRU-30 Fecha límite sugerida: días antes de la primera salida',    NOW(3), NOW(3)),
  ('packages.default_deadline_time',      '"23:59"',            'HU-CRU-30 Hora por defecto de la fecha límite',                       NOW(3), NOW(3)),
  ('packages.expiry_check_minutes',       '15',                 'HU-CRU-31 Frecuencia de la tarea de apagado',                         NOW(3), NOW(3)),
  ('packages.expiry_alert_days',          '[7, 1]',             'HU-CRU-32 Días antes del vencimiento para avisar',                    NOW(3), NOW(3)),
  ('packages.trash_retention_days',       '30',                 'HU-CRU-28 Días en la papelera antes del borrado definitivo',          NOW(3), NOW(3)),
  ('departures.sale_close_days_before',   'null',               'Decisión abierta: días antes del zarpe en que cierra la venta',   NOW(3), NOW(3));
