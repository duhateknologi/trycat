import { afterAll, describe, expect, it } from "vitest";
import { finishDrill, getAnalytics, getDrill, saveDrillAnswer, startDrill } from "../src/server/analytics/service";
import { db } from "../src/server/db";

const userId = `drill-${crypto.randomUUID()}`;
const topic = "Berhitung";
const codes: string[] = [];

async function setup() {
  await db.user.create({ data: { id: userId, name: "Peserta", email: `${userId}@contoh.id` } });
  for (let i = (await db.question.count({ where: { topic, status: "active" } })); i < 12; i++) {
    const code = `DRL-${crypto.randomUUID()}`;
    codes.push(code);
    await db.question.create({
      data: { code, subtest: "TIU", topic, body: `Soal drill ${i}`, status: "active", options: ["a", "b", "c", "d", "e"].map((key, n) => ({ key, text: key, score: n ? 0 : 5 })) },
    });
  }
}

afterAll(async () => {
  await db.user.deleteMany({ where: { id: userId } });
  await db.question.deleteMany({ where: { code: { in: codes } } });
  await db.$disconnect();
});

/** Menjawab satu nomor dengan benar, sisanya kosong. */
async function run(wanted?: string) {
  const { id } = await startDrill({ id: userId }, topic);
  const rows = await db.drillAnswer.findMany({ where: { sessionId: id }, include: { question: true } });
  const target = rows.find((r) => r.questionId === wanted);
  if (target) {
    const best = (target.question.options as { key: string; score: number }[]).find((o) => o.score === 5)!.key;
    await saveDrillAnswer(userId, id, target.number, "abcde"[target.optionOrder.indexOf(best)]);
  }
  return { id, rows };
}

describe("analisis dan drill", () => {
  it("akun gratis ditolak", async () => {
    await setup();
    await expect(getAnalytics(userId)).rejects.toMatchObject({ status: 402 });
    await expect(startDrill({ id: userId }, topic)).rejects.toMatchObject({ status: 402 });
  });

  it("kunci tidak dikirim sebelum selesai; soal salah diulang dan keluar setelah dua kali benar", async () => {
    await db.entitlement.create({ data: { userId, source: "test", expiresAt: new Date(Date.now() + 86_400_000) } });
    const first = await run();
    const open = await getDrill(userId, first.id);
    expect(open.questions).toHaveLength(10);
    expect(open.questions.every((q) => q.explanation === null && q.options.every((o) => o.score === 0))).toBe(true);
    await finishDrill(userId, first.id);
    expect((await getDrill(userId, first.id)).questions[0].options.some((o) => o.score === 5)).toBe(true);
    expect(await db.reviewItem.count({ where: { userId } })).toBe(10);

    const wanted = first.rows[0].questionId;
    for (const streak of [1, 0]) {
      const next = await run(wanted);
      expect(next.rows.map((r) => r.questionId)).toContain(wanted);
      await finishDrill(userId, next.id);
      expect((await db.reviewItem.findMany({ where: { userId, questionId: wanted } })).map((r) => r.correctStreak)).toEqual(streak ? [streak] : []);
    }
  });

  it("akurasi = nilai diperoleh / nilai maksimum", async () => {
    const ids = (await db.question.findMany({ where: { topic, status: "active" }, take: 4 })).map((q) => q.id);
    await db.examSession.create({
      data: {
        userId, status: "finished", expiresAt: new Date(),
        answers: { createMany: { data: ids.map((questionId, i) => ({ number: i + 1, questionId, optionOrder: "abcde", score: i ? 0 : 5, timeSpentSeconds: i ? 10 : 30 })) } },
      },
    });
    const data = await getAnalytics(userId);
    expect(data.topics).toEqual([{ subtest: "TIU", topic, accuracy: 25, averageSeconds: 15, answered: 4 }]);
  });
});
