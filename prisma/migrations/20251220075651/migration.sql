/*
  Warnings:

  - You are about to drop the column `group` on the `Service` table. All the data in the column will be lost.
  - You are about to drop the column `groupOrder` on the `Service` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[serviceGroupId,order]` on the table `Service` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `serviceGroupId` to the `Service` table without a default value. This is not possible if the table is not empty.

*/
-- DropIndex
DROP INDEX "Service_storeId_group_groupOrder_key";

-- DropIndex
DROP INDEX "Service_storeId_group_order_key";

-- AlterTable
ALTER TABLE "Service" DROP COLUMN "group",
DROP COLUMN "groupOrder",
ADD COLUMN     "serviceGroupId" TEXT NOT NULL;

-- CreateTable
CREATE TABLE "ServiceGroup" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL DEFAULT '_ungrouped',
    "order" INTEGER NOT NULL DEFAULT 0,
    "storeId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ServiceGroup_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ServiceGroup_storeId_idx" ON "ServiceGroup"("storeId");

-- CreateIndex
CREATE UNIQUE INDEX "ServiceGroup_storeId_order_key" ON "ServiceGroup"("storeId", "order");

-- CreateIndex
CREATE UNIQUE INDEX "ServiceGroup_storeId_name_key" ON "ServiceGroup"("storeId", "name");

-- CreateIndex
CREATE INDEX "Service_serviceGroupId_idx" ON "Service"("serviceGroupId");

-- CreateIndex
CREATE UNIQUE INDEX "Service_serviceGroupId_order_key" ON "Service"("serviceGroupId", "order");

-- AddForeignKey
ALTER TABLE "ServiceGroup" ADD CONSTRAINT "ServiceGroup_storeId_fkey" FOREIGN KEY ("storeId") REFERENCES "Store"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Service" ADD CONSTRAINT "Service_serviceGroupId_fkey" FOREIGN KEY ("serviceGroupId") REFERENCES "ServiceGroup"("id") ON DELETE CASCADE ON UPDATE CASCADE;
