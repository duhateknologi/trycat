CREATE TABLE "drill_session" (
  "id" UUID NOT NULL,
  "userId" TEXT NOT NULL,
  "topic" VARCHAR(60) NOT NULL,
  "startedAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "expiresAt" TIMESTAMPTZ NOT NULL,
  "finishedAt" TIMESTAMPTZ,
  CONSTRAINT "drill_session_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "drill_session_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "drill_session_userId_startedAt_idx" ON "drill_session"("userId", "startedAt");

CREATE TABLE "drill_answer" (
  "sessionId" UUID NOT NULL,
  "number" INTEGER NOT NULL,
  "questionId" UUID NOT NULL,
  "optionOrder" VARCHAR(5) NOT NULL,
  "selectedKey" VARCHAR(1),
  "score" INTEGER,
  CONSTRAINT "drill_answer_pkey" PRIMARY KEY ("sessionId", "number"),
  CONSTRAINT "drill_answer_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "drill_session"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "drill_answer_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "question"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX "drill_answer_questionId_idx" ON "drill_answer"("questionId");

CREATE TABLE "review_item" (
  "userId" TEXT NOT NULL,
  "questionId" UUID NOT NULL,
  "correctStreak" INTEGER NOT NULL DEFAULT 0,
  CONSTRAINT "review_item_pkey" PRIMARY KEY ("userId", "questionId"),
  CONSTRAINT "review_item_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "review_item_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "question"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
