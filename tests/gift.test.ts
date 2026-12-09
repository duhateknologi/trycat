import { afterAll, describe, expect, it } from "vitest";
import { POST as claimRoute } from "@/app/api/v1/gifts/claim/route";
import { markRefunded } from "@/server/admin/service";
import { db } from "@/server/db";
import { premiumUntil } from "@/server/exam/premium";
import { applyStatus } from "@/server/payment/service";
import { claimGift, claimableGift } from "@/server/referral/gift";
import { ensureCode, linkReferral, progress, referralStatus } from "@/server/referral/service";

const run = Date.now().toString(36);
const ids: string[] = [];
const admin = { id: "adm", role: "admin" };
const settlement = { status_code: "200", transaction_status: "settlement", gross_amount: "17000.00", transaction_id: "t" };

async function user() {
  const id = `gift-${run}-${ids.length}`;
  ids.push(id);
  await db.user.create({ data: { id, name: "Peserta", email: `${id}@gift.local`, emailVerified: true } });
  return id;
}
async function pay(userId: string) {
  const order = await db.order.create({ data: { orderId: `GF-${userId}`, userId, amount: 17000, expiresAt: new Date(Date.now() + 60_000) } });
  await applyStatus(order, settlement);
  return order;
}
async function buyers(referrer: string, count: number) {
  const code = await ensureCode(referrer);
  const orders = [];
  for (let i = 0; i < count; i++) {
    const friend = await user();
    await linkReferral(friend, code);
    orders.push(await pay(friend));
  }
  return orders;
}
const premiumBuyer = async () => { const id = await user(); await pay(id); return id; };
const gifts = async (id: string) => (await referralStatus(id)).gifts;

afterAll(async () => {
  await db.order.deleteMany({ where: { userId: { in: ids } } });
  await db.user.deleteMany({ where: { id: { in: ids } } });
  await db.$disconnect();
});

describe("spec 11", () => {
  it("1. akun Premium: 3 pembeli 1 kode, 6 pembeli 2 kode", async () => {
    const a = await premiumBuyer();
    await buyers(a, 2);
    expect(await gifts(a)).toHaveLength(0);
    await buyers(a, 1);
    expect(await gifts(a)).toHaveLength(1);
    await buyers(a, 3);
    const list = await gifts(a);
    expect(list).toHaveLength(2);
    expect(list[0].code).toMatch(/^[A-HJKMNP-Z2-9]{12}$/);
    expect((await referralStatus(a)).premiumGranted).toBe(false);
  });

  it("2. akun gratis: 3 pembeli Premium tanpa kode, 6 pembeli 1 kode", async () => {
    const a = await user();
    await buyers(a, 3);
    expect(await premiumUntil(a)).not.toBeNull();
    expect(await gifts(a)).toHaveLength(0);
    await buyers(a, 3);
    expect(await gifts(a)).toHaveLength(1);
    expect((await referralStatus(a)).premiumGranted).toBe(true);
  });

  it("3, 4, 6. klaim sekali; kode sendiri dan penerima Premium ditolak; penerima bukan pembeli", async () => {
    const a = await premiumBuyer();
    await buyers(a, 3);
    const [{ code }] = await gifts(a);
    const [b, c] = [await user(), await user()];
    await linkReferral(b, await ensureCode(c));
    await expect(claimGift({ id: a }, code)).rejects.toMatchObject({ code: "own_code" });
    await expect(claimGift({ id: await premiumBuyer() }, code)).rejects.toMatchObject({ status: 409, code: "already_premium" });
    expect(await claimableGift(b, code)).toBe(code);
    // Dua klaim bersamaan: hanya satu berhasil.
    const results = await Promise.allSettled([claimGift({ id: b }, code.toLowerCase()), claimGift({ id: c }, code)]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    const winner = results[0].status === "fulfilled" ? b : c;
    expect(await premiumUntil(winner)).not.toBeNull();
    await expect(claimGift({ id: await user() }, code)).rejects.toMatchObject({ code: "code_used" });
    expect((await progress(c)).buyers).toBe(0);
    expect(await gifts(a)).toMatchObject([{ status: "diklaim" }]);
    expect(await db.auditLog.count({ where: { actorId: winner, action: "gift.claimed" } })).toBe(1);
    // Penerima yang memakai hadiah: hadiah ajakannya sendiri berupa kode.
    await buyers(winner, 3);
    expect(await gifts(winner)).toHaveLength(1);
  });

  it("4 dan 5. refund membatalkan kode yang belum diklaim saja, dan bisa pulih", async () => {
    const a = await premiumBuyer();
    const orders = await buyers(a, 6);
    const [first, second] = await gifts(a);
    const receiver = await user();
    await claimGift({ id: receiver }, first.code);
    await markRefunded(admin, orders[0].id, "uji refund", new Headers());
    expect((await gifts(a)).map((g) => g.status)).toEqual(["diklaim", "dibatalkan"]);
    await expect(claimGift({ id: await user() }, second.code)).rejects.toMatchObject({ status: 404 });
    await markRefunded(admin, orders[1].id, "uji", new Headers());
    await markRefunded(admin, orders[2].id, "uji", new Headers());
    await markRefunded(admin, orders[3].id, "uji", new Headers());
    expect(await premiumUntil(receiver)).not.toBeNull();
    for (const n of [0, 1, 2, 3]) {
      const friend = orders[n].userId;
      await applyStatus(await db.order.create({ data: { orderId: `GF2-${friend}`, userId: friend, amount: 17000, expiresAt: new Date(Date.now() + 60_000) } }), settlement);
    }
    expect((await gifts(a)).map((g) => g.status)).toEqual(["diklaim", "tersedia"]);
  });

  it("pengajak diblokir, kode salah, batas percobaan, dan tanpa sesi", async () => {
    const a = await premiumBuyer();
    await buyers(a, 3);
    const [{ code }] = await gifts(a);
    await db.user.update({ where: { id: a }, data: { blockedAt: new Date() } });
    const b = await user();
    await expect(claimGift({ id: b }, code)).rejects.toMatchObject({ status: 404 });
    for (let i = 0; i < 4; i++) await expect(claimGift({ id: b }, "salah")).rejects.toMatchObject({ status: 404 });
    await expect(claimGift({ id: b }, "salah")).rejects.toMatchObject({ status: 429 });
    const base = process.env.BETTER_AUTH_URL ?? "http://localhost:3000";
    expect((await claimRoute(new Request(`${base}/api/v1/gifts/claim`, { method: "POST", headers: { origin: base }, body: "{}" }))).status).toBe(401);
  });
});
