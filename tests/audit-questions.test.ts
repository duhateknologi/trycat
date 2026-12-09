import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { POST as importRoute } from "@/app/api/v1/admin/questions/import/route";
import { GET as auditRoute } from "@/app/api/v1/admin/audit-logs/route";
import { handleAuth } from "@/server/auth/handler";
import { db } from "@/server/db";
import { audit } from "@/server/audit";
import { parseCsv } from "@/server/questions/csv";
import { importQuestions } from "@/server/questions/service";
import { questionSchema } from "@/server/questions/schema";
import { generateTiu, TIU_TOPICS, classic } from "@/server/questions/tiu";

const base = process.env.BETTER_AUTH_URL ?? "http://localhost:3000";
const run = Date.now().toString(36);
const email = `audit-${run}@test.local`;
const agent = `uji-${run}`;
let ip = 0;
const headers = (extra: Record<string, string> = {}) => ({ origin: base, "user-agent": agent, "cf-connecting-ip": `10.9.0.${++ip}`, ...extra });
const post = (path: string, body: unknown, extra: Record<string, string> = {}) =>
  handleAuth(new Request(`${base}/api/auth${path}`, { method: "POST", headers: headers({ "content-type": "application/json", ...extra }), body: JSON.stringify(body) }));
const rows = () => db.auditLog.findMany({ where: { userAgent: agent }, orderBy: { occurredAt: "asc" } });
const cookieOf = (res: Response) => res.headers.getSetCookie().map((c) => c.split(";")[0]).join("; ");

async function link(trigger: () => Promise<unknown>) {
  const log = vi.spyOn(console, "info").mockImplementation(() => {});
  await trigger();
  await vi.waitFor(() => expect(log).toHaveBeenCalled());
  const url = String(log.mock.calls[0][0]).match(/https?:\/\/\S+$/)![0];
  log.mockRestore();
  return url;
}

const question = (code: string, extra: object = {}) => ({
  code: `${run}-${code}`, subtest: "TWK", topic: "Integritas", body: "Soal uji", explanation: "Karena", reference: "UU 20/2001",
  options: ["a", "b", "c", "d", "e"].map((key, i) => ({ key, text: `Opsi ${key}`, score: i ? 0 : 5 })), ...extra,
});

let adminCookie = "";
let userCookie = "";

beforeAll(async () => {
  const verify = await link(() => post("/sign-up/email", { name: "Peserta Uji", email, password: "rahasia123", acceptTerms: true }));
  await handleAuth(new Request(verify, { headers: headers() }));
});
afterAll(async () => {
  await db.user.deleteMany({ where: { email: { contains: run } } });
  await db.question.deleteMany({ where: { code: { startsWith: run } } });
  await db.$disconnect();
});

describe("spec 08 log audit", () => {
  it("1. daftar, verifikasi, login gagal dan berhasil, logout, reset tercatat sekali", async () => {
    await post("/sign-in/email", { email, password: "salah-sekali" });
    const login = await post("/sign-in/email", { email, password: "rahasia123" });
    userCookie = cookieOf(login);
    await post("/sign-out", {}, { cookie: userCookie });
    const reset = await link(() => post("/request-password-reset", { email, redirectTo: "/reset-password" }));
    await post("/reset-password", { newPassword: "sandi-baru-123", token: reset.match(/reset-password\/([^?\s]+)/)![1] });

    const log = await rows();
    expect(log.map((r) => `${r.action}:${r.outcome}`)).toEqual([
      "auth.register:success", "auth.email_verified:success", "auth.login:failure", "auth.login:success",
      "auth.logout:success", "auth.password_reset_request:success", "auth.password_reset:success",
    ]);
    const user = await db.user.findUniqueOrThrow({ where: { email } });
    for (const action of ["auth.email_verified", "auth.logout", "auth.password_reset"]) {
      expect(log.find((r) => r.action === action)?.actorId).toBe(user.id);
    }
    expect(log[2].metadata).toMatchObject({ method: "email", email: "au***@test.local" });
    expect(log[3]).toMatchObject({ actorId: user.id, ip: expect.stringMatching(/^10\.9\./) });
  });

  it("2. tidak ada sandi, token, atau email utuh di log", async () => {
    const dump = JSON.stringify(await rows());
    for (const secret of ["rahasia123", "salah-sekali", "sandi-baru-123", email, "trycat.session"]) expect(dump).not.toContain(secret);
  });

  it("3. UPDATE, DELETE, dan TRUNCATE ditolak database", async () => {
    await expect(db.auditLog.updateMany({ where: { userAgent: agent }, data: { action: "x" } })).rejects.toThrow();
    await expect(db.auditLog.deleteMany({ where: { userAgent: agent } })).rejects.toThrow();
    await expect(db.$executeRaw`TRUNCATE audit_log`).rejects.toThrow();
  });

  it("4. hanya admin yang membaca log dan mengimpor", async () => {
    userCookie = cookieOf(await post("/sign-in/email", { email, password: "sandi-baru-123" }));
    const read = (cookie: string) => auditRoute(new Request(`${base}/api/v1/admin/audit-logs`, { headers: headers({ cookie }) }));
    expect((await read("")).status).toBe(401);
    expect((await read(userCookie)).status).toBe(403);
    const upload = new Request(`${base}/api/v1/admin/questions/import`, { method: "POST", headers: headers({ cookie: userCookie }), body: new FormData() });
    expect((await importRoute(upload)).status).toBe(403);

    await db.user.update({ where: { email }, data: { role: "admin", twoFactorEnabled: true } });
    adminCookie = userCookie;
    expect((await read(adminCookie)).status).toBe(200);
    expect((await rows()).filter((r) => r.outcome === "denied")).toHaveLength(3);
  });

  it("5. aksi tetap jalan saat penulisan log gagal", async () => {
    const spy = vi.spyOn(db.auditLog, "create").mockRejectedValue(new Error("db log mati"));
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    await expect(audit({ action: "x" })).resolves.toBeUndefined();
    expect((await post("/sign-in/email", { email, password: "sandi-baru-123" })).status).toBe(200);
    spy.mockRestore();
    error.mockRestore();
  });

  it("rate limit tercatat", async () => {
    const from = { "cf-connecting-ip": "10.200.0.1" };
    for (let i = 0; i < 4; i++) await post("/request-password-reset", { email: "tak-ada@test.local" }, from);
    expect((await rows()).some((r) => r.action === "security.rate_limited")).toBe(true);
  });
});

describe("spec 02 bank soal", () => {
  it("1 dan 4. dryRun tidak menulis; impor ulang menghasilkan created 0", async () => {
    const items = [question("1"), question("2")];
    expect((await importQuestions(items, true)).created).toBe(2);
    expect(await db.question.count({ where: { code: { startsWith: run } } })).toBe(0);
    expect((await importQuestions(items)).created).toBe(2);
    expect(await importQuestions(items)).toMatchObject({ created: 0, skipped: 2, failed: [] });
  });

  it("2. TKP bernilai kembar, TWK tanpa rujukan, opsi kembar, code ganda gagal dengan alasan", async () => {
    const tkp = question("tkp", { subtest: "TKP", topic: "Profesionalisme", options: question("x").options });
    const result = await importQuestions([
      tkp, question("noref", { reference: "" }), question("twin", { options: question("x").options.map((o) => ({ ...o, text: "sama" })) }),
      question("3"), question("3"),
    ]);
    expect(result.created).toBe(1);
    expect(result.failed.map((f) => f.reason).join("|")).toMatch(/nilai TKP.*rujukan wajib.*opsi kembar.*code ganda/);
  });

  it("3. SVG berbahaya ditolak, SVG biasa diterima", () => {
    const check = (figureSvg: string) => questionSchema.safeParse(question("svg", { figureSvg })).success;
    expect(check('<svg viewBox="0 0 10 10"><circle cx="5" cy="5" r="4"/></svg>')).toBe(true);
    for (const bad of [
      "<svg><script>alert(1)</script></svg>", '<svg onload="alert(1)"></svg>', '<svg><circle onclick="x()" r="1"/></svg>',
      '<svg><rect fill="url(http://jahat)"/></svg>', "<svg><foreignObject></foreignObject></svg>", '<svg></svg><img src=x onerror=1>',
      '<svg><path d="M0"/onload="1"></svg>',
    ]) expect(check(bad), bad).toBe(false);
  });

  it("5. admin mengimpor CSV lewat API; file rusak 422", async () => {
    const send = (name: string, content: string) => {
      const body = new FormData();
      body.set("file", new File([content], name));
      return importRoute(new Request(`${base}/api/v1/admin/questions/import`, { method: "POST", headers: headers({ cookie: adminCookie }), body }));
    };
    const csv = `code;subtest;topic;body;a;b;c;d;e;scores;explanation;reference\r\n${run}-csv;TWK;Integritas;"Soal; ""kutip""";A1;B1;C1;D1;E1;50000;Karena;UU\r\n`;
    expect((await (await send("a.csv", csv)).json()).data).toMatchObject({ created: 1, failed: [] });
    expect(parseCsv(csv)[0].body).toBe('Soal; "kutip"');
    expect((await send("a.json", "{rusak")).status).toBe(422);
  });

  it("6. generator TIU: 1000 sampel tiap tipe, satu kunci dan tanpa opsi kembar", { timeout: 60_000 }, () => {
    TIU_TOPICS.forEach((topic, index) => {
      for (let i = 0; i < 1000; i++) {
        const q = generateTiu(index);
        const parsed = questionSchema.safeParse(q);
        expect(parsed.success, `${topic}: ${parsed.error?.issues[0]?.message} ${q.body}`).toBe(true);
      }
    });
  });

  it("kunci Berhitung cocok dengan hitungan ulang", () => {
    const index = TIU_TOPICS.indexOf("Berhitung");
    for (let i = 0; i < 1000; i++) {
      const q = generateTiu(index, () => classic(index));
      const expr = q.body.replace(" = ...", "").replace(/(\d+)%/g, "($1/100)").replace(/(\d),(\d)/g, "$1.$2").replace(/⅔/g, "(2/3)")
        .replace(/×/g, "*").replace(/−/g, "-").replace(/√(\d+)/g, "Math.sqrt($1)").replace(/²/g, "**2").replace(/³/g, "**3");
      expect(expr).toMatch(/^[\d\s.+\-*/()Mathsqr]+$/);
      const expected = Math.round(Function(`return ${expr}`)() * 100) / 100;
      const key = q.options.find((o) => o.score === 5)!.text!;
      expect(Number(key.replace(/\./g, "").replace(",", ".")), q.body).toBe(expected);
    }
  });
});
