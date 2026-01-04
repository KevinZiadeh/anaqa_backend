/*
  Warnings:

  - The values [STAFFs] on the enum `UserRole` will be removed. If these variants are still used in the database, this will fail.
  - You are about to drop the column `isActive` on the `Store` table. All the data in the column will be lost.

*/
-- CreateEnum
CREATE TYPE "PaymentMethod" AS ENUM ('CASH', 'CASH_AND_CARD');

-- CreateEnum
CREATE TYPE "PaymentCurrency" AS ENUM ('LBP', 'USD');

-- AlterEnum
BEGIN;
CREATE TYPE "UserRole_new" AS ENUM ('CLIENT', 'STAFF', 'OWNER', 'ADMIN');
ALTER TABLE "public"."User" ALTER COLUMN "role" DROP DEFAULT;
ALTER TABLE "User" ALTER COLUMN "role" TYPE "UserRole_new" USING ("role"::text::"UserRole_new");
ALTER TYPE "UserRole" RENAME TO "UserRole_old";
ALTER TYPE "UserRole_new" RENAME TO "UserRole";
DROP TYPE "public"."UserRole_old";
ALTER TABLE "User" ALTER COLUMN "role" SET DEFAULT 'CLIENT';
COMMIT;

-- DropIndex
DROP INDEX "Store_isActive_idx";

-- AlterTable
ALTER TABLE "Booking" ADD COLUMN     "currency" "PaymentCurrency" NOT NULL DEFAULT 'USD',
ADD COLUMN     "totalPaid" DOUBLE PRECISION NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "Store" DROP COLUMN "isActive",
ADD COLUMN     "acceptedPaymentMethods" "PaymentMethod"[] DEFAULT ARRAY['CASH', 'CASH_AND_CARD']::"PaymentMethod"[],
ADD COLUMN     "isLive" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "isPaid" BOOLEAN NOT NULL DEFAULT false;

-- CreateIndex
CREATE INDEX "Store_isLive_idx" ON "Store"("isLive");

-- CreateIndex
CREATE INDEX "Store_isPaid_idx" ON "Store"("isPaid");
