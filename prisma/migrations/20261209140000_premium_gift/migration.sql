CREATE TABLE "premium_gift" (
  "id" UUID NOT NULL PRIMARY KEY,
  "code" VARCHAR(12) NOT NULL,
  "giverId" TEXT NOT NULL REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "claimedById" TEXT REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  "claimedAt" TIMESTAMPTZ,
  "cancelledAt" TIMESTAMPTZ,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE UNIQUE INDEX "premium_gift_code_key" ON "premium_gift"("code");
CREATE UNIQUE INDEX "premium_gift_claimedById_key" ON "premium_gift"("claimedById");
CREATE INDEX "premium_gift_giverId_createdAt_idx" ON "premium_gift"("giverId", "createdAt");
