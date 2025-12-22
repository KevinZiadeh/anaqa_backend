/*
  Warnings:

  - A unique constraint covering the columns `[storeId,group,groupOrder]` on the table `Service` will be added. If there are existing duplicate values, this will fail.

*/
-- DropIndex
DROP INDEX "Service_storeId_groupOrder_key";

-- CreateIndex
CREATE UNIQUE INDEX "Service_storeId_group_groupOrder_key" ON "Service"("storeId", "group", "groupOrder");
