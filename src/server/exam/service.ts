import { randomInt } from "node:crypto";
import { Prisma } from "@/generated/prisma/client";
import { recordReview } from "../analytics/service";
import { audit } from "../audit";
import { db } from "../db";
import { QUOTA, type SubtestName } from "../questions/quota";
import { tryoutQuota } from "../referral/service";
import { premiumUntil } from "./premium";
import { DURATION_SECONDS, isPassing, PASSING } from "./rules";

const GRACE_MS = 5_000;
const LETTERS = ["a", "b", "c", "d", "e"];
export type Actor = { id: string; role?: string | null };
type Option = { key: string; text?: string; svg?: string; score: number };

export class ExamError extends Error {
  constructor(public status: number, public code: string, public data?: unknown) {
    super(code);
  }
}

function shuffle<T>(items: T[]) {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const remaining = (expiresAt: Date) => Math.max(0, Math.ceil((expiresAt.getTime() - Date.now()) / 1000));

/** Menutup sesi sekali saja; panggilan berikutnya tidak mengubah apa pun. */
async function close(sessionId: string, headers?: Headers) {
  const closed = await db.$transaction(async (tx) => {
    const session = await tx.examSession.findUnique({ where: { id: sessionId } });
    if (!session) return null;
    const expired = Date.now() > session.expiresAt.getTime() + GRACE_MS;
    // Update ini mengunci baris, sehingga simpan jawaban yang bersamaan selesai lebih dulu atau ditolak.
    const { count } = await tx.examSession.updateMany({
      where: { id: sessionId, status: "in_progress" },
      data: { status: "finished", finishReason: expired ? "expired" : "submitted", finishedAt: expired ? session.expiresAt : new Date() },
    });
    if (!count) return null;
    const answers = await tx.examAnswer.findMany({
      where: { sessionId },
      select: { number: true, questionId: true, selectedKey: true, question: { select: { subtest: true, options: true } } },
    });
    const total = { TWK: 0, TIU: 0, TKP: 0 };
    const byScore = new Map<number, number[]>();
    for (const a of answers) {
      const score = (a.question.options as Option[]).find((o) => o.key === a.selectedKey)?.score ?? 0;
      total[a.question.subtest] += score;
      byScore.set(score, [...(byScore.get(score) ?? []), a.number]);
    }
    for (const [score, numbers] of byScore) {
      await tx.examAnswer.updateMany({ where: { sessionId, number: { in: numbers } }, data: { score } });
    }
    await tx.examSession.update({
      where: { id: sessionId },
      data: {
        scoreTwk: total.TWK, scoreTiu: total.TIU, scoreTkp: total.TKP, scoreTotal: total.TWK + total.TIU + total.TKP,
        passed: isPassing(total),
      },
    });
    const results = answers.map((a) => ({
      questionId: a.questionId,
      score: (a.question.options as Option[]).find((o) => o.key === a.selectedKey)?.score ?? 0,
    }));
    return { userId: session.userId, expired, results };
  });
  if (closed) {
    await recordReview(closed.userId, closed.results);
    await audit({ action: closed.expired ? "exam.expired" : "exam.finish", actor: { id: closed.userId }, headers, targetType: "exam", targetId: sessionId });
  }
}

/** Dipanggil cron tiap menit, dan sebelum membaca atau memulai sesi. */
export async function closeExpired(userId?: string) {
  const due = await db.examSession.findMany({
    where: { userId, status: "in_progress", expiresAt: { lt: new Date(Date.now() - GRACE_MS) } },
    select: { id: true },
  });
  for (const s of due) await close(s.id);
  return due.length;
}

/** Sesi orang lain diperlakukan tidak ada. */
async function owned(userId: string, id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) throw new ExamError(404, "not_found");
  await closeExpired(userId);
  const session = await db.examSession.findFirst({ where: { id, userId } });
  if (!session) throw new ExamError(404, "not_found");
  return session;
}

async function pickQuestions(userId: string) {
  const [pool, seen] = await Promise.all([
    db.question.findMany({ where: { status: "active" }, select: { id: true, subtest: true, topic: true } }),
    db.examAnswer.groupBy({ by: ["questionId"], where: { session: { userId } }, _count: true }),
  ]);
  const times = new Map(seen.map((s) => [s.questionId, s._count]));
  return (Object.keys(QUOTA) as SubtestName[]).flatMap((subtest) =>
    Object.entries(QUOTA[subtest]).flatMap(([topic, quota]) => {
      // Acak dulu, lalu urutkan stabil: yang paling jarang muncul didahulukan.
      const candidates = shuffle(pool.filter((q) => q.subtest === subtest && q.topic === topic))
        .sort((a, b) => (times.get(a.id) ?? 0) - (times.get(b.id) ?? 0));
      if (candidates.length < (quota as number)) throw new ExamError(503, "insufficient_questions", { subtest, topic });
      return candidates.slice(0, quota as number).map((q) => ({ id: q.id, topic }));
    }),
  );
}

export async function startExam(user: Actor, headers?: Headers) {
  await closeExpired(user.id);
  const account = await db.user.findUnique({ where: { id: user.id }, select: { termsAcceptedAt: true } });
  if (!account?.termsAcceptedAt) throw new ExamError(403, "terms_required");
  const active = await db.examSession.findFirst({ where: { userId: user.id, status: "in_progress" } });
  if (active) throw new ExamError(409, "session_in_progress", { id: active.id });
  if (!(await premiumUntil(user.id)) && (await tryoutQuota(user.id)).remaining === 0) {
    throw new ExamError(402, "premium_required");
  }
  const questions = await pickQuestions(user.id);
  const now = new Date();
  try {
    const session = await db.examSession.create({
      data: {
        userId: user.id,
        startedAt: now,
        expiresAt: new Date(now.getTime() + DURATION_SECONDS * 1000),
        answers: {
          createMany: {
            data: questions.map((q, i) => ({
              number: i + 1,
              questionId: q.id,
              optionOrder: (q.topic === "Perbandingan kuantitatif" ? LETTERS : shuffle(LETTERS)).join(""),
            })),
          },
        },
      },
    });
    await audit({ action: "exam.start", actor: user, headers, targetType: "exam", targetId: session.id });
    return getExam(user.id, session.id);
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") throw new ExamError(409, "session_in_progress");
    throw e;
  }
}

/** Huruf yang dikirim ke peserta adalah posisi tampil, bukan kunci asli, agar jawaban tidak bocor. */
const shown = (order: string, key: string | null) => (key ? LETTERS[order.indexOf(key)] : null);

export async function getExam(userId: string, id: string) {
  const session = await owned(userId, id);
  const answers = await db.examAnswer.findMany({
    where: { sessionId: id },
    orderBy: { number: "asc" },
    include: { question: { select: { subtest: true, topic: true, body: true, figureSvg: true, options: true } } },
  });
  return {
    id,
    status: session.status,
    remainingSeconds: session.status === "in_progress" ? remaining(session.expiresAt) : 0,
    questions: answers.map(({ question: q, ...a }) => ({
      number: a.number,
      subtest: q.subtest,
      topic: q.topic,
      body: q.body,
      figureSvg: q.figureSvg,
      options: [...a.optionOrder].map((original, i) => {
        const o = (q.options as Option[]).find((x) => x.key === original)!;
        return { key: LETTERS[i], text: o.text ?? null, svg: o.svg ?? null };
      }),
      selectedKey: shown(a.optionOrder, a.selectedKey),
      flagged: a.flagged,
    })),
  };
}

export async function saveAnswer(
  userId: string, id: string, number: number,
  input: { selectedKey: string | null; flagged: boolean; timeSpentSeconds: number },
) {
  const session = await owned(userId, id);
  const result = await db.$transaction(async (tx) => {
    const [row] = await tx.$queryRaw<{ status: string }[]>`SELECT status::text FROM exam_session WHERE id = ${id}::uuid FOR SHARE`;
    if (row?.status !== "in_progress") return null;
    const answer = await tx.examAnswer.findUnique({ where: { sessionId_number: { sessionId: id, number } } });
    if (!answer) throw new ExamError(422, "invalid_number");
    await tx.examAnswer.update({
      where: { sessionId_number: { sessionId: id, number } },
      data: {
        selectedKey: input.selectedKey ? answer.optionOrder[LETTERS.indexOf(input.selectedKey)] : null,
        flagged: input.flagged,
        timeSpentSeconds: Math.min(DURATION_SECONDS, answer.timeSpentSeconds + input.timeSpentSeconds),
        answeredAt: input.selectedKey ? new Date() : null,
      },
    });
    return tx.examAnswer.count({ where: { sessionId: id, selectedKey: { not: null } } });
  });
  if (result === null) throw new ExamError(409, "session_closed");
  return { answeredCount: result, remainingSeconds: remaining(session.expiresAt) };
}

export async function finishExam(userId: string, id: string, headers?: Headers) {
  await owned(userId, id);
  await close(id, headers);
  return getResult(userId, id);
}

export async function getResult(userId: string, id: string) {
  const s = await owned(userId, id);
  if (s.status !== "finished") throw new ExamError(409, "session_in_progress", { id });
  const answered = await db.examAnswer.count({ where: { sessionId: id, selectedKey: { not: null } } });
  return {
    id, finishedAt: s.finishedAt!, finishReason: s.finishReason!, answered, passed: s.passed!, total: s.scoreTotal!,
    scores: { TWK: s.scoreTwk!, TIU: s.scoreTiu!, TKP: s.scoreTkp! },
    passing: PASSING,
  };
}

export async function getReview(userId: string, id: string) {
  const s = await owned(userId, id);
  if (!(await premiumUntil(userId))) throw new ExamError(402, "premium_required");
  if (s.status !== "finished") throw new ExamError(409, "session_in_progress", { id });
  const answers = await db.examAnswer.findMany({ where: { sessionId: id }, orderBy: { number: "asc" }, include: { question: true } });
  return answers.map(({ question: q, ...a }) => ({
    questionId: q.id, number: a.number, subtest: q.subtest, topic: q.topic, body: q.body, figureSvg: q.figureSvg,
    explanation: q.explanation, reference: q.reference, score: a.score ?? 0,
    options: [...a.optionOrder].map((original, i) => {
      const o = (q.options as Option[]).find((x) => x.key === original)!;
      return { key: LETTERS[i], text: o.text ?? null, svg: o.svg ?? null, score: o.score, selected: original === a.selectedKey };
    }),
  }));
}

export async function listExams(userId: string) {
  await closeExpired(userId);
  return db.examSession.findMany({
    where: { userId },
    orderBy: { startedAt: "desc" },
    take: 50,
    select: { id: true, status: true, startedAt: true, scoreTotal: true, scoreTwk: true, scoreTiu: true, scoreTkp: true, passed: true },
  });
}
