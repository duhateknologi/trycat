ALTER TABLE "user" ADD COLUMN "referralCode" VARCHAR(8);
CREATE UNIQUE INDEX "user_referralCode_key" ON "user"("referralCode");

CREATE TABLE "referral" (
  "id" UUID NOT NULL PRIMARY KEY,
  "referrerId" TEXT NOT NULL REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "inviteeId" TEXT NOT NULL REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE UNIQUE INDEX "referral_inviteeId_key" ON "referral"("inviteeId");
CREATE INDEX "referral_referrerId_idx" ON "referral"("referrerId");
