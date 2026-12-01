-- AlterEnum
ALTER TYPE "JobStatus" ADD VALUE IF NOT EXISTS 'WAITING_FOR_REVIEW';

-- AlterTable
ALTER TABLE "job_cards" ADD COLUMN IF NOT EXISTS "is_rework_resolved" BOOLEAN NOT NULL DEFAULT false;

-- CreateIndex
CREATE INDEX IF NOT EXISTS "job_cards_parent_job_card_id_idx" ON "job_cards"("parent_job_card_id");
