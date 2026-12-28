/*
  Warnings:

  - You are about to drop the column `airline_id` on the `package_flight_segments` table. All the data in the column will be lost.
  - You are about to drop the column `arrives_at_local` on the `package_flight_segments` table. All the data in the column will be lost.
  - You are about to drop the column `departure_id` on the `package_flight_segments` table. All the data in the column will be lost.
  - You are about to drop the column `destination_airport_id` on the `package_flight_segments` table. All the data in the column will be lost.
  - You are about to drop the column `flight_number` on the `package_flight_segments` table. All the data in the column will be lost.
  - You are about to drop the column `origin_airport_id` on the `package_flight_segments` table. All the data in the column will be lost.
  - You are about to drop the column `hotel_id` on the `package_hotel_stays` table. All the data in the column will be lost.
  - Added the required column `airline_name` to the `package_flight_segments` table without a default value. This is not possible if the table is not empty.
  - Added the required column `package_id` to the `package_flight_segments` table without a default value. This is not possible if the table is not empty.
  - Added the required column `hotel_name` to the `package_hotel_stays` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE `package_flight_segments` DROP FOREIGN KEY `package_flight_segments_airline_id_fkey`;

-- DropForeignKey
ALTER TABLE `package_flight_segments` DROP FOREIGN KEY `package_flight_segments_departure_id_fkey`;

-- DropForeignKey
ALTER TABLE `package_flight_segments` DROP FOREIGN KEY `package_flight_segments_destination_airport_id_fkey`;

-- DropForeignKey
ALTER TABLE `package_flight_segments` DROP FOREIGN KEY `package_flight_segments_origin_airport_id_fkey`;

-- DropForeignKey
ALTER TABLE `package_hotel_stays` DROP FOREIGN KEY `package_hotel_stays_hotel_id_fkey`;

-- DropIndex
DROP INDEX `package_flight_segments_airline_id_idx` ON `package_flight_segments`;

-- DropIndex
DROP INDEX `package_flight_segments_departure_id_idx` ON `package_flight_segments`;

-- DropIndex
DROP INDEX `package_flight_segments_destination_airport_id_idx` ON `package_flight_segments`;

-- DropIndex
DROP INDEX `package_flight_segments_origin_airport_id_idx` ON `package_flight_segments`;

-- DropIndex
DROP INDEX `package_hotel_stays_hotel_id_idx` ON `package_hotel_stays`;

-- AlterTable
ALTER TABLE `package_flight_segments` DROP COLUMN `airline_id`,
    DROP COLUMN `arrives_at_local`,
    DROP COLUMN `departure_id`,
    DROP COLUMN `destination_airport_id`,
    DROP COLUMN `flight_number`,
    DROP COLUMN `origin_airport_id`,
    ADD COLUMN `airline_name` VARCHAR(80) NOT NULL,
    ADD COLUMN `arrival_time` TIME(0) NULL,
    ADD COLUMN `package_id` VARCHAR(191) NOT NULL;

-- AlterTable
ALTER TABLE `package_hotel_stays` DROP COLUMN `hotel_id`,
    ADD COLUMN `city` VARCHAR(100) NULL,
    ADD COLUMN `hotel_name` VARCHAR(150) NOT NULL;

-- CreateIndex
CREATE INDEX `package_flight_segments_package_id_idx` ON `package_flight_segments`(`package_id`);

-- AddForeignKey
ALTER TABLE `package_flight_segments` ADD CONSTRAINT `package_flight_segments_package_id_fkey` FOREIGN KEY (`package_id`) REFERENCES `packages`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
