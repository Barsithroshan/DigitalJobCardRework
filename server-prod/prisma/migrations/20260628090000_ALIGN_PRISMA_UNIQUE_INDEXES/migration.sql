-- Align database unique indexes with Prisma @unique / @@unique fields.
-- Prisma upsert uses ON CONFLICT(column...), which requires a plain unique
-- or exclusion constraint on the same columns. Expression indexes such as
-- LOWER(email) cannot satisfy that ON CONFLICT target.

DROP INDEX IF EXISTS "users_email_key";
CREATE UNIQUE INDEX "users_email_key" ON "users" ("email");

DROP INDEX IF EXISTS "customers_customer_name_gst_number_key";
CREATE UNIQUE INDEX "customers_customer_name_gst_number_key" ON "customers" ("customer_name", "gst_number");

DROP INDEX IF EXISTS "machines_serial_number_key";
CREATE UNIQUE INDEX "machines_serial_number_key" ON "machines" ("serial_number");

DROP INDEX IF EXISTS "item_masters_item_name_key";
CREATE UNIQUE INDEX "item_masters_item_name_key" ON "item_masters" ("item_name");