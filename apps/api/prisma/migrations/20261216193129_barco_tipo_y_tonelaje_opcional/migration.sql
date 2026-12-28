-- D-86: tipo de crucero del barco (marítimo o fluvial) y tonelaje opcional.
-- Los barcos fluviales no informan tonelaje. La aplicación lo sigue exigiendo en los marítimos;
-- la base solo exige que, si existe, sea mayor que 0. `space_ratio` (columna calculada) queda en
-- NULL cuando no hay tonelaje, sin cambios en su definición.
-- Prisma no modela los CHECK: este ajuste se escribió a mano (`--create-only`).
-- `DROP CONSTRAINT` funciona en MySQL 8.0.19+ y en MariaDB 10.6+.

-- El CHECK usa `tonnage`: se quita antes de cambiar la columna.
ALTER TABLE `ships` DROP CONSTRAINT `ships_capacity_chk`;

-- AlterTable (los barcos existentes quedan como marítimos)
ALTER TABLE `ships` ADD COLUMN `cruise_type` ENUM('MARITIME', 'RIVER') NOT NULL DEFAULT 'MARITIME' AFTER `year_renovated`,
    MODIFY `tonnage` INTEGER UNSIGNED NULL;

ALTER TABLE `ships` ADD CONSTRAINT `ships_capacity_chk` CHECK ((`tonnage` IS NULL OR `tonnage` > 0) AND `max_passengers` > 0);
