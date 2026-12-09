import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { GET as listUsersRoute } from "@/app/api/v1/admin/users/route";
import { AdminError, getUser, markRefunded, recheckOrder, userAction } from "@/server/admin/service";
import { db } from "@/server/db";
import { premiumUntil } from "@/server/exam/premium";
import { maySignIn } from "@/server/auth/two-factor-guard";
import { applyStatus } from "@/server/payment/service";
import { createReport } from "@/server/reports/service";

const run = Date.now().toString(36);
const ids: string[] = [];
const admin = { id: `adm-${run}`, role: "admin" };
const headers = new Headers();
let questionId = "";
const settlement = { status_code: "200", transaction_status: "settlement", gross_amount: "17000.00", transaction_id: "t" };

async function user() {
  const id = `u-${run}-${ids.length}`;
  ids.push(id);
  await db.user.create({ data: { id, name: "Peserta", email: `${id}@adm.local`, emailVerified: true } });
  return id;
}
const order = (userId: string) => db.order.create({ data: { orderId: `TC-${userId}`, userId, amount: 17000, expiresAt: new Date(Date.now() + 60_000) } });
const received = async (userId: string) => db.drillSession.create({
  data: { userId, topic: "Nasionalisme", expiresAt: new Date(), answers: { create: { number: 1, questionId, optionOrder: "abcde" } } },
});

beforeAll(async () => {
  vi.stubEnv("MIDTRANS_SERVER_KEY", "SB-Mid-server-uji");
  vi.stubGlobal("fetch", async () => Response.json(settlement));
  questionId = (await db.question.create({ data: { code: `RPT-${run}`, subtest: "TWK", topic: "Nasionalisme", body: "Soal uji", options: [] } })).id;
});
afterAll(async () => {
  await db.drillSession.deleteMany({ where: { userId: { in: ids } } });
  await db.order.deleteMany({ where: { userId: { in: ids } } });
  await db.user.deleteMany({ where: { id: { in: ids } } });
  await db.question.delete({ where: { id: questionId } });
  await db.$disconnect();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("spec 06", () => {
  it("1 dan 2. laporan ketiga menonaktifkan soal; soal yang tak pernah diterima 404; ganda 409", async () => {
    const [a, b, c, d] = [await user(), await user(), await user(), await user()];
    await expect(createReport({ id: d }, questionId, { reason: "lainnya" }, headers)).rejects.toMatchObject({ status: 404 });
    for (const id of [a, b]) { await received(id); await createReport({ id }, questionId, { reason: "kunci_salah" }, headers); }
    await expect(createReport({ id: a }, questionId, { reason: "lainnya" }, headers)).rejects.toMatchObject({ status: 409 });
    expect((await db.question.findUniqueOrThrow({ where: { id: questionId } })).status).toBe("active");
    await received(c);
    await createReport({ id: c }, questionId, { reason: "salah_ketik" }, headers);
    expect((await db.question.findUniqueOrThrow({ where: { id: questionId } })).status).toBe("inactive");
  });

  it("3. tanpa sesi ditolak", async () => {
    expect((await listUsersRoute(new Request("http://localhost/api/v1/admin/users"))).status).toBe(401);
  });

  it("4 dan 5. cek ulang mengaktifkan sekali; refund mencabut dan webhook lama tidak mengaktifkan lagi", async () => {
    const id = await user();
    const row = await order(id);
    await expect(markRefunded(admin, row.id, "belum lunas", headers)).rejects.toBeInstanceOf(AdminError);
    expect((await recheckOrder(admin, row.id, "keluhan peserta", headers)).status).toBe("paid");
    await recheckOrder(admin, row.id, "cek lagi", headers);
    expect(await db.entitlement.count({ where: { userId: id } })).toBe(1);
    await markRefunded(admin, row.id, "bayar ganda", headers);
    expect(await premiumUntil(id)).toBeNull();
    await applyStatus(await db.order.findUniqueOrThrow({ where: { id: row.id } }), settlement);
    expect((await db.order.findUniqueOrThrow({ where: { id: row.id } })).status).toBe("refunded");
    expect(await premiumUntil(id)).toBeNull();
  });

  it("6 dan 7. Premium manual, blokir memutus sesi; tiap aksi satu baris audit", async () => {
    const id = await user();
    await userAction(admin, id, "premium", "kompensasi gangguan", headers);
    expect(await premiumUntil(id)).not.toBeNull();
    await db.session.create({ data: { id: `s-${id}`, token: `tok-${id}`, userId: id, expiresAt: new Date(Date.now() + 60_000) } });
    await userAction(admin, id, "block", "berbagi akun", headers);
    expect(await db.session.count({ where: { userId: id } })).toBe(0);
    expect(await maySignIn(id, "/sign-in/email")).toBe(false);
    await userAction(admin, id, "unblock", "sudah jelas", headers);
    expect(await maySignIn(id, "/sign-in/email")).toBe(true);
    expect(await db.auditLog.count({ where: { targetId: id, action: { startsWith: "admin.user_" } } })).toBe(3);
    expect((await getUser(id)).logs.length).toBeGreaterThan(0);
  });
});
