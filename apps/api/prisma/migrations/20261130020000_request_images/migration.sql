ALTER TABLE "File"
  ADD COLUMN "metadataStripped" BOOLEAN NOT NULL DEFAULT false;

CREATE TABLE "ServiceRequestImage" (
  "id" UUID NOT NULL,
  "requestId" UUID NOT NULL,
  "fileId" UUID NOT NULL,
  "position" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "ServiceRequestImage_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ServiceRequestImage_requestId_fileId_key" ON "ServiceRequestImage"("requestId", "fileId");
CREATE INDEX "ServiceRequestImage_requestId_position_idx" ON "ServiceRequestImage"("requestId", "position");

ALTER TABLE "ServiceRequestImage"
  ADD CONSTRAINT "ServiceRequestImage_requestId_fkey"
  FOREIGN KEY ("requestId") REFERENCES "ServiceRequest"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "ServiceRequestImage"
  ADD CONSTRAINT "ServiceRequestImage_fileId_fkey"
  FOREIGN KEY ("fileId") REFERENCES "File"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;
