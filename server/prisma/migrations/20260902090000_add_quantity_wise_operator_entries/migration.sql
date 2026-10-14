CREATE TABLE "job_quantity_entries" (
    "id" TEXT NOT NULL,
    "job_card_id" TEXT NOT NULL,
    "quantity_number" INTEGER NOT NULL,

    "setting_time_on_hours" DOUBLE PRECISION,
    "setting_time_off_hours" DOUBLE PRECISION,
    "setting_time_mean_hours" DOUBLE PRECISION,

    "loading_time_on_hours" DOUBLE PRECISION,
    "loading_time_off_hours" DOUBLE PRECISION,
    "loading_time_mean_hours" DOUBLE PRECISION,

    "sparking_time_on_days" INTEGER,
    "sparking_time_off_days" INTEGER,
    "sparking_time_on_hours" DOUBLE PRECISION,
    "sparking_time_off_hours" DOUBLE PRECISION,
    "sparking_time_mean_hours" DOUBLE PRECISION,

    "achieved_dimension" TEXT,
    "remarks" TEXT,

    "completed_by_id" TEXT,
    "completed_at" TIMESTAMP(3),

    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "job_quantity_entries_pkey"
        PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "job_quantity_entries_job_card_id_quantity_number_key"
ON "job_quantity_entries"("job_card_id", "quantity_number");

CREATE INDEX "job_quantity_entries_job_card_id_idx"
ON "job_quantity_entries"("job_card_id");

CREATE INDEX "job_quantity_entries_completed_by_id_idx"
ON "job_quantity_entries"("completed_by_id");

ALTER TABLE "job_quantity_entries"
ADD CONSTRAINT "job_quantity_entries_job_card_id_fkey"
FOREIGN KEY ("job_card_id")
REFERENCES "job_cards"("id")
ON DELETE CASCADE
ON UPDATE CASCADE;

ALTER TABLE "job_quantity_entries"
ADD CONSTRAINT "job_quantity_entries_completed_by_id_fkey"
FOREIGN KEY ("completed_by_id")
REFERENCES "users"("id")
ON DELETE SET NULL
ON UPDATE CASCADE;