/*
  Warnings:

  - The values [CASH_AND_CARD] on the enum `PaymentMethod` will be removed. If these variants are still used in the database, this will fail.

*/
-- AlterEnum
BEGIN;
CREATE TYPE "PaymentMethod_new" AS ENUM ('CASH', 'CARD');
ALTER TABLE "public"."Store" ALTER COLUMN "acceptedPaymentMethods" DROP DEFAULT;
ALTER TABLE "Store" ALTER COLUMN "acceptedPaymentMethods" TYPE "PaymentMethod_new"[] USING ("acceptedPaymentMethods"::text::"PaymentMethod_new"[]);
ALTER TYPE "PaymentMethod" RENAME TO "PaymentMethod_old";
ALTER TYPE "PaymentMethod_new" RENAME TO "PaymentMethod";
DROP TYPE "public"."PaymentMethod_old";
ALTER TABLE "Store" ALTER COLUMN "acceptedPaymentMethods" SET DEFAULT ARRAY['CASH']::"PaymentMethod"[];
COMMIT;

-- AlterTable
ALTER TABLE "Store" ALTER COLUMN "acceptedPaymentMethods" SET DEFAULT ARRAY['CASH']::"PaymentMethod"[];
