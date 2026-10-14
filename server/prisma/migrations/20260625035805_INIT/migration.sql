-- Normalized schema for the Digital Job Card System.
-- Recommended PostgreSQL database name: digital_job_card_system

-- CreateEnum
CREATE TYPE "Role" AS ENUM ('SUPER_ADMIN', 'ADMIN', 'OPERATOR');

-- CreateEnum
CREATE TYPE "UserStatus" AS ENUM ('ACTIVE', 'INACTIVE');

-- CreateEnum
CREATE TYPE "JobStatus" AS ENUM ('CREATED', 'ASSIGNED', 'RUNNING', 'PAUSED', 'COMPLETED', 'INSPECTION', 'APPROVED', 'REWORK', 'REJECTED');

-- Master: application users and shop-floor operators
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "full_name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "role" "Role" NOT NULL,
    "status" "UserStatus" NOT NULL DEFAULT 'ACTIVE',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- Master: customers. Job cards store customer_id only.
CREATE TABLE "customers" (
    "id" TEXT NOT NULL,
    "customer_name" TEXT NOT NULL,
    "contact_person" TEXT,
    "phone" TEXT,
    "address" TEXT,
    "gst_number" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "customers_pkey" PRIMARY KEY ("id")
);

-- Master: machines. Job cards store machine_id only.
CREATE TABLE "machines" (
    "id" TEXT NOT NULL,
    "machine_name" TEXT NOT NULL,
    "machine_number" TEXT NOT NULL,
    "machine_type" TEXT,
    "serial_number" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "machines_pkey" PRIMARY KEY ("id")
);

-- Master: reusable item/raw-material identity. Job-specific drawing/material values stay on job_cards.
CREATE TABLE "item_masters" (
    "id" TEXT NOT NULL,
    "item_code" TEXT NOT NULL,
    "item_name" TEXT NOT NULL,
    "vendor_customer_id" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "item_masters_pkey" PRIMARY KEY ("id")
);

-- Transaction: one job card references master IDs and stores only job-specific values.
CREATE TABLE "job_cards" (
    "id" TEXT NOT NULL,
    "job_card_number" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "quantity" INTEGER NOT NULL DEFAULT 1,
    "drawing_number" TEXT,
    "material_grade" TEXT,
    "raw_material_size" TEXT,
    "required_dimension" TEXT,
    "thickness" TEXT,
    "unit_of_measure" TEXT NOT NULL DEFAULT 'NOS',
    "program_number" TEXT,
    "instructions" TEXT,
    "remarks" TEXT,
    "status" "JobStatus" NOT NULL DEFAULT 'CREATED',
    "setting_time_hours" DOUBLE PRECISION,
    "loading_time_hours" DOUBLE PRECISION,
    "sparking_time_hours" DOUBLE PRECISION,
    "setting_time_on_hours" DOUBLE PRECISION,
    "setting_time_off_hours" DOUBLE PRECISION,
    "setting_time_mean_hours" DOUBLE PRECISION,
    "loading_time_on_hours" DOUBLE PRECISION,
    "loading_time_off_hours" DOUBLE PRECISION,
    "loading_time_mean_hours" DOUBLE PRECISION,
    "sparking_time_on_hours" DOUBLE PRECISION,
    "sparking_time_off_hours" DOUBLE PRECISION,
    "sparking_time_mean_hours" DOUBLE PRECISION,
    "achieved_dimension" TEXT,
    "customer_id" TEXT,
    "item_id" TEXT NOT NULL,
    "assigned_operator_id" TEXT,
    "machine_id" TEXT,
    "created_by_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "job_cards_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "job_cards_quantity_positive_check" CHECK ("quantity" > 0),
    CONSTRAINT "job_cards_setting_time_non_negative_check" CHECK ("setting_time_hours" IS NULL OR "setting_time_hours" >= 0),
    CONSTRAINT "job_cards_loading_time_non_negative_check" CHECK ("loading_time_hours" IS NULL OR "loading_time_hours" >= 0),
    CONSTRAINT "job_cards_sparking_time_non_negative_check" CHECK ("sparking_time_hours" IS NULL OR "sparking_time_hours" >= 0),
    CONSTRAINT "job_cards_setting_time_mean_non_negative_check" CHECK ("setting_time_mean_hours" IS NULL OR "setting_time_mean_hours" >= 0),
    CONSTRAINT "job_cards_loading_time_mean_non_negative_check" CHECK ("loading_time_mean_hours" IS NULL OR "loading_time_mean_hours" >= 0),
    CONSTRAINT "job_cards_sparking_time_mean_non_negative_check" CHECK ("sparking_time_mean_hours" IS NULL OR "sparking_time_mean_hours" >= 0)
);

-- Uniqueness for master tables. Indexes match Prisma unique constraints used by upsert operations.
CREATE UNIQUE INDEX "users_email_key" ON "users" ("email");
CREATE UNIQUE INDEX "customers_customer_name_gst_number_key" ON "customers" ("customer_name", "gst_number");
CREATE UNIQUE INDEX "machines_machine_number_key" ON "machines" ("machine_number");
CREATE UNIQUE INDEX "machines_serial_number_key" ON "machines" ("serial_number");
CREATE UNIQUE INDEX "item_masters_item_code_key" ON "item_masters" ("item_code");
CREATE UNIQUE INDEX "item_masters_item_name_key" ON "item_masters" ("item_name");
CREATE INDEX "item_masters_vendor_customer_id_idx" ON "item_masters" ("vendor_customer_id");
CREATE UNIQUE INDEX "job_cards_job_card_number_key" ON "job_cards" ("job_card_number");

-- Lookup indexes for day-to-day job-card filtering.
CREATE INDEX "job_cards_customer_id_idx" ON "job_cards" ("customer_id");
CREATE INDEX "job_cards_item_id_idx" ON "job_cards" ("item_id");
CREATE INDEX "job_cards_machine_id_idx" ON "job_cards" ("machine_id");
CREATE INDEX "job_cards_assigned_operator_id_idx" ON "job_cards" ("assigned_operator_id");
CREATE INDEX "job_cards_status_idx" ON "job_cards" ("status");
CREATE INDEX "job_cards_date_idx" ON "job_cards" ("date");

-- Foreign keys keep job cards normalized and prevent orphan references.
ALTER TABLE "item_masters" ADD CONSTRAINT "item_masters_vendor_customer_id_fkey" FOREIGN KEY ("vendor_customer_id") REFERENCES "customers"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "job_cards" ADD CONSTRAINT "job_cards_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "customers"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "job_cards" ADD CONSTRAINT "job_cards_item_id_fkey" FOREIGN KEY ("item_id") REFERENCES "item_masters"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "job_cards" ADD CONSTRAINT "job_cards_assigned_operator_id_fkey" FOREIGN KEY ("assigned_operator_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "job_cards" ADD CONSTRAINT "job_cards_machine_id_fkey" FOREIGN KEY ("machine_id") REFERENCES "machines"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "job_cards" ADD CONSTRAINT "job_cards_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

