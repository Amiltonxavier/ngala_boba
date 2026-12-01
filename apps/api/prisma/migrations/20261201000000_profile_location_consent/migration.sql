ALTER TABLE "UserProfile"
  ADD COLUMN "locationConsentAt" TIMESTAMPTZ(3),
  ADD COLUMN "locationSource" VARCHAR(20),
  ADD COLUMN "locationRevokedAt" TIMESTAMPTZ(3);

-- Accounts that already had a saved discovery location consented to it before
-- this migration; use the last profile update as the best available date.
UPDATE "UserProfile"
SET "locationConsentAt" = "updatedAt",
    "locationSource" = 'manual'
WHERE "city" IS NOT NULL OR "neighborhood" IS NOT NULL;
