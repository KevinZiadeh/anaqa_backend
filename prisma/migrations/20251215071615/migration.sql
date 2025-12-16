/*
  Warnings:

  - You are about to drop the column `startTime` on the `Booking` table. All the data in the column will be lost.
  - The `duration` column on the `Booking` table would be dropped and recreated. This will lead to data loss if there is data in the column.

*/
-- DropIndex
DROP INDEX "Booking_date_startTime_idx";

-- AlterTable
ALTER TABLE "Booking" DROP COLUMN "startTime",
DROP COLUMN "duration",
ADD COLUMN     "duration" INTEGER NOT NULL DEFAULT 30;

-- CreateIndex
CREATE INDEX "Booking_serviceId_idx" ON "Booking"("serviceId");

-- CreateIndex
CREATE INDEX "Booking_date_duration_idx" ON "Booking"("date", "duration");
