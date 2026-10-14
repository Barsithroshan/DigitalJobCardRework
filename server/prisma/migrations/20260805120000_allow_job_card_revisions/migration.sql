DROP INDEX IF EXISTS "job_cards_active_job_card_number_key";
DROP INDEX IF EXISTS "job_cards_job_card_number_key";

CREATE UNIQUE INDEX IF NOT EXISTS "job_cards_job_card_number_revision_key"
ON "job_cards" ("job_card_number", "revision");