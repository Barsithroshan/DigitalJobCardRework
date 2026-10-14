-- Link existing item masters to customers using the most recent job card
-- for each item when the item does not already have a customer.
WITH latest_item_customer AS (
  SELECT DISTINCT ON ("item_id")
    "item_id",
    "customer_id"
  FROM "job_cards"
  WHERE "customer_id" IS NOT NULL
  ORDER BY "item_id", "created_at" DESC
)
UPDATE "item_masters" AS item
SET "vendor_customer_id" = latest.customer_id
FROM latest_item_customer AS latest
WHERE item.id = latest.item_id
  AND item."vendor_customer_id" IS NULL;
