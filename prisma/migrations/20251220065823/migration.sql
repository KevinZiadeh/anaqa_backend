/*
  Warnings:

  - The values [HAIRCUT,COLORING,STYLING,BEARD,SHAVING,MANICURE,PEDICURE,MASSAGE,FACIAL,WAXING,OTHER] on the enum `ServiceCategory` will be removed. If these variants are still used in the database, this will fail.
  - You are about to drop the column `city` on the `Store` table. All the data in the column will be lost.
  - You are about to drop the column `type` on the `Store` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[storeId,groupOrder]` on the table `Service` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[storeId,group,order]` on the table `Service` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterEnum
BEGIN;
CREATE TYPE "ServiceCategory_new" AS ENUM ('BARBER', 'HAIRSTYLIST', 'NAILS', 'MAKEUP', 'SPA');
ALTER TABLE "Service" ALTER COLUMN "category" TYPE "ServiceCategory_new" USING ("category"::text::"ServiceCategory_new");
ALTER TYPE "ServiceCategory" RENAME TO "ServiceCategory_old";
ALTER TYPE "ServiceCategory_new" RENAME TO "ServiceCategory";
DROP TYPE "public"."ServiceCategory_old";
COMMIT;

-- AlterEnum
ALTER TYPE "UserRole" ADD VALUE 'STAFFs';

-- DropIndex
DROP INDEX "Store_city_idx";

-- DropIndex
DROP INDEX "Store_type_idx";

-- AlterTable
ALTER TABLE "Service" ADD COLUMN     "featureOrder" INTEGER,
ADD COLUMN     "group" TEXT,
ADD COLUMN     "groupOrder" INTEGER,
ADD COLUMN     "isFeatured" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "order" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "Store" DROP COLUMN "city",
DROP COLUMN "type";

-- DropEnum
DROP TYPE "StoreType";

-- CreateIndex
CREATE UNIQUE INDEX "Service_storeId_groupOrder_key" ON "Service"("storeId", "groupOrder");

-- CreateIndex
CREATE UNIQUE INDEX "Service_storeId_group_order_key" ON "Service"("storeId", "group", "order");
