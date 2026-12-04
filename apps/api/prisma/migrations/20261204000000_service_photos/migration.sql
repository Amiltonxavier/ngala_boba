-- Photographs shown on a service, uploaded by the provider.
ALTER TABLE "Service" ADD COLUMN "photos" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
