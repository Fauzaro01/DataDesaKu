-- Add Desa model and multi-desa support

-- Create Desa table
CREATE TABLE `desa` (
    `id` INT NOT NULL AUTO_INCREMENT,
    `nama` VARCHAR(191) NOT NULL,
    `kode` VARCHAR(191) NOT NULL,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Create unique index on desa.kode
CREATE UNIQUE INDEX `desa_kode_key` ON `desa`(`kode`);

-- Create index on desa.isActive
CREATE INDEX `desa_isActive_idx` ON `desa`(`isActive`);

-- Insert default desa
INSERT INTO `desa` (`id`, `nama`, `kode`, `isActive`, `createdAt`, `updatedAt`) 
VALUES (1, 'Desa Default', 'DEFAULT', true, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3))
ON DUPLICATE KEY UPDATE `updatedAt` = CURRENT_TIMESTAMP(3);

-- Add desaId to users table
ALTER TABLE `users` ADD COLUMN `desaId` INT NOT NULL DEFAULT 1;

-- Add foreign key and index for users.desaId
ALTER TABLE `users` ADD CONSTRAINT `users_desaId_fkey` FOREIGN KEY (`desaId`) REFERENCES `desa`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
CREATE INDEX `users_desaId_idx` ON `users`(`desaId`);

-- Add desaId to penduduk table
ALTER TABLE `penduduk` ADD COLUMN `desaId` INT NOT NULL DEFAULT 1;

-- Add foreign key and index for penduduk.desaId
ALTER TABLE `penduduk` ADD CONSTRAINT `penduduk_desaId_fkey` FOREIGN KEY (`desaId`) REFERENCES `desa`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
CREATE INDEX `penduduk_desaId_idx` ON `penduduk`(`desaId`);

-- Update existing index to include desaId
DROP INDEX `penduduk_deletedAt_uidKartu_idx` ON `penduduk`;
CREATE INDEX `penduduk_desaId_deletedAt_uidKartu_idx` ON `penduduk`(`desaId`, `deletedAt`, `uidKartu`);

-- Add desaId to pengajuan_penduduk table
ALTER TABLE `pengajuan_penduduk` ADD COLUMN `desaId` INT NOT NULL DEFAULT 1;

-- Add foreign key and index for pengajuan_penduduk.desaId
ALTER TABLE `pengajuan_penduduk` ADD CONSTRAINT `pengajuan_penduduk_desaId_fkey` FOREIGN KEY (`desaId`) REFERENCES `desa`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
CREATE INDEX `pengajuan_penduduk_desaId_idx` ON `pengajuan_penduduk`(`desaId`);

-- Add desaId to info_desa table
ALTER TABLE `info_desa` ADD COLUMN `desaId` INT NOT NULL DEFAULT 1;

-- Add foreign key and unique index for info_desa.desaId
ALTER TABLE `info_desa` ADD CONSTRAINT `info_desa_desaId_fkey` FOREIGN KEY (`desaId`) REFERENCES `desa`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
CREATE UNIQUE INDEX `info_desa_desaId_key` ON `info_desa`(`desaId`);

-- Add desaId to activity_logs table
ALTER TABLE `activity_logs` ADD COLUMN `desaId` INT NOT NULL DEFAULT 1;

-- Add foreign key and index for activity_logs.desaId
ALTER TABLE `activity_logs` ADD CONSTRAINT `activity_logs_desaId_fkey` FOREIGN KEY (`desaId`) REFERENCES `desa`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
CREATE INDEX `activity_logs_desaId_idx` ON `activity_logs`(`desaId`);