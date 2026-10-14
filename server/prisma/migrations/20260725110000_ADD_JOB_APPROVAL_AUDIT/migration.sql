ALTER TABLE "job_cards"
  ADD COLUMN IF NOT EXISTS "approved_by_id" TEXT,
  ADD COLUMN IF NOT EXISTS "approved_at" TIMESTAMP(3);

DO $$ BEGIN
  ALTER TABLE "job_cards"
    ADD CONSTRAINT "job_cards_approved_by_id_fkey"
    FOREIGN KEY ("approved_by_id") REFERENCES "users"("id")
    ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

CREATE INDEX IF NOT EXISTS "job_cards_approved_by_id_idx" ON "job_cards"("approved_by_id");
