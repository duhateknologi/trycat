CREATE TABLE "setting_change" (
  "id" UUID NOT NULL PRIMARY KEY,
  "key" VARCHAR(32) NOT NULL,
  "value" VARCHAR(64) NOT NULL,
  "reason" VARCHAR(300) NOT NULL,
  "effectiveFrom" TIMESTAMPTZ NOT NULL,
  "createdById" TEXT NOT NULL,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "cancelledAt" TIMESTAMPTZ
);
CREATE INDEX "setting_change_key_effectiveFrom_idx" ON "setting_change"("key", "effectiveFrom");
-- Dua perubahan aktif untuk key dan waktu berlaku yang sama tidak boleh ada.
CREATE UNIQUE INDEX "setting_change_active_key" ON "setting_change"("key", "effectiveFrom") WHERE "cancelledAt" IS NULL;
