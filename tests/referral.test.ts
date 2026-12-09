import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { GET as meRoute } from "@/app/api/v1/referrals/me/route";
import { GET as linkRoute } from "@/app/r/[code]/route";
import { markRefunded } from "@/server/admin/service";
import { auth } from "@/server/auth/auth";
import { db } from "@/server/db";
import { premiumUntil } from "@/server/exam/premium";
import { getReview } from "@/server/exam/service";
import { applyStatus } from "@/server/payment/service";
import { ensureCode, linkReferral, progress, referralStatus, tryoutQuota } from "@/server/referral/service";

const run = Date.now().toString(36);
const ids: string[] = [];
const headers = new Headers();
const settlement = { status_code: "200", transaction_status: "settlement", gross_amount: "17000.00", transaction_id: "t" };

async function user(verified = true) {
  const id = `ref-${run}-${ids.length}`;
  ids.push(id);
  await db.user.create({ data: { id, name: "Rahasia Teman", email: `${id}@ref.local`, emailVerified: verified, termsAcceptedAt: new Date() } });
  return id;
}
async function friend(code: string, verified = true) {
  const id = await user(verified);
  await linkReferral(id, code);
  return id;
}
async function pay(userId: string) {
  const order = await db.order.create({ data: { orderId: `RF-${userId}`, userId, amount: 17000, expiresAt: new Date(Date.now() + 60_000) } });
  await applyStatus(order, settlement);
  return order;
}
const exam = (userId: string) => db.examSession.create({ data: { userId, startedAt: new Date(), expiresAt: new Date(), status: "finished" } });

async function signUp(body: Record<string, unknown>, cookie = "") {
  const email = `daftar-${run}-${ids.length}-${Math.random().toString(36).slice(2, 7)}@ref.local`;
  await auth.api.signUpEmail({ body: { name: "Teman", email, password: "rahasia123", acceptTerms: true, ...body } as never, headers: new Headers(cookie ? { cookie } : {}) });
  const row = await db.user.findUniqueOrThrow({ where: { email }, include: { invitedBy: true } });
  ids.push(row.id);
  return row;
}

beforeAll(() => { vi.stubEnv("TURNSTILE_SECRET_KEY", ""); });
afterAll(async () => {
  await db.order.deleteMany({ where: { userId: { in: ids } } });
  await db.user.deleteMany({ where: { id: { in: ids } } });
  await db.$disconnect();
  vi.unstubAllEnvs();
});

describe("spec 10", () => {
  it("1 dan 2. bonus pendaftaran hanya setelah verifikasi, maksimal 3", async () => {
    const a = await user();
    const code = await ensureCode(a);
    expect(await ensureCode(a)).toBe(code);
    expect(code).toMatch(/^[A-HJKMNP-Z2-9]{8}$/);
    const pending = await friend(code, false);
    expect((await progress(a)).bonus).toBe(0);
    await db.user.update({ where: { id: pending }, data: { emailVerified: true } });
    expect((await progress(a)).bonus).toBe(1);
    for (let i = 0; i < 3; i++) await friend(code);
    expect(await progress(a)).toMatchObject({ verified: 4, bonus: 3 });
    for (let i = 0; i < 3; i++) await exam(a);
    expect((await tryoutQuota(a)).remaining).toBe(1);
    await exam(a);
    expect((await tryoutQuota(a)).remaining).toBe(0);
  });

  it("3 dan 4. pembeli menambah 2; pembeli ketiga memberi Premium; refund mencabutnya", async () => {
    const a = await user();
    const code = await ensureCode(a);
    const friends = [await friend(code), await friend(code), await friend(code)];
    await pay(friends[0]);
    expect((await progress(a)).bonus).toBe(5);
    await pay(friends[1]);
    expect(await premiumUntil(a)).toBeNull();
    const third = await pay(friends[2]);
    expect(await premiumUntil(a)).not.toBeNull();
    await markRefunded({ id: "adm", role: "admin" }, third.id, "uji refund", headers);
    expect(await premiumUntil(a)).toBeNull();
    expect((await progress(a)).bonus).toBe(7);
    // Membeli lagi mengembalikan hadiah yang sama.
    const again = await db.order.create({ data: { orderId: `RF2-${friends[2]}`, userId: friends[2], amount: 17000, expiresAt: new Date(Date.now() + 60_000) } });
    await applyStatus(again, settlement);
    expect(await premiumUntil(a)).not.toBeNull();
    expect(await db.entitlement.count({ where: { userId: a } })).toBe(1);
    const actions = (await db.auditLog.findMany({ where: { actorId: a } })).map((r) => r.action);
    expect(actions.filter((x) => x === "referral.premium_granted")).toHaveLength(2);
    expect(actions).toContain("referral.premium_revoked");
  });

  it("5. kode sendiri, kode salah, akun lama, dan pengajak diblokir tidak tercatat", async () => {
    const a = await user();
    const code = await ensureCode(a);
    await linkReferral(a, code);
    const b = await friend("SALAHKOD");
    const old = await user();
    await auth.api.signUpEmail({ body: { name: "Lama", email: `${old}@ref.local`, password: "rahasia123", acceptTerms: true, referralCode: code } as never, headers });
    expect(await db.referral.count({ where: { inviteeId: { in: [a, b, old] } } })).toBe(0);
    await db.user.update({ where: { id: a }, data: { blockedAt: new Date() } });
    expect((await friend(code)) && (await db.referral.count({ where: { referrerId: a } }))).toBe(0);
  });

  it("pendaftaran mencatat ajakan dari isian atau cookie", async () => {
    const a = await user();
    const code = await ensureCode(a);
    expect((await signUp({ referralCode: code.toLowerCase() })).invitedBy?.referrerId).toBe(a);
    expect((await signUp({}, `tc_ref=${code}`)).invitedBy?.referrerId).toBe(a);
    // Isian yang dikosongkan dihormati.
    expect((await signUp({ referralCode: "" }, `tc_ref=${code}`)).invitedBy).toBeNull();
    expect((await signUp({ referralCode: "ngawur" })).invitedBy).toBeNull();
  });

  it("akun baru lewat Google mencatat ajakan dari cookie", async () => {
    const a = await user();
    const code = await ensureCode(a);
    const base = process.env.BETTER_AUTH_URL ?? "http://localhost:3000";
    const start = await auth.handler(new Request(`${base}/api/auth/sign-in/social`, {
      method: "POST",
      headers: { "content-type": "application/json", origin: base, "cf-connecting-ip": "10.10.0.1" },
      body: JSON.stringify({ provider: "google", callbackURL: "/dashboard" }),
    }));
    const state = new URL((await start.clone().json()).url).searchParams.get("state")!;
    const cookie = [...start.headers.getSetCookie().map((c) => c.split(";")[0]), `tc_ref=${code}`].join("; ");
    const email = `google-${run}@ref.local`;
    const part = (o: object) => Buffer.from(JSON.stringify(o)).toString("base64url");
    const idToken = `${part({ alg: "RS256" })}.${part({ sub: `g-${run}`, email, email_verified: true, name: "Google" })}.x`;
    vi.stubGlobal("fetch", async () => Response.json({ access_token: "a", id_token: idToken, token_type: "Bearer", expires_in: 3600 }));
    await auth.handler(new Request(`${base}/api/auth/callback/google?code=c&state=${state}`, { headers: { cookie, "cf-connecting-ip": "10.10.0.1" } }));
    vi.unstubAllGlobals();
    const row = await db.user.findUniqueOrThrow({ where: { email }, include: { invitedBy: true } });
    ids.push(row.id);
    expect(row.invitedBy?.referrerId).toBe(a);
    expect((await progress(a)).bonus).toBe(1);
  });

  it("tautan menyimpan cookie hanya untuk kode yang dikenal", async () => {
    const code = await ensureCode(await user());
    const open = (c: string) => linkRoute(new Request(`http://localhost:3000/r/${c}`), { params: Promise.resolve({ code: c }) });
    const known = await open(code);
    expect(known.status).toBe(302);
    expect(new URL(known.headers.get("location")!).pathname).toBe("/");
    expect(known.headers.get("set-cookie")).toMatch(new RegExp(`tc_ref=${code}.*HttpOnly`, "i"));
    expect((await open("ZZZZZZZZ")).headers.get("set-cookie")).toBeNull();
  });

  it("6. try out hadiah tidak membuka pembahasan", async () => {
    const a = await user();
    await friend(await ensureCode(a));
    const s = await exam(a);
    await expect(getReview(a, s.id)).rejects.toMatchObject({ status: 402 });
  });

  it("7. respons tidak memuat identitas teman", async () => {
    const a = await user();
    const f = await friend(await ensureCode(a));
    const body = JSON.stringify(await referralStatus(a));
    expect(body).not.toContain(f);
    expect(body).not.toContain("Rahasia");
    expect(Object.keys(JSON.parse(body)).sort()).toEqual(["bonus", "buyers", "code", "gifts", "premiumGranted", "remainingTryouts", "verified"]);
    expect((await meRoute(new Request("http://localhost:3000/api/v1/referrals/me"))).status).toBe(401);
  });
});
