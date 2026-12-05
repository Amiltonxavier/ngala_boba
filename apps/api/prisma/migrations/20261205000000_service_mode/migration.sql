-- Where the service happens (establishment, domicile or both). Existing rows
-- default to the most common MVP case.
ALTER TABLE "Service" ADD COLUMN "serviceMode" VARCHAR(20) NOT NULL DEFAULT 'ESTABLISHMENT';
ALTER TABLE "ServiceRequest" ADD COLUMN "serviceMode" VARCHAR(20) NOT NULL DEFAULT 'ESTABLISHMENT';
