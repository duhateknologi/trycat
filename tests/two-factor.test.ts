import { createOTP } from "@better-auth/utils/otp";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { GET as adminReports } from "@/app/api/v1/admin/reports/route";
import { auth } from "@/server/auth/auth";
import { db } from "@/server/db";

vi.hoisted(() => {
  process.env.GOOGLE_CLIENT_ID ||= "uji-client";
  process.env.GOOGLE_CLIENT_SECRET ||= "uji-secret";
});
const base = process.env.BETTER_AUTH_URL ?? "http://localhost:3000";
let ip = 0;
const post = (path: string, body: unknown, cookie = "") => auth.handler(new Request(`${base}/api/auth${path}`, {
  method: "POST",
  headers: { "content-type": "application/json", origin: base, "cf-connecting-ip": `10.9.${++ip >> 8}.${ip % 256}`, cookie },
  body: JSON.stringify(body),
}));
const jar = (res: Response) => res.headers.getSetCookie().filter((c) => !/Max-Age=0/i.test(c)).map((c) => c.split(";")[0]).join("; ");
const email = "totp@dua.local";
const login = () => post("/sign-in/email", { email, password: "rahasia123" });
const totp = (secret: string) => createOTP(secret).totp();
const sessionUser = async (cookie: string) => (await auth.api.getSession({ headers: new Headers({ cookie }) }))?.user;
const clean = () => db.user.deleteMany({ where: { email: { endsWith: "@dua.local" } } });
let secret = "";
let codes: string[] = [];

beforeAll(async () => {
  await clean();
  await db.verification.deleteMany();
  vi.spyOn(console, "info").mockImplementation(() => {});
  await post("/sign-up/email", { name: "Uji Dua", email, password: "rahasia123", acceptTerms: true });
  await db.user.update({ where: { email }, data: { emailVerified: true } });
});
afterAll(async () => { await clean(); await db.$disconnect(); });

describe("spec 09", () => {
  it("aktif hanya setelah satu kode benar; sesi lama diputus", async () => {
    const other = jar(await login());
    const cookie = jar(await login());
    const enabled = await post("/two-factor/enable", { password: "rahasia123" }, cookie);
    const data = await enabled.json();
    codes = data.backupCodes;
    // Parameter secret berbentuk base32 dari rahasia asli.
    const { base32 } = await import("@better-auth/utils/base32");
    secret = new TextDecoder().decode(base32.decode(new URL(data.totpURI).searchParams.get("secret")!));
    expect((await sessionUser(cookie) as { twoFactorEnabled?: boolean }).twoFactorEnabled).toBeFalsy();
    const verified = await post("/two-factor/verify-totp", { code: await totp(secret) }, cookie);
    expect(verified.status).toBe(200);
    expect(await sessionUser(other)).toBeUndefined();
    const user = await db.user.findUniqueOrThrow({ where: { email } });
    expect(user.twoFactorEnabled).toBe(true);
    expect(await db.auditLog.count({ where: { actorId: user.id, action: "auth.2fa_enabled" } })).toBe(1);
  });

  it("1. sandi benar belum membuat sesi sebelum kode benar", async () => {
    const res = await login();
    expect((await res.clone().json()).twoFactorRedirect).toBe(true);
    expect(await sessionUser(jar(res))).toBeUndefined();
    expect((await post("/two-factor/verify-totp", { code: "000000" }, jar(res))).status).toBe(401);
    expect((await post("/two-factor/verify-totp", { code: await totp(secret), trustDevice: true }, jar(res))).status).toBe(400);
    const ok = await post("/two-factor/verify-totp", { code: await totp(secret) }, jar(res));
    expect(await sessionUser(jar(ok))).toBeDefined();
  });

  it("2. login Google ditolak untuk akun ber-TOTP, lewat callback asli", async () => {
    const user = await db.user.findUniqueOrThrow({ where: { email } });
    const start = await post("/sign-in/social", { provider: "google", callbackURL: "/dashboard", errorCallbackURL: "/masuk" });
    const state = new URL((await start.clone().json()).url).searchParams.get("state")!;
    const part = (o: object) => Buffer.from(JSON.stringify(o)).toString("base64url");
    const idToken = `${part({ alg: "RS256" })}.${part({ sub: "g-1", email, email_verified: true, name: "Uji" })}.x`;
    vi.stubGlobal("fetch", async () => Response.json({ access_token: "a", id_token: idToken, token_type: "Bearer", expires_in: 3600 }));
    const before = await db.session.count({ where: { userId: user.id } });
    const res = await auth.handler(new Request(`${base}/api/auth/callback/google?code=c&state=${state}`, { headers: { cookie: jar(start), "cf-connecting-ip": "10.8.0.1" } }));
    vi.unstubAllGlobals();
    expect(res.headers.get("location")).toContain("error=unable_to_create_session");
    expect(await db.session.count({ where: { userId: user.id } })).toBe(before);
  });

  it("4. kode cadangan sekali pakai", async () => {
    const use = async () => post("/two-factor/verify-backup-code", { code: codes[0] }, jar(await login()));
    expect((await use()).status).toBe(200);
    expect((await use()).status).toBe(401);
  });

  it("3 dan 5. admin tanpa TOTP 403; nonaktif butuh sandi; admin tidak bisa menonaktifkan", async () => {
    const challenge = jar(await login());
    const cookie = jar(await post("/two-factor/verify-totp", { code: await totp(secret) }, challenge));
    const call = () => adminReports(new Request(`${base}/api/v1/admin/reports`, { headers: { cookie } }));
    expect((await post("/two-factor/disable", { password: "salahsalah" }, cookie)).status).toBe(400);
    await db.user.update({ where: { email }, data: { role: "admin" } });
    expect((await call()).status).toBe(200);
    expect((await post("/two-factor/disable", { password: "rahasia123" }, cookie)).status).toBe(403);
    await db.user.update({ where: { email }, data: { twoFactorEnabled: false } });
    expect((await call()).status).toBe(403);
  });
});
