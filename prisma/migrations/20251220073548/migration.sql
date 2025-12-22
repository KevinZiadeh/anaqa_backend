/*
  Warnings:

  - Made the column `group` on table `Service` required. This step will fail if there are existing NULL values in that column.

*/
-- AlterTable
ALTER TABLE "Service" ALTER COLUMN "group" SET NOT NULL,
ALTER COLUMN "group" SET DEFAULT '_ungrouped';
