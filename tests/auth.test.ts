import { handleOAuthUserInfo } from "better-auth/oauth2";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { auth } from "@/server/auth/auth";
import { db } from "@/server/db";

const base = process.env.BETTER_AUTH_URL ?? "http://localhost:3000";
let ip = 0;
const nextIp = () => `10.0.0.${++ip}`;

function post(path: string, body: unknown, from = nextIp(), cookie = "") {
  return auth.handler(new Request(`${base}/api/auth${path}`, {
    method: "POST",
    headers: { "content-type": "application/json", origin: base, "cf-connecting-ip": from, cookie },
    body: JSON.stringify(body),
  }));
}
const account = (email: string, extra = {}) => ({ name: "Peserta Uji", email, password: "rahasia123", acceptTerms: true, ...extra });
async function mailLink(run: () => Promise<Response>) {
  const log = vi.spyOn(console, "info").mockImplementation(() => {});
  const res = await run();
  await vi.waitFor(() => expect(log).toHaveBeenCalled());
  const url = String(log.mock.calls[0][0]).match(/https?:\/\/\S+$/)![0];
  log.mockRestore();
  return { res, url };
}
async function verifiedAccount(email: string) {
  const { url } = await mailLink(() => post("/sign-up/email", account(email)));
  return auth.handler(new Request(url, { headers: { "cf-connecting-ip": nextIp() } }));
}
const clean = () => db.user.deleteMany({ where: { email: { endsWith: "@test.local" } } });

beforeAll(async () => { await clean(); await db.verification.deleteMany(); });
afterAll(async () => { await clean(); await db.$disconnect(); });

describe("spec 01", () => {
  it("1. daftar membuat satu akun, mengirim verifikasi, belum bersesi", async () => {
    const { res, url } = await mailLink(() => post("/sign-up/email", account("Satu@test.local")));
    expect(res.status).toBe(200);
    expect(res.headers.get("set-cookie")).toBeNull();
    expect(url).toContain("/api/auth/verify-email?token=");
    const users = await db.user.findMany({ where: { email: "satu@test.local" }, include: { sessions: true } });
    expect(users).toHaveLength(1);
    expect(users[0]).toMatchObject({ emailVerified: false, sessions: [] });
    expect(users[0].termsAcceptedAt).not.toBeNull();
  });

  it("1b. belum verifikasi tidak bisa masuk; tautan verifikasi membuat sesi 30 hari", async () => {
    const login = () => post("/sign-in/email", { email: "satu@test.local", password: "rahasia123" });
    const { res, url } = await mailLink(login);
    expect(res.status).toBe(403);
    const verified = await auth.handler(new Request(url, { headers: { "cf-connecting-ip": nextIp() } }));
    const cookie = verified.headers.get("set-cookie")!;
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=Lax/i);
    expect(cookie).toMatch(/Max-Age=2592000/);
    expect((await db.user.findUniqueOrThrow({ where: { email: "satu@test.local" } })).emailVerified).toBe(true);
    expect((await login()).status).toBe(200);
  });

  it("daftar ganda beda kapital dan tanpa persetujuan ditolak", async () => {
    await post("/sign-up/email", account("SATU@test.local", { password: "sandi-penyusup" }));
    expect(await db.user.count({ where: { email: "satu@test.local" } })).toBe(1);
    expect((await post("/sign-in/email", { email: "satu@test.local", password: "sandi-penyusup" })).status).toBe(401);
    expect((await post("/sign-up/email", account("tanpa@test.local", { acceptTerms: false }))).status).toBe(422);
    expect(await db.user.count({ where: { email: "tanpa@test.local" } })).toBe(0);
  });

  it("2. sandi salah dan email tak dikenal identik", async () => {
    const wrong = await post("/sign-in/email", { email: "satu@test.local", password: "salahsalah" });
    const unknown = await post("/sign-in/email", { email: "tidakada@test.local", password: "salahsalah" });
    expect(wrong.status).toBe(unknown.status);
    expect(await wrong.text()).toBe(await unknown.text());
  });

  it("3. role dari klien tidak berlaku", async () => {
    const res = await post("/sign-up/email", account("peran@test.local", { role: "admin" }));
    const user = await db.user.findUnique({ where: { email: "peran@test.local" } });
    expect({ status: res.status, role: user?.role }).toEqual({ status: 200, role: "participant" });
  });

  it("4. token reset sekali pakai dan mencabut sesi", async () => {
    await verifiedAccount("reset@test.local");
    const { res, url } = await mailLink(() => post("/request-password-reset", { email: "reset@test.local", redirectTo: "/reset-password" }));
    expect(res.status).toBe(200);
    const token = url.match(/reset-password\/([^?\s]+)/)![1];
    const row = await db.verification.findFirstOrThrow({ where: { identifier: { startsWith: "reset-password:" } } });
    expect(row.expiresAt.getTime() - Date.now()).toBeLessThanOrEqual(3_600_000);
    expect((await post("/reset-password", { token, newPassword: "sandibaru123" })).status).toBe(200);
    expect(await db.session.count({ where: { user: { email: "reset@test.local" } } })).toBe(0);
    expect((await post("/reset-password", { token, newPassword: "sandilain123" })).status).toBe(400);
  });

  async function google(email: string, emailVerified: boolean) {
    const ctx = await auth.$context;
    return handleOAuthUserInfo(
      { context: ctx, headers: new Headers(), setCookie: () => {}, setSignedCookie: async () => {}, getCookie: () => null, getSignedCookie: async () => null } as never,
      { userInfo: { id: `g-${email}`, email, name: "Pemilik Asli", emailVerified }, account: { providerId: "google", accountId: `g-${email}` } },
    );
  }

  it("5. Google terverifikasi mengambil alih akun belum terverifikasi: sandi lama dan sesi dicabut", async () => {
    await post("/sign-up/email", account("korban@test.local"));
    const result = await google("korban@test.local", true);
    expect(result.error).toBeNull();
    const user = await db.user.findUniqueOrThrow({ where: { email: "korban@test.local" }, include: { accounts: true, sessions: true } });
    expect(user.accounts.map((a) => a.providerId)).toEqual(["google"]);
    expect(user.sessions).toHaveLength(1); // hanya sesi Google yang baru
    expect(user.emailVerified).toBe(true);
    expect((await post("/sign-in/email", { email: "korban@test.local", password: "rahasia123" })).status).toBe(401);
  });

  it("5b. email Google belum terverifikasi tidak ditautkan", async () => {
    await post("/sign-up/email", account("aman@test.local"));
    const result = await google("aman@test.local", false);
    expect(result.error).toBe("account not linked");
    expect(await db.account.count({ where: { user: { email: "aman@test.local" }, providerId: "credential" } })).toBe(1);
  });

  it("alur login Google penuh (Google dipalsukan) membuat akun dan sesi", async () => {
    const start = await post("/sign-in/social", { provider: "google", callbackURL: "/dashboard", errorCallbackURL: "/masuk" });
    const { url } = await start.json();
    const authorize = new URL(url);
    expect(authorize.searchParams.get("redirect_uri")).toBe(`${base}/api/auth/callback/google`);
    const part = (o: object) => Buffer.from(JSON.stringify(o)).toString("base64url");
    const idToken = `${part({ alg: "RS256" })}.${part({ sub: "g-baru", email: "google@test.local", email_verified: true, name: "Akun Google", picture: "https://example.com/a.png" })}.x`;
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      Response.json({ access_token: "a", id_token: idToken, expires_in: 3600, token_type: "Bearer", scope: "openid email profile" }),
    );
    const cookie = start.headers.getSetCookie().map((c) => c.split(";")[0]).join("; ");
    const done = await auth.handler(new Request(`${base}/api/auth/callback/google?code=x&state=${authorize.searchParams.get("state")}`, {
      headers: { cookie, "cf-connecting-ip": nextIp() },
    }));
    fetchMock.mockRestore();
    expect(done.headers.get("location")).toBe("/dashboard");
    const user = await db.user.findUniqueOrThrow({ where: { email: "google@test.local" }, include: { accounts: true, sessions: true } });
    expect(user.accounts[0].providerId).toBe("google");
    expect(user.sessions).toHaveLength(1);
    const actions = (await db.auditLog.findMany({ where: { actorId: user.id } })).map((r) => `${r.action}:${r.outcome}`);
    expect(actions.sort()).toEqual(["auth.google_linked:success", "auth.login:success"]);
  });

  it.each([
    ["/sign-in/email", 10, { email: "x@test.local", password: "salahsalah" }],
    ["/sign-up/email", 5, { name: "x", email: "x@test.local", password: "rahasia123" }],
    ["/request-password-reset", 3, { email: "x@test.local" }],
  ])("6. rate limit %s = %i/menit", async (path, max, body) => {
    const from = nextIp();
    for (let i = 0; i < max; i++) expect((await post(path, body, from)).status).not.toBe(429);
    expect((await post(path, body, from)).status).toBe(429);
  });
});
