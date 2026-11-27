-- Stable row counts used to prove that a restored dump matches the source.
-- Keep the order and the table list in sync with infra/scripts/db-backup.sh.
SELECT line
FROM (
  SELECT 1 AS ord, 'categories=' || count(*) AS line FROM "Category"
  UNION ALL SELECT 2, 'users=' || count(*) FROM "User"
  UNION ALL SELECT 3, 'providers=' || count(*) FROM "Provider"
  UNION ALL SELECT 4, 'services=' || count(*) FROM "Service"
  UNION ALL SELECT 5, 'bookings=' || count(*) FROM "Booking"
  UNION ALL SELECT 6, 'payments=' || count(*) FROM "Payment"
) counts
ORDER BY ord;
