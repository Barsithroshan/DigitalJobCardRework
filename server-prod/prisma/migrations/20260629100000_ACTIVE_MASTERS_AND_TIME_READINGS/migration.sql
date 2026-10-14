-- Add master active flags and ON/OFF/MEAN timing readings.

ALTER TABLE "customers" ADD COLUMN IF NOT EXISTS "is_active" BOOLEAN NOT NULL DEFAULT true;

ALTER TABLE "job_cards" ADD COLUMN IF NOT EXISTS "setting_time_on_hours" DOUBLE PRECISION;
ALTER TABLE "job_cards" ADD COLUMN IF NOT EXISTS "setting_time_off_hours" DOUBLE PRECISION;
ALTER TABLE "job_cards" ADD COLUMN IF NOT EXISTS "setting_time_mean_hours" DOUBLE PRECISION;
ALTER TABLE "job_cards" ADD COLUMN IF NOT EXISTS "loading_time_on_hours" DOUBLE PRECISION;
ALTER TABLE "job_cards" ADD COLUMN IF NOT EXISTS "loading_time_off_hours" DOUBLE PRECISION;
ALTER TABLE "job_cards" ADD COLUMN IF NOT EXISTS "loading_time_mean_hours" DOUBLE PRECISION;
ALTER TABLE "job_cards" ADD COLUMN IF NOT EXISTS "sparking_time_on_hours" DOUBLE PRECISION;
ALTER TABLE "job_cards" ADD COLUMN IF NOT EXISTS "sparking_time_off_hours" DOUBLE PRECISION;
ALTER TABLE "job_cards" ADD COLUMN IF NOT EXISTS "sparking_time_mean_hours" DOUBLE PRECISION;

UPDATE "job_cards"
SET "setting_time_mean_hours" = "setting_time_hours"
WHERE "setting_time_mean_hours" IS NULL AND "setting_time_hours" IS NOT NULL;

UPDATE "job_cards"
SET "loading_time_mean_hours" = "loading_time_hours"
WHERE "loading_time_mean_hours" IS NULL AND "loading_time_hours" IS NOT NULL;

UPDATE "job_cards"
SET "sparking_time_mean_hours" = "sparking_time_hours"
WHERE "sparking_time_mean_hours" IS NULL AND "sparking_time_hours" IS NOT NULL;

ALTER TABLE "job_cards" DROP CONSTRAINT IF EXISTS "job_cards_setting_time_mean_non_negative_check";
ALTER TABLE "job_cards" DROP CONSTRAINT IF EXISTS "job_cards_loading_time_mean_non_negative_check";
ALTER TABLE "job_cards" DROP CONSTRAINT IF EXISTS "job_cards_sparking_time_mean_non_negative_check";

ALTER TABLE "job_cards" ADD CONSTRAINT "job_cards_setting_time_mean_non_negative_check" CHECK ("setting_time_mean_hours" IS NULL OR "setting_time_mean_hours" >= 0);
ALTER TABLE "job_cards" ADD CONSTRAINT "job_cards_loading_time_mean_non_negative_check" CHECK ("loading_time_mean_hours" IS NULL OR "loading_time_mean_hours" >= 0);
ALTER TABLE "job_cards" ADD CONSTRAINT "job_cards_sparking_time_mean_non_negative_check" CHECK ("sparking_time_mean_hours" IS NULL OR "sparking_time_mean_hours" >= 0);