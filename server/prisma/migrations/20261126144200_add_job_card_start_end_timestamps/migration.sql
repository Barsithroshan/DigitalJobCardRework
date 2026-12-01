-- AlterTable
ALTER TABLE "job_cards"
  ADD COLUMN IF NOT EXISTS "started_at" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "ended_at" TIMESTAMP(3);

