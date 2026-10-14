ALTER TYPE "JobStatus" ADD VALUE IF NOT EXISTS 'CANCELLED';

DROP INDEX IF EXISTS "job_cards_job_card_number_key";
