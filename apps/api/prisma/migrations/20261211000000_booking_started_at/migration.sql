ALTER TABLE "Booking"
  ADD COLUMN "startedAt" TIMESTAMPTZ(3),
  ADD COLUMN "estimatedDurationMinutes" INTEGER,
  ADD COLUMN "actualDurationMinutes" INTEGER,
  ADD COLUMN "durationDeltaMinutes" INTEGER,
  ADD COLUMN "executionResult" VARCHAR(20);

-- Backfill startedAt for bookings already in progress/completed from history when available.
UPDATE "Booking" b
SET "startedAt" = h."createdAt"
FROM (
  SELECT DISTINCT ON ("bookingId") "bookingId", "createdAt"
  FROM "BookingStatusHistory"
  WHERE "toStatus" = 'in_progress'
  ORDER BY "bookingId", "createdAt" ASC
) h
WHERE b.id = h."bookingId" AND b."startedAt" IS NULL;

-- Backfill estimated duration from scheduled window.
UPDATE "Booking"
SET "estimatedDurationMinutes" = GREATEST(1, ROUND(EXTRACT(EPOCH FROM ("endsAt" - "startsAt")) / 60)::int)
WHERE "estimatedDurationMinutes" IS NULL;

-- Backfill actual duration where we know start and completion.
UPDATE "Booking"
SET "actualDurationMinutes" = GREATEST(1, ROUND(EXTRACT(EPOCH FROM ("completedAt" - "startedAt")) / 60)::int)
WHERE "startedAt" IS NOT NULL AND "completedAt" IS NOT NULL AND "actualDurationMinutes" IS NULL;

UPDATE "Booking"
SET "durationDeltaMinutes" = "actualDurationMinutes" - "estimatedDurationMinutes"
WHERE "actualDurationMinutes" IS NOT NULL AND "estimatedDurationMinutes" IS NOT NULL AND "durationDeltaMinutes" IS NULL;

UPDATE "Booking"
SET "executionResult" = CASE WHEN "durationDeltaMinutes" > 0 THEN 'overdue' ELSE 'within_time' END
WHERE "durationDeltaMinutes" IS NOT NULL AND "executionResult" IS NULL;
