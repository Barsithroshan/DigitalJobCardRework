-- Store job card operation durations as decimal hours.
-- Example: 15 minutes = 0.25, 30 minutes = 0.5.

ALTER TABLE "job_cards" ADD COLUMN IF NOT EXISTS "setting_time_hours" DOUBLE PRECISION;
ALTER TABLE "job_cards" ADD COLUMN IF NOT EXISTS "loading_time_hours" DOUBLE PRECISION;
ALTER TABLE "job_cards" ADD COLUMN IF NOT EXISTS "sparking_time_hours" DOUBLE PRECISION;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'job_cards' AND column_name = 'setting_time_mins'
  ) THEN
    EXECUTE 'UPDATE "job_cards" SET "setting_time_hours" = "setting_time_mins"::double precision / 60 WHERE "setting_time_hours" IS NULL AND "setting_time_mins" IS NOT NULL';
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'job_cards' AND column_name = 'loading_time_mins'
  ) THEN
    EXECUTE 'UPDATE "job_cards" SET "loading_time_hours" = "loading_time_mins"::double precision / 60 WHERE "loading_time_hours" IS NULL AND "loading_time_mins" IS NOT NULL';
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'job_cards' AND column_name = 'sparking_time_mins'
  ) THEN
    EXECUTE 'UPDATE "job_cards" SET "sparking_time_hours" = "sparking_time_mins"::double precision / 60 WHERE "sparking_time_hours" IS NULL AND "sparking_time_mins" IS NOT NULL';
  END IF;
END $$;

ALTER TABLE "job_cards" DROP CONSTRAINT IF EXISTS "job_cards_setting_time_non_negative_check";
ALTER TABLE "job_cards" DROP CONSTRAINT IF EXISTS "job_cards_loading_time_non_negative_check";
ALTER TABLE "job_cards" DROP CONSTRAINT IF EXISTS "job_cards_sparking_time_non_negative_check";

ALTER TABLE "job_cards" ADD CONSTRAINT "job_cards_setting_time_non_negative_check" CHECK ("setting_time_hours" IS NULL OR "setting_time_hours" >= 0);
ALTER TABLE "job_cards" ADD CONSTRAINT "job_cards_loading_time_non_negative_check" CHECK ("loading_time_hours" IS NULL OR "loading_time_hours" >= 0);
ALTER TABLE "job_cards" ADD CONSTRAINT "job_cards_sparking_time_non_negative_check" CHECK ("sparking_time_hours" IS NULL OR "sparking_time_hours" >= 0);

ALTER TABLE "job_cards" DROP COLUMN IF EXISTS "setting_start_time";
ALTER TABLE "job_cards" DROP COLUMN IF EXISTS "setting_end_time";
ALTER TABLE "job_cards" DROP COLUMN IF EXISTS "loading_start_time";
ALTER TABLE "job_cards" DROP COLUMN IF EXISTS "loading_end_time";
ALTER TABLE "job_cards" DROP COLUMN IF EXISTS "sparking_start_time";
ALTER TABLE "job_cards" DROP COLUMN IF EXISTS "sparking_end_time";
ALTER TABLE "job_cards" DROP COLUMN IF EXISTS "setting_time_mins";
ALTER TABLE "job_cards" DROP COLUMN IF EXISTS "loading_time_mins";
ALTER TABLE "job_cards" DROP COLUMN IF EXISTS "sparking_time_mins";