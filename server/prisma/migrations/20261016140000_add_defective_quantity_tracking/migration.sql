-- AlterTable
ALTER TABLE "job_cards" ADD COLUMN IF NOT EXISTS "defective_quantity" INTEGER DEFAULT 0;

-- AlterTable
ALTER TABLE "job_quantity_entries" ADD COLUMN IF NOT EXISTS "is_defective" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "job_quantity_entries" ADD COLUMN IF NOT EXISTS "defect_remark" TEXT;
