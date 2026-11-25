ALTER TABLE "VerificationCode"
ADD COLUMN "requestIpHash" VARCHAR(64);

CREATE INDEX "VerificationCode_requestIpHash_createdAt_idx"
ON "VerificationCode"("requestIpHash", "createdAt");
