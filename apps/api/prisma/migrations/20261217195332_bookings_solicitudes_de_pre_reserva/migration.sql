-- CreateTable
CREATE TABLE `booking_requests` (
    `id` VARCHAR(191) NOT NULL,
    `status` ENUM('NEW', 'CONTACTED', 'CLOSED', 'DISCARDED') NOT NULL DEFAULT 'NEW',
    `package_id` VARCHAR(191) NULL,
    `package_slug` VARCHAR(160) NOT NULL,
    `package_title` VARCHAR(120) NOT NULL,
    `departure_id` VARCHAR(191) NOT NULL,
    `departure_date` DATE NOT NULL,
    `return_date` DATE NOT NULL,
    `departure_port` VARCHAR(160) NOT NULL,
    `nights` SMALLINT UNSIGNED NOT NULL,
    `cabin_category_id` VARCHAR(191) NULL,
    `cabin_name` VARCHAR(120) NULL,
    `adults` TINYINT UNSIGNED NOT NULL,
    `minors` TINYINT UNSIGNED NOT NULL,
    `documents` ENUM('US_VISA', 'PASSPORT_ONLY', 'US_VISA_AND_PASSPORT', 'NONE', 'NOT_SURE') NOT NULL,
    `traveler_type` ENUM('NEW', 'FREQUENT', 'TRAVEL_AGENT') NOT NULL,
    `full_name` VARCHAR(120) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `phone` VARCHAR(40) NOT NULL,
    `consent_at` DATETIME(3) NOT NULL,
    `ip` VARCHAR(45) NULL,
    `user_agent` VARCHAR(255) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `booking_requests_status_created_at_idx`(`status`, `created_at`),
    INDEX `booking_requests_created_at_idx`(`created_at`),
    INDEX `booking_requests_package_id_idx`(`package_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `booking_requests` ADD CONSTRAINT `booking_requests_package_id_fkey` FOREIGN KEY (`package_id`) REFERENCES `packages`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
