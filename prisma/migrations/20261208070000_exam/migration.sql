CREATE TYPE "ExamStatus" AS ENUM ('in_progress', 'finished');
CREATE TYPE "FinishReason" AS ENUM ('submitted', 'expired');

CREATE TABLE "exam_session" (
    "id" UUID NOT NULL,
    "userId" TEXT NOT NULL,
    "status" "ExamStatus" NOT NULL DEFAULT 'in_progress',
    "startedAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMPTZ NOT NULL,
    "finishedAt" TIMESTAMPTZ,
    "finishReason" "FinishReason",
    "scoreTwk" INTEGER,
    "scoreTiu" INTEGER,
    "scoreTkp" INTEGER,
    "scoreTotal" INTEGER,
    "passed" BOOLEAN,
    CONSTRAINT "exam_session_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "exam_session_userId_startedAt_idx" ON "exam_session"("userId", "startedAt");
CREATE INDEX "exam_session_status_expiresAt_idx" ON "exam_session"("status", "expiresAt");
CREATE UNIQUE INDEX "exam_session_one_active" ON "exam_session"("userId") WHERE "status" = 'in_progress';

CREATE TABLE "exam_answer" (
    "sessionId" UUID NOT NULL,
    "number" INTEGER NOT NULL,
    "questionId" UUID NOT NULL,
    "optionOrder" VARCHAR(5) NOT NULL,
    "selectedKey" VARCHAR(1),
    "flagged" BOOLEAN NOT NULL DEFAULT false,
    "timeSpentSeconds" INTEGER NOT NULL DEFAULT 0,
    "answeredAt" TIMESTAMPTZ,
    "score" INTEGER,
    CONSTRAINT "exam_answer_pkey" PRIMARY KEY ("sessionId","number")
);
CREATE INDEX "exam_answer_questionId_idx" ON "exam_answer"("questionId");

CREATE TABLE "entitlement" (
    "id" UUID NOT NULL,
    "userId" TEXT NOT NULL,
    "expiresAt" TIMESTAMPTZ NOT NULL,
    "source" VARCHAR(64) NOT NULL,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "entitlement_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "entitlement_userId_source_key" ON "entitlement"("userId", "source");

ALTER TABLE "exam_session" ADD CONSTRAINT "exam_session_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "exam_answer" ADD CONSTRAINT "exam_answer_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "exam_session"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "exam_answer" ADD CONSTRAINT "exam_answer_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "question"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "entitlement" ADD CONSTRAINT "entitlement_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
