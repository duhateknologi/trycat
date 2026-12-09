import { randomInt } from "node:crypto";
import { audit } from "../audit";
import { db } from "../db";
import { premiumUntil } from "../exam/premium";
import { ExamError, type Actor } from "../exam/service";
import { QUOTA, type SubtestName } from "../questions/quota";

export const DRILL_SIZE = 10;
const DRILL_MS = 10 * 60_000;
const GRACE_MS = 5_000;
const LETTERS = ["a", "b", "c", "d", "e"];
type Option = { key: string; text?: string; svg?: string; score: number };

async function requirePremium(userId: string) {
  if (!(await premiumUntil(userId))) throw new ExamError(402, "premium_required");
}

/** Akurasi per submateri dari semua try out selesai; soal kosong bernilai 0. */
export async function getAnalytics(userId: string) {
  await requirePremium(userId);
  const answers = await db.examAnswer.findMany({
    where: { session: { userId, status: "finished" } },
    select: { score: true, timeSpentSeconds: true, question: { select: { subtest: true, topic: true } } },
  });
  const map = new Map<string, { subtest: SubtestName; topic: string; score: number; count: number; time: number; opened: number }>();
  for (const a of answers) {
    const { subtest, topic } = a.question;
    const t = map.get(`${subtest}|${topic}`) ?? { subtest, topic, score: 0, count: 0, time: 0, opened: 0 };
    t.score += a.score ?? 0;
    t.count += 1;
    if (a.timeSpentSeconds > 0) {
      t.time += a.timeSpentSeconds;
      t.opened += 1;
    }
    map.set(`${subtest}|${topic}`, t);
  }
  const topics = [...map.values()].map((t) => ({
    subtest: t.subtest,
    topic: t.topic,
    accuracy: Math.round((t.score / (t.count * 5)) * 100),
    averageSeconds: t.opened ? Math.round(t.time / t.opened) : 0,
    answered: t.count,
  }));
  const weakest = [...topics].sort((a, b) => a.accuracy - b.accuracy || b.averageSeconds - a.averageSeconds).slice(0, 3);
  return { topics, weakest };
}

function shuffle<T>(items: T[]) {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export async function startDrill(user: Actor, topic: string, headers?: Headers) {
  await requirePremium(user.id);
  if (!Object.values(QUOTA).some((topics) => topic in topics)) throw new ExamError(422, "invalid_topic");
  const active = await db.drillSession.findFirst({ where: { userId: user.id, topic, finishedAt: null, expiresAt: { gt: new Date() } } });
  if (active) return { id: active.id };

  const pool = await db.question.findMany({ where: { topic, status: "active" }, select: { id: true } });
  if (!pool.length) throw new ExamError(503, "insufficient_questions");
  const ids = pool.map((q) => q.id);
  const [review, inExam, inDrill] = await Promise.all([
    db.reviewItem.findMany({ where: { userId: user.id, questionId: { in: ids } }, select: { questionId: true } }),
    db.examAnswer.groupBy({ by: ["questionId"], where: { questionId: { in: ids }, session: { userId: user.id } }, _count: true }),
    db.drillAnswer.groupBy({ by: ["questionId"], where: { questionId: { in: ids }, session: { userId: user.id } }, _count: true }),
  ]);
  const wrong = new Set(review.map((r) => r.questionId));
  const seen = new Map<string, number>();
  for (const row of [...inExam, ...inDrill]) seen.set(row.questionId, (seen.get(row.questionId) ?? 0) + row._count);
  // Soal yang pernah salah didahulukan, sisanya yang paling jarang muncul.
  const picked = shuffle(ids)
    .sort((a, b) => Number(wrong.has(b)) - Number(wrong.has(a)) || (seen.get(a) ?? 0) - (seen.get(b) ?? 0))
    .slice(0, DRILL_SIZE);

  const session = await db.drillSession.create({
    data: {
      userId: user.id,
      topic,
      expiresAt: new Date(Date.now() + DRILL_MS),
      answers: {
        createMany: {
          data: shuffle(picked).map((questionId, i) => ({
            number: i + 1,
            questionId,
            optionOrder: (topic === "Perbandingan kuantitatif" ? LETTERS : shuffle(LETTERS)).join(""),
          })),
        },
      },
    },
  });
  await audit({ action: "drill.start", actor: user, headers, targetType: "drill", targetId: session.id, metadata: { topic } });
  return { id: session.id };
}

async function owned(userId: string, id: string) {
  await requirePremium(userId);
  if (!/^[0-9a-f-]{36}$/i.test(id)) throw new ExamError(404, "not_found");
  const session = await db.drillSession.findFirst({ where: { id, userId } });
  if (!session) throw new ExamError(404, "not_found");
  if (!session.finishedAt && Date.now() > session.expiresAt.getTime() + GRACE_MS) {
    await close(userId, id);
    return (await db.drillSession.findFirst({ where: { id, userId } }))!;
  }
  return session;
}

/** Soal salah masuk daftar ulang; keluar setelah benar dua kali berturut-turut. */
export async function recordReview(userId: string, results: { questionId: string; score: number }[]) {
  for (const r of results) {
    const key = { userId_questionId: { userId, questionId: r.questionId } };
    if (r.score < 5) {
      await db.reviewItem.upsert({ where: key, create: { userId, questionId: r.questionId }, update: { correctStreak: 0 } });
    } else {
      await db.reviewItem.updateMany({ where: { userId, questionId: r.questionId }, data: { correctStreak: { increment: 1 } } });
    }
  }
  await db.reviewItem.deleteMany({ where: { userId, correctStreak: { gte: 2 } } });
}

async function close(userId: string, id: string, headers?: Headers) {
  const { count } = await db.drillSession.updateMany({ where: { id, userId, finishedAt: null }, data: { finishedAt: new Date() } });
  if (!count) return;
  const answers = await db.drillAnswer.findMany({ where: { sessionId: id }, include: { question: { select: { options: true } } } });
  const results = answers.map((a) => ({
    number: a.number,
    questionId: a.questionId,
    score: (a.question.options as Option[]).find((o) => o.key === a.selectedKey)?.score ?? 0,
  }));
  await db.$transaction(results.map((r) => db.drillAnswer.update({ where: { sessionId_number: { sessionId: id, number: r.number } }, data: { score: r.score } })));
  await recordReview(userId, results);
  await audit({ action: "drill.finish", actor: { id: userId }, headers, targetType: "drill", targetId: id });
}

/** Kunci, nilai, dan pembahasan hanya dikirim setelah drill selesai. */
export async function getDrill(userId: string, id: string) {
  const session = await owned(userId, id);
  const done = !!session.finishedAt;
  const answers = await db.drillAnswer.findMany({ where: { sessionId: id }, orderBy: { number: "asc" }, include: { question: true } });
  return {
    id,
    topic: session.topic,
    done,
    remainingSeconds: done ? 0 : Math.max(0, Math.ceil((session.expiresAt.getTime() - Date.now()) / 1000)),
    questions: answers.map(({ question: q, ...a }) => ({
      questionId: q.id,
      number: a.number,
      subtest: q.subtest,
      topic: q.topic,
      body: q.body,
      figureSvg: q.figureSvg,
      explanation: done ? q.explanation : null,
      reference: done ? q.reference : null,
      score: done ? (a.score ?? 0) : 0,
      selectedKey: a.selectedKey ? LETTERS[a.optionOrder.indexOf(a.selectedKey)] : null,
      options: [...a.optionOrder].map((original, i) => {
        const o = (q.options as Option[]).find((x) => x.key === original)!;
        return { key: LETTERS[i], text: o.text ?? null, svg: o.svg ?? null, score: done ? o.score : 0, selected: original === a.selectedKey };
      }),
    })),
  };
}

export async function saveDrillAnswer(userId: string, id: string, number: number, selectedKey: string | null) {
  const session = await owned(userId, id);
  if (session.finishedAt) throw new ExamError(409, "session_closed");
  const answer = await db.drillAnswer.findUnique({ where: { sessionId_number: { sessionId: id, number } } });
  if (!answer) throw new ExamError(422, "invalid_number");
  await db.drillAnswer.update({
    where: { sessionId_number: { sessionId: id, number } },
    data: { selectedKey: selectedKey ? answer.optionOrder[LETTERS.indexOf(selectedKey)] : null },
  });
  return null;
}

export async function finishDrill(userId: string, id: string, headers?: Headers) {
  await owned(userId, id);
  await close(userId, id, headers);
  return null;
}
