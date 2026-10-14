CREATE UNIQUE INDEX IF NOT EXISTS "job_cards_active_job_card_number_key"
ON "job_cards" ("job_card_number")
WHERE "status" <> 'CANCELLED';
