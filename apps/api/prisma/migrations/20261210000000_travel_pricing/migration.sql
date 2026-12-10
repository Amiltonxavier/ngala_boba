-- Travel pricing configuration and service price history.
ALTER TABLE "Service" ADD COLUMN "homeSurchargePercent" DECIMAL(5,2) NOT NULL DEFAULT 0;

ALTER TABLE "Booking" ADD COLUMN "agreedBasePriceKz" DECIMAL(19,4) NOT NULL DEFAULT 0;
ALTER TABLE "Booking" ADD COLUMN "homeSurchargePercent" DECIMAL(5,2) NOT NULL DEFAULT 0;
ALTER TABLE "Booking" ADD COLUMN "homeSurchargeValue" DECIMAL(19,4) NOT NULL DEFAULT 0;
ALTER TABLE "Booking" ADD COLUMN "distanceKm" DECIMAL(10,2);
ALTER TABLE "Booking" ADD COLUMN "appliedTierKm" INTEGER;
ALTER TABLE "Booking" ADD COLUMN "currency" VARCHAR(8) NOT NULL DEFAULT 'AOA';
ALTER TABLE "Booking" ADD COLUMN "serviceAddress" VARCHAR(300);
ALTER TABLE "Booking" ADD COLUMN "serviceLatitude" DECIMAL(9,6);
ALTER TABLE "Booking" ADD COLUMN "serviceLongitude" DECIMAL(9,6);

CREATE TABLE "ProviderTravelConfig" (
  "providerId" UUID PRIMARY KEY,
  "baseLatitude" DECIMAL(9,6) NOT NULL,
  "baseLongitude" DECIMAL(9,6) NOT NULL,
  "maxRadiusKm" INTEGER NOT NULL,
  "minValueKz" DECIMAL(19,4),
  "distanceFactor" DECIMAL(5,2) NOT NULL DEFAULT 1.3,
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ProviderTravelConfig_providerId_fkey" FOREIGN KEY ("providerId") REFERENCES "Provider"("id") ON DELETE CASCADE
);

CREATE TABLE "ProviderTravelTier" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "providerId" UUID NOT NULL,
  "distanceUpToKm" INTEGER NOT NULL,
  "feeKz" DECIMAL(19,4) NOT NULL,
  CONSTRAINT "ProviderTravelTier_providerId_fkey" FOREIGN KEY ("providerId") REFERENCES "Provider"("id") ON DELETE CASCADE,
  CONSTRAINT "ProviderTravelTier_providerId_distanceUpToKm_key" UNIQUE ("providerId", "distanceUpToKm")
);
CREATE INDEX "ProviderTravelTier_providerId_idx" ON "ProviderTravelTier"("providerId");

CREATE TABLE "ServicePriceHistory" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "serviceId" UUID NOT NULL,
  "basePriceKz" DECIMAL(19,4) NOT NULL,
  "homeSurchargePercent" DECIMAL(5,2) NOT NULL,
  "serviceMode" VARCHAR(20) NOT NULL,
  "changedBy" UUID,
  "changedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ServicePriceHistory_serviceId_fkey" FOREIGN KEY ("serviceId") REFERENCES "Service"("id") ON DELETE CASCADE
);
CREATE INDEX "ServicePriceHistory_serviceId_changedAt_idx" ON "ServicePriceHistory"("serviceId", "changedAt");
