CREATE TYPE "AuditOutcome" AS ENUM ('success', 'failure', 'denied');
CREATE TABLE "audit_log" (
    "id" UUID NOT NULL,
    "occurredAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actorId" TEXT,
    "actorRole" VARCHAR(16) NOT NULL,
    "action" VARCHAR(64) NOT NULL,
    "outcome" "AuditOutcome" NOT NULL,
    "targetType" VARCHAR(32),
    "targetId" VARCHAR(64),
    "ip" VARCHAR(45),
    "userAgent" VARCHAR(300),
    "requestId" VARCHAR(64) NOT NULL,
    "metadata" JSONB,
    CONSTRAINT "audit_log_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "audit_log_occurredAt_idx" ON "audit_log"("occurredAt");
CREATE INDEX "audit_log_actorId_occurredAt_idx" ON "audit_log"("actorId", "occurredAt");
CREATE INDEX "audit_log_action_occurredAt_idx" ON "audit_log"("action", "occurredAt");

-- Log audit hanya boleh ditambah. Pembersihan retensi menyalakan app.audit_purge di dalam transaksinya.
CREATE FUNCTION audit_log_guard() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE' AND current_setting('app.audit_purge', true) = 'on' AND OLD."occurredAt" < now() - interval '12 months' THEN
    RETURN OLD;
  END IF;
  RAISE EXCEPTION 'audit_log hanya boleh ditambah';
END $$;
CREATE TRIGGER audit_log_no_change BEFORE UPDATE OR DELETE ON "audit_log" FOR EACH ROW EXECUTE FUNCTION audit_log_guard();
CREATE TRIGGER audit_log_no_truncate BEFORE TRUNCATE ON "audit_log" FOR EACH STATEMENT EXECUTE FUNCTION audit_log_guard();

CREATE TYPE "Subtest" AS ENUM ('TWK', 'TIU', 'TKP');
CREATE TYPE "QuestionStatus" AS ENUM ('active', 'inactive');
CREATE TABLE "question" (
    "id" UUID NOT NULL,
    "code" VARCHAR(64) NOT NULL,
    "subtest" "Subtest" NOT NULL,
    "topic" VARCHAR(60) NOT NULL,
    "body" VARCHAR(3000) NOT NULL,
    "figureSvg" TEXT,
    "options" JSONB NOT NULL,
    "explanation" TEXT,
    "reference" VARCHAR(300),
    "status" "QuestionStatus" NOT NULL DEFAULT 'active',
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "question_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "question_code_key" ON "question"("code");
CREATE INDEX "question_subtest_topic_status_idx" ON "question"("subtest", "topic", "status");
