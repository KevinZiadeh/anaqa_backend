/*
  Warnings:

  - You are about to drop the column `endTime` on the `Booking` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "Booking" DROP COLUMN "endTime",
ADD COLUMN     "duration" TEXT NOT NULL DEFAULT '30';
