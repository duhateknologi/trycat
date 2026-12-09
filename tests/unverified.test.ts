import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { suggestEmail } from "@/features/auth/email-typo";
import { auth } from "@/server/auth/auth";
import { purgeUnverified } from "@/server/auth/unverified";
import { db } from "@/server/db";

const base = process.env.BETTER_AUTH_URL ?? "http://localhost:3000";
let ip = 100;
const nextIp = () => `10.1.0.${++ip}`;

function post(path: string, body: unknown) {
  return auth.handler(new Request(`${base}/api/auth${path}`, {
    method: "POST",
    headers: { "content-type": "application/json", origin: base, "cf-connecting-ip": nextIp() },
    body: JSON.stringify(body),
  }));
}
const account = (email: string, password: string) => ({ name: "Peserta Uji", email, password, acceptTerms: true });
async function mailLink(run: () => Promise<Response>) {
  const log = vi.spyOn(console, "info").mockImplementation(() => {});
  const res = await run();
  await vi.waitFor(() => expect(log).toHaveBeenCalled());
  const url = String(log.mock.calls[0][0]).match(/https?:\/\/\S+$/)![0];
  log.mockRestore();
  return { res, url };
}
const open = (url: string) => auth.handler(new Request(url, { headers: { "cf-connecting-ip": nextIp() } }));
const login = (email: string, password: string) => post("/sign-in/email", { email, password });
const clean = () => db.user.deleteMany({ where: { email: { endsWith: "@unv.local" } } });
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

beforeAll(async () => { await clean(); await db.verification.deleteMany(); });
afterAll(async () => { await clean(); await db.$disconnect(); });

describe("spec 12 A: daftar ulang menimpa akun belum terverifikasi", () => {
  it("penyusup mendaftar dengan email korban; pemilik asli mendaftar: sandi penyusup tidak berlaku", async () => {
    await mailLink(() => post("/sign-up/email", account("korban@unv.local", "sandi-penyusup")));
    const { res, url } = await mailLink(() => post("/sign-up/email", account("korban@unv.local", "sandi-pemilik-asli")));
    expect(res.status).toBe(200);
    expect(await db.user.count({ where: { email: "korban@unv.local" } })).toBe(1);
    await open(url);
    expect((await login("korban@unv.local", "sandi-penyusup")).status).toBe(401);
    expect((await login("korban@unv.local", "sandi-pemilik-asli")).status).toBe(200);
  });

  it("tautan verifikasi lama (dari sebelum ditimpa) tidak memverifikasi akun baru", async () => {
    const first = await mailLink(() => post("/sign-up/email", account("basi@unv.local", "sandi-pertama")));
    await sleep(2200);
    await mailLink(() => post("/sign-up/email", account("basi@unv.local", "sandi-kedua")));
    const res = await open(first.url);
    expect(res.headers.get("location") ?? "").toContain("/masuk?verifikasi=kedaluwarsa");
    expect((await db.user.findUniqueOrThrow({ where: { email: "basi@unv.local" } })).emailVerified).toBe(false);
  });

  it("email yang sudah terverifikasi tidak ditimpa", async () => {
    const { url } = await mailLink(() => post("/sign-up/email", account("tetap@unv.local", "sandi-asli-123")));
    await open(url);
    await post("/sign-up/email", account("tetap@unv.local", "sandi-penyusup"));
    expect((await login("tetap@unv.local", "sandi-asli-123")).status).toBe(200);
    expect((await login("tetap@unv.local", "sandi-penyusup")).status).toBe(401);
  });

  it("penimpaan dicatat di log audit dengan email tersamar", async () => {
    const row = await db.auditLog.findFirst({ where: { action: "auth.unverified_replaced" }, orderBy: { occurredAt: "desc" } });
    expect(row?.actorRole).toBe("guest");
    expect(JSON.stringify(row?.metadata)).toContain("***@unv.local");
  });
});

describe("spec 12 B: pembersihan akun belum terverifikasi", () => {
  const stamp = (email: string, days: number, extra = {}) => db.user.create({
    data: { id: `u-${email}`, name: "Uji", email, createdAt: new Date(Date.now() - days * 86_400_000), ...extra },
  });
  it("menghapus yang lewat 7 hari saja, dan mencatat jumlahnya", async () => {
    await stamp("lama@unv.local", 8);
    await stamp("baru@unv.local", 1);
    await stamp("verif@unv.local", 30, { emailVerified: true });
    await stamp("blok@unv.local", 30, { blockedAt: new Date() });
    expect(await purgeUnverified()).toBeGreaterThanOrEqual(1);
    const left = (await db.user.findMany({ where: { email: { in: ["lama@unv.local", "baru@unv.local", "verif@unv.local", "blok@unv.local"] } } })).map((u) => u.email).sort();
    expect(left).toEqual(["baru@unv.local", "blok@unv.local", "verif@unv.local"]);
    expect(await db.auditLog.count({ where: { action: "auth.unverified_purged" } })).toBeGreaterThan(0);
  });
});

describe("spec 12 D: reset sandi memverifikasi email", () => {
  it("akun belum terverifikasi yang berhasil reset sandi menjadi terverifikasi dan bisa masuk", async () => {
    await mailLink(() => post("/sign-up/email", account("lupa@unv.local", "sandi-lama-123")));
    const { url } = await mailLink(() => post("/request-password-reset", { email: "lupa@unv.local", redirectTo: "/reset-password" }));
    const token = url.match(/reset-password\/([^?\s]+)/)![1];
    expect((await post("/reset-password", { token, newPassword: "sandi-baru-123" })).status).toBe(200);
    expect((await db.user.findUniqueOrThrow({ where: { email: "lupa@unv.local" } })).emailVerified).toBe(true);
    expect((await login("lupa@unv.local", "sandi-baru-123")).status).toBe(200);
    expect((await login("lupa@unv.local", "sandi-lama-123")).status).toBe(401);
  });
});

describe("spec 12 C: saran salah ketik domain", () => {
  it.each([
    ["budi@gmial.com", "budi@gmail.com"],
    ["budi@gmai.com", "budi@gmail.com"],
    ["budi@yaho.com", "budi@yahoo.com"],
    ["budi@hotmial.com", "budi@hotmail.com"],
    ["budi@gmail.com", null],
    ["budi@kantor.go.id", null],
    ["budi", null],
  ])("%s → %s", (input, expected) => expect(suggestEmail(input)).toBe(expected));
});
