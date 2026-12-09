import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { GET as readSettings, POST as writeSettings } from "@/app/api/v1/admin/settings/route";
import { GET as publicSettings } from "@/app/api/v1/settings/public/route";
import { userAction } from "@/server/admin/service";
import { db } from "@/server/db";
import { createOrder } from "@/server/payment/service";
import { tryoutQuota } from "@/server/referral/service";
import {
  DEFAULTS, cancelChange, clearSettingsCache, getFreeTryouts, getPremiumEnd, getPrice, normalizeValue, overview, pickEffective,
  resolveValue, scheduleChange, SettingError,
} from "@/server/settings/service";

const run = Date.now().toString(36);
const admin = { id: `adm-set-${run}`, role: "admin" };
const headers = new Headers();
const users: string[] = [];
const sent: { transaction_details: { gross_amount: number } }[] = [];

const reset = async () => { await db.settingChange.deleteMany({ where: { createdById: admin.id } }); clearSettingsCache(); };
const plus = (ms: number) => new Date(Date.now() + ms);
const reject = async (work: Promise<unknown>) => (await work.then(() => null, (e: unknown) => e)) as SettingError | null;

async function user() {
  const id = `set-${run}-${users.length}`;
  users.push(id);
  await db.user.create({ data: { id, name: "Peserta", email: `${id}@set.local`, emailVerified: true, termsAcceptedAt: new Date() } });
  return id;
}

beforeAll(async () => {
  expect(await db.settingChange.count({ where: { cancelledAt: null } })).toBe(0); // uji mengandalkan nilai bawaan
  vi.stubEnv("MIDTRANS_SERVER_KEY", "SB-Mid-server-uji");
  vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => {
    if (url.endsWith("/v2/charge")) {
      sent.push(JSON.parse(init!.body as string));
      return Response.json({ status_code: "201", transaction_id: "trx", actions: [{ name: "generate-qr-code", url: "https://api.sandbox.midtrans.com/qr" }] });
    }
    return Response.json({ status_code: "200", transaction_status: "pending", gross_amount: "17000.00" });
  });
});

afterAll(async () => {
  await reset();
  await db.order.deleteMany({ where: { userId: { in: users } } });
  await db.examSession.deleteMany({ where: { userId: { in: users } } });
  await db.entitlement.deleteMany({ where: { userId: { in: users } } });
  await db.user.deleteMany({ where: { id: { in: users } } });
  await db.$disconnect();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("spec 14: nilai berlaku", () => {
  const row = (key: "price", value: string, from: string, created = "2026-12-01T00:00:00Z") => ({ key, value, effectiveFrom: new Date(from), createdAt: new Date(created) });

  it("tanpa perubahan memakai nilai bawaan", async () => {
    expect(await getPrice(true)).toBe(17_000);
    expect(+(await getPremiumEnd(true))).toBe(+new Date(DEFAULTS.premium_end));
    expect(await getFreeTryouts(true)).toBe(1);
  });

  it("memilih effectiveFrom terbaru yang sudah lewat; yang terjadwal menunggu (jam disimulasikan)", () => {
    const rows = [row("price", "20000", "2026-12-10T00:00:00Z"), row("price", "25000", "2026-12-20T00:00:00Z")];
    expect(resolveValue(rows, "price", new Date("2026-12-09T00:00:00Z"))).toBe("17000");
    expect(resolveValue(rows, "price", new Date("2026-12-10T00:00:00Z"))).toBe("20000");
    expect(resolveValue(rows, "price", new Date("2026-12-19T23:59:59Z"))).toBe("20000");
    expect(resolveValue(rows, "price", new Date("2026-12-20T00:00:00Z"))).toBe("25000");
    expect(pickEffective(rows, "price", new Date("2026-12-09T00:00:00Z"))).toBeUndefined();
  });

  it("validasi nilai", () => {
    const now = new Date();
    expect(normalizeValue("price", "20000", now)).toBe("20000");
    for (const bad of ["999", "500001", "abc", "1.5", "-1", ""]) expect(() => normalizeValue("price", bad, now)).toThrow(SettingError);
    expect(normalizeValue("free_tryouts", "0", now)).toBe("0");
    expect(() => normalizeValue("free_tryouts", "11", now)).toThrow(SettingError);
    expect(normalizeValue("premium_end", "2028-12-31", now)).toBe("2028-12-31T23:59:59+07:00");
    expect(() => normalizeValue("premium_end", "2029-01-01", now)).toThrow(SettingError);
    expect(() => normalizeValue("premium_end", "2020-01-01", now)).toThrow(SettingError);
    expect(() => normalizeValue("premium_end", "2027-02-30", now)).toThrow(SettingError);
    expect(() => normalizeValue("premium_end", "besok", now)).toThrow(SettingError);
  });
});

describe("spec 14: mengubah, menjadwalkan, membatalkan", () => {
  it("harga langsung berlaku: pesanan baru memakai harga baru, pesanan lama tidak berubah", async () => {
    const buyer = await user();
    const before = await createOrder({ id: buyer });
    await db.order.updateMany({ where: { id: before.id }, data: { status: "expired" } });
    await scheduleChange(admin, { key: "price", value: "20000", reason: "uji harga" }, headers);
    expect(await getPrice()).toBe(20_000); // cache dibersihkan oleh perubahan
    const after = await createOrder({ id: buyer });
    expect(after.amount).toBe(20_000);
    expect(sent.at(-1)?.transaction_details.gross_amount).toBe(20_000);
    expect((await db.order.findUniqueOrThrow({ where: { id: before.id } })).amount).toBe(17_000);
    await reset();
    expect(await getPrice(true)).toBe(17_000);
  });

  it("perubahan terjadwal belum berlaku, lalu berlaku tepat waktu", async () => {
    await scheduleChange(admin, { key: "price", value: "22000", effectiveFrom: plus(1_500), reason: "uji jadwal" }, headers);
    expect(await getPrice()).toBe(17_000);
    expect((await overview()).settings.find((s) => s.key === "price")?.scheduled).toHaveLength(1);
    await new Promise((r) => setTimeout(r, 1_700));
    expect(await getPrice()).toBe(22_000);
    await reset();
  });

  it("perubahan terjadwal bisa dibatalkan; yang sudah berlaku tidak", async () => {
    const later = await scheduleChange(admin, { key: "price", value: "30000", effectiveFrom: plus(3_600_000), reason: "uji batal" }, headers);
    await cancelChange(admin, later.id, "salah jadwal", headers);
    expect((await overview()).settings.find((s) => s.key === "price")?.scheduled).toHaveLength(0);
    expect((await reject(cancelChange(admin, later.id, "lagi", headers)))?.status).toBe(409);
    const now = await scheduleChange(admin, { key: "price", value: "21000", reason: "uji berlaku" }, headers);
    expect((await reject(cancelChange(admin, now.id, "terlambat", headers)))?.code).toBe("already_effective");
    expect((await reject(cancelChange(admin, crypto.randomUUID(), "x", headers)))?.status).toBe(404);
    await reset();
  });

  it("waktu berlaku yang sama untuk key yang sama ditolak; yang dibatalkan boleh dipakai ulang", async () => {
    const at = plus(3_600_000);
    const first = await scheduleChange(admin, { key: "free_tryouts", value: "2", effectiveFrom: at, reason: "satu" }, headers);
    expect((await reject(scheduleChange(admin, { key: "free_tryouts", value: "3", effectiveFrom: at, reason: "dua" }, headers)))?.status).toBe(409);
    await cancelChange(admin, first.id, "ganti", headers);
    await scheduleChange(admin, { key: "free_tryouts", value: "3", effectiveFrom: at, reason: "dua lagi" }, headers);
    await reset();
  });

  it("waktu berlaku di masa lalu atau terlalu jauh ditolak", async () => {
    expect((await reject(scheduleChange(admin, { key: "price", value: "20000", effectiveFrom: plus(-3_600_000), reason: "lampau" }, headers)))?.code).toBe("effective_in_past");
    expect((await reject(scheduleChange(admin, { key: "price", value: "20000", effectiveFrom: plus(400 * 86_400_000), reason: "jauh" }, headers)))?.code).toBe("effective_too_far");
  });

  it("jatah gratis mengubah sisa kuota tanpa pernah negatif", async () => {
    const id = await user();
    expect((await tryoutQuota(id)).remaining).toBe(1);
    await scheduleChange(admin, { key: "free_tryouts", value: "3", reason: "naik" }, headers);
    expect((await tryoutQuota(id)).remaining).toBe(3);
    await db.examSession.create({ data: { userId: id, expiresAt: new Date() } });
    expect((await tryoutQuota(id)).remaining).toBe(2);
    await scheduleChange(admin, { key: "free_tryouts", value: "0", effectiveFrom: plus(1_200), reason: "nol" }, headers);
    await new Promise((r) => setTimeout(r, 1_400));
    expect((await tryoutQuota(id)).remaining).toBe(0); // 0 - 1 terpakai, tidak negatif
    await reset();
  });

  it("tanggal akhir baru hanya untuk Premium yang diberikan sesudahnya", async () => {
    const early = await user();
    const late = await user();
    await userAction(admin, early, "premium", "uji lama", headers);
    await scheduleChange(admin, { key: "premium_end", value: "2028-06-30", reason: "perpanjang" }, headers);
    await userAction(admin, late, "premium", "uji baru", headers);
    const end = async (id: string) => (await db.entitlement.findFirstOrThrow({ where: { userId: id } })).expiresAt.toISOString();
    expect(await end(early)).toBe(new Date(DEFAULTS.premium_end).toISOString());
    expect(await end(late)).toBe(new Date("2028-06-30T23:59:59+07:00").toISOString());
    await reset();
  });

  it("perubahan dan pembatalan tercatat di log audit", async () => {
    const a = await scheduleChange(admin, { key: "price", value: "23000", effectiveFrom: plus(3_600_000), reason: "audit" }, headers);
    await cancelChange(admin, a.id, "audit batal", headers);
    const logs = await db.auditLog.findMany({ where: { actorId: admin.id, action: { startsWith: "settings." } } });
    const made = logs.find((l) => l.action === "settings.change_scheduled" && (l.metadata as { to?: string })?.to === "23000");
    expect(made && (made.metadata as { from: string }).from).toBe("17000");
    expect(logs.some((l) => l.action === "settings.change_cancelled" && l.targetId === "price")).toBe(true);
    await reset();
  });
});

describe("spec 14: API", () => {
  it("admin API menolak tanpa sesi; API publik terbuka dan memakai cache", async () => {
    const req = (method: string) => new Request("http://localhost/api/v1/admin/settings", { method, headers: { origin: "http://localhost:3000" }, body: method === "POST" ? "{}" : undefined });
    expect((await readSettings(req("GET"))).status).toBe(401);
    expect((await writeSettings(req("POST"))).status).toBe(401);
    const pub = await publicSettings();
    expect(pub.status).toBe(200);
    expect(pub.headers.get("cache-control")).toContain("max-age=60");
    expect((await pub.json()).data).toMatchObject({ price: 17_000, freeTryouts: 1 });
  });
});
