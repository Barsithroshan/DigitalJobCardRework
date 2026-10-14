/*
  Warnings:

  - A unique constraint covering the columns `[job_card_number,revision]` on the table `job_cards` will be added. If there are existing duplicate values, this will fail.

*/
-- DropIndex
DROP INDEX "item_masters_vendor_customer_id_idx";

-- DropIndex
DROP INDEX "job_cards_approved_by_id_idx";

-- DropIndex
DROP INDEX "job_cards_assigned_operator_id_idx";

-- DropIndex
DROP INDEX "job_cards_completed_by_id_idx";

-- DropIndex
DROP INDEX "job_cards_customer_id_idx";

-- DropIndex
DROP INDEX "job_cards_date_idx";

-- DropIndex
DROP INDEX "job_cards_item_id_idx";

-- DropIndex
DROP INDEX "job_cards_machine_id_idx";

-- DropIndex
DROP INDEX "job_cards_status_idx";

-- AlterTable
ALTER TABLE "customers" ALTER COLUMN "updated_at" DROP DEFAULT;

-- AlterTable
ALTER TABLE "item_masters" ALTER COLUMN "updated_at" DROP DEFAULT;

-- AlterTable
ALTER TABLE "job_cards" ADD COLUMN     "dc_date" TIMESTAMP(3),
ADD COLUMN     "dc_number" TEXT,
ADD COLUMN     "inspection" TEXT,
ADD COLUMN     "is_latest_revision" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "parent_job_card_id" TEXT,
ADD COLUMN     "path_length" DECIMAL(12,4),
ADD COLUMN     "purchase_order_date" TIMESTAMP(3),
ADD COLUMN     "purchase_order_number" TEXT,
ADD COLUMN     "revision" TEXT NOT NULL DEFAULT 'A',
ALTER COLUMN "updated_at" DROP DEFAULT;

-- AlterTable
ALTER TABLE "machines" ALTER COLUMN "updated_at" DROP DEFAULT;

-- AlterTable
ALTER TABLE "users" ALTER COLUMN "updated_at" DROP DEFAULT;

-- CreateIndex
CREATE INDEX "job_cards_job_card_number_idx" ON "job_cards"("job_card_number");

-- CreateIndex
CREATE UNIQUE INDEX "job_cards_job_card_number_revision_key" ON "job_cards"("job_card_number", "revision");

-- AddForeignKey
ALTER TABLE "job_cards" ADD CONSTRAINT "job_cards_parent_job_card_id_fkey" FOREIGN KEY ("parent_job_card_id") REFERENCES "job_cards"("id") ON DELETE SET NULL ON UPDATE CASCADE;
