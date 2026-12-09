import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "../src/server/db";
import { closeExpired, finishExam, getExam, getReview, saveAnswer, startExam } from "../src/server/exam/service";
import { isPassing } from "../src/server/exam/rules";
import { QUOTA } from "../src/server/questions/quota";

const ids: string[] = [];

async function newUser(terms = true) {
  const id = `exam-${crypto.randomUUID()}`;
  ids.push(id);
  await db.user.create({ data: { id, name: "Peserta", email: `${id}@contoh.id`, termsAcceptedAt: terms ? new Date() : null } });
  return { id };
}

const premium = (userId: string) =>
  db.entitlement.create({ data: { userId, source: "test", expiresAt: new Date(Date.now() + 86_400_000) } });

/** Mengisi submateri yang stoknya kurang dengan soal uji. */
beforeAll(async () => {
  for (const [subtest, topics] of Object.entries(QUOTA)) {
    for (const [topic, quota] of Object.entries(topics as Record<string, number>)) {
      const have = await db.question.count({ where: { subtest: subtest as never, topic, status: "active" } });
      for (let i = have; i < quota; i++) {
        await db.question.create({
          data: {
            code: `UJI-${crypto.randomUUID()}`, subtest: subtest as never, topic, body: `Soal uji ${topic} ${i}`, status: "active",
            options: ["a", "b", "c", "d", "e"].map((key, n) => ({ key, text: `Opsi ${key}`, score: subtest === "TKP" ? 5 - n : n ? 0 : 5 })),
          },
        });
      }
    }
  }
});

afterAll(async () => {
  await db.user.deleteMany({ where: { id: { in: ids } } });
  await db.question.deleteMany({ where: { code: { startsWith: "UJI-" } } });
  await db.$disconnect();
});

async function answerBest(userId: string, sessionId: string) {
  const rows = await db.examAnswer.findMany({ where: { sessionId }, include: { question: true } });
  for (const r of rows) {
    const best = (r.question.options as { key: string; score: number }[]).find((o) => o.score === 5)!.key;
    await saveAnswer(userId, sessionId, r.number, { selectedKey: "abcde"[r.optionOrder.indexOf(best)], flagged: false, timeSpentSeconds: 3 });
  }
}

describe("mesin ujian", () => {
  it("ambang batas TKP 166", () => {
    expect(isPassing({ TWK: 65, TIU: 80, TKP: 165 })).toBe(false);
    expect(isPassing({ TWK: 65, TIU: 80, TKP: 166 })).toBe(true);
  });

  it("menyusun 110 soal sesuai kuota tanpa membocorkan kunci", async () => {
    const user = await newUser();
    const exam = await startExam(user);
    expect(exam.questions).toHaveLength(110);
    expect(new Set(exam.questions.map((q) => q.topic + q.body + q.figureSvg + JSON.stringify(q.options))).size).toBe(110);
    expect(exam.questions.map((q) => q.subtest)).toEqual([...Array(30).fill("TWK"), ...Array(35).fill("TIU"), ...Array(45).fill("TKP")]);
    expect(exam.remainingSeconds).toBeGreaterThan(5990);
    const json = JSON.stringify(exam);
    expect(json).not.toContain('"score"');
    expect(json).not.toContain('"explanation"');
    expect(json).not.toContain('"reference"');
  });

  it("menilai jawaban dengan benar walau opsi diacak, dan selesai bersifat idempoten", async () => {
    const user = await newUser();
    const { id } = await startExam(user);
    await answerBest(user.id, id);
    const result = await finishExam(user.id, id);
    expect(result).toMatchObject({ scores: { TWK: 150, TIU: 175, TKP: 225 }, total: 550, passed: true, answered: 110 });
    expect((await finishExam(user.id, id)).finishedAt).toEqual(result.finishedAt);
    expect(await db.auditLog.count({ where: { targetId: id, action: "exam.finish" } })).toBe(1);
    await expect(saveAnswer(user.id, id, 1, { selectedKey: "a", flagged: false, timeSpentSeconds: 0 })).rejects.toMatchObject({ status: 409 });
    await expect(getReview(user.id, id)).rejects.toMatchObject({ status: 402 });
    await premium(user.id);
    expect(await getReview(user.id, id)).toHaveLength(110);
  });

  it("membatasi akun gratis, sesi ganda, syarat, dan akses sesi orang lain", async () => {
    const user = await newUser();
    const other = await newUser();
    const both = await Promise.allSettled([startExam(user), startExam(user)]);
    expect(both.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    const { id } = await db.examSession.findFirstOrThrow({ where: { userId: user.id } });
    await expect(getExam(other.id, id)).rejects.toMatchObject({ status: 404 });
    await finishExam(user.id, id);
    await expect(startExam(user)).rejects.toMatchObject({ status: 402 });
    await premium(user.id);
    await expect(startExam(user)).resolves.toBeTruthy();
    await expect(startExam(await newUser(false))).rejects.toMatchObject({ status: 403 });
  });

  it("menutup sesi yang waktunya habis dan menolak jawaban terlambat", async () => {
    const user = await newUser();
    const { id } = await startExam(user);
    await db.examSession.update({ where: { id }, data: { expiresAt: new Date(Date.now() - 60_000) } });
    await expect(saveAnswer(user.id, id, 1, { selectedKey: "a", flagged: false, timeSpentSeconds: 0 })).rejects.toMatchObject({ status: 409 });
    await closeExpired();
    expect(await db.examSession.findUnique({ where: { id } })).toMatchObject({ status: "finished", finishReason: "expired", scoreTotal: 0 });
    expect(await db.auditLog.count({ where: { targetId: id, action: "exam.expired" } })).toBe(1);
  });
});
