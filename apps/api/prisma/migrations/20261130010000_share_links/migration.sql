CREATE TABLE "ShareLink" (
  "id" UUID NOT NULL,
  "ownerId" UUID NOT NULL,
  "kind" VARCHAR(20) NOT NULL,
  "targetId" UUID NOT NULL,
  "tokenHash" VARCHAR(64) NOT NULL,
  "expiresAt" TIMESTAMPTZ(3) NOT NULL,
  "revokedAt" TIMESTAMPTZ(3),
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "ShareLink_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ShareLink_tokenHash_key" ON "ShareLink"("tokenHash");
CREATE INDEX "ShareLink_ownerId_kind_targetId_idx" ON "ShareLink"("ownerId", "kind", "targetId");
CREATE INDEX "ShareLink_kind_targetId_idx" ON "ShareLink"("kind", "targetId");

ALTER TABLE "ShareLink"
  ADD CONSTRAINT "ShareLink_ownerId_fkey"
  FOREIGN KEY ("ownerId") REFERENCES "User"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;
