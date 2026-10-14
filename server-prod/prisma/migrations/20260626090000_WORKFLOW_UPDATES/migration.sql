-- Compatibility migration for workflow fields.
-- The initial normalized schema already creates these columns on job_cards.

ALTER TABLE "machines" ADD COLUMN IF NOT EXISTS "serial_number" TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS "machines_serial_number_key" ON "machines" ("serial_number") WHERE "serial_number" IS NOT NULL;

ALTER TABLE "job_cards" ADD COLUMN IF NOT EXISTS "setting_time_hours" DOUBLE PRECISION;
ALTER TABLE "job_cards" ADD COLUMN IF NOT EXISTS "loading_time_hours" DOUBLE PRECISION;
ALTER TABLE "job_cards" ADD COLUMN IF NOT EXISTS "sparking_time_hours" DOUBLE PRECISION;
ALTER TABLE "job_cards" ADD COLUMN IF NOT EXISTS "achieved_dimension" TEXT;