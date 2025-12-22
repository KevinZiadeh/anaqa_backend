/*
  Warnings:

  - You are about to drop the column `country` on the `Store` table. All the data in the column will be lost.
  - You are about to drop the column `email` on the `Store` table. All the data in the column will be lost.
  - You are about to drop the column `postalCode` on the `Store` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "Store" DROP COLUMN "country",
DROP COLUMN "email",
DROP COLUMN "postalCode",
ADD COLUMN     "trendingScore" INTEGER NOT NULL DEFAULT 5;
