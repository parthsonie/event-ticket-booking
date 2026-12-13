/*
  Warnings:

  - You are about to drop the column `expiresAt` on the `order` table. All the data in the column will be lost.
  - You are about to drop the column `updatedAt` on the `order` table. All the data in the column will be lost.
  - You are about to alter the column `status` on the `order` table. The data in that column could be lost. The data in that column will be cast from `Enum(EnumId(1))` to `VarChar(191)`.
  - You are about to drop the `payment` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `refund` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `seathold` table. If the table is not empty, all the data it contains will be lost.
  - Added the required column `paymentMethod` to the `Order` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE `payment` DROP FOREIGN KEY `Payment_orderId_fkey`;

-- DropForeignKey
ALTER TABLE `refund` DROP FOREIGN KEY `Refund_bookingId_fkey`;

-- DropForeignKey
ALTER TABLE `refund` DROP FOREIGN KEY `Refund_orderId_fkey`;

-- DropForeignKey
ALTER TABLE `seathold` DROP FOREIGN KEY `SeatHold_eventId_fkey`;

-- DropForeignKey
ALTER TABLE `seathold` DROP FOREIGN KEY `SeatHold_orderId_fkey`;

-- DropIndex
DROP INDEX `Order_expiresAt_idx` ON `order`;

-- AlterTable
ALTER TABLE `order` DROP COLUMN `expiresAt`,
    DROP COLUMN `updatedAt`,
    ADD COLUMN `paymentMethod` VARCHAR(191) NOT NULL,
    MODIFY `status` VARCHAR(191) NOT NULL DEFAULT 'CONFIRMED';

-- DropTable
DROP TABLE `payment`;

-- DropTable
DROP TABLE `refund`;

-- DropTable
DROP TABLE `seathold`;
