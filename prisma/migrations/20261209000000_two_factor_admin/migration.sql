ALTER TYPE "OrderStatus" ADD VALUE 'refunded';
ALTER TABLE "user" ADD COLUMN "twoFactorEnabled" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "blockedAt" TIMESTAMPTZ, ADD COLUMN "blockReason" VARCHAR(300);
ALTER TABLE "entitlement" ADD COLUMN "revokedAt" TIMESTAMPTZ;
ALTER TABLE "payment_order" ADD COLUMN "refundedAt" TIMESTAMPTZ, ADD COLUMN "refundNote" VARCHAR(300);

CREATE TABLE "two_factor" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "secret" TEXT NOT NULL,
  "backupCodes" TEXT NOT NULL,
  "userId" TEXT NOT NULL REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "verified" BOOLEAN NOT NULL DEFAULT true,
  "failedVerificationCount" INTEGER NOT NULL DEFAULT 0,
  "lockedUntil" TIMESTAMPTZ
);
CREATE INDEX "two_factor_userId_idx" ON "two_factor"("userId");
CREATE INDEX "two_factor_secret_idx" ON "two_factor"("secret");

CREATE TYPE "ReportReason" AS ENUM ('kunci_salah', 'soal_tidak_jelas', 'salah_ketik', 'lainnya');
CREATE TYPE "ReportStatus" AS ENUM ('open', 'resolved', 'rejected');
CREATE TABLE "question_report" (
  "id" UUID NOT NULL PRIMARY KEY,
  "userId" TEXT NOT NULL REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "questionId" UUID NOT NULL REFERENCES "question"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "reason" "ReportReason" NOT NULL,
  "note" VARCHAR(500),
  "status" "ReportStatus" NOT NULL DEFAULT 'open',
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE UNIQUE INDEX "question_report_userId_questionId_key" ON "question_report"("userId", "questionId");
CREATE INDEX "question_report_status_createdAt_idx" ON "question_report"("status", "createdAt");
