ALTER TABLE "SupportTicket"
  ADD COLUMN "resolutionNote" VARCHAR(500),
  ADD COLUMN "resolvedAt" TIMESTAMPTZ(3);
