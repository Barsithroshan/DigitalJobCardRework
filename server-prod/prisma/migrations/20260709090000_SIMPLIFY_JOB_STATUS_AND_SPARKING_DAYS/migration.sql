-- Restrict job cards to the requested workflow and replace sparking dates
-- with machine day-counter readings.

ALTER TABLE "job_cards"
ADD COLUMN IF NOT EXISTS "sparking_time_on_days" INTEGER,
ADD COLUMN IF NOT EXISTS "sparking_time_off_days" INTEGER;

ALTER TABLE "job_cards" DROP COLUMN IF EXISTS "sparking_time_on_date";
ALTER TABLE "job_cards" DROP COLUMN IF EXISTS "sparking_time_off_date";

ALTER TABLE "job_cards" DROP CONSTRAINT IF EXISTS "job_cards_sparking_time_on_days_non_negative_check";
ALTER TABLE "job_cards" DROP CONSTRAINT IF EXISTS "job_cards_sparking_time_off_days_non_negative_check";
ALTER TABLE "job_cards" ADD CONSTRAINT "job_cards_sparking_time_on_days_non_negative_check" CHECK ("sparking_time_on_days" IS NULL OR "sparking_time_on_days" >= 0);
ALTER TABLE "job_cards" ADD CONSTRAINT "job_cards_sparking_time_off_days_non_negative_check" CHECK ("sparking_time_off_days" IS NULL OR "sparking_time_off_days" >= 0);

CREATE TYPE "JobStatus_new" AS ENUM ('ASSIGNED', 'IN_PROGRESS', 'COMPLETED');

ALTER TABLE "job_cards" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "job_cards"
ALTER COLUMN "status" TYPE "JobStatus_new"
USING (
  CASE
    WHEN "status"::text IN ('COMPLETED', 'INSPECTION', 'APPROVED') THEN 'COMPLETED'
    WHEN "status"::text IN ('RUNNING', 'PAUSED', 'REWORK', 'REJECTED') THEN 'IN_PROGRESS'
    ELSE 'ASSIGNED'
  END
)::"JobStatus_new";

DROP TYPE "JobStatus";
ALTER TYPE "JobStatus_new" RENAME TO "JobStatus";
ALTER TABLE "job_cards" ALTER COLUMN "status" SET DEFAULT 'ASSIGNED';
