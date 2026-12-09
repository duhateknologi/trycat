import { createHash } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { POST as webhook } from "@/app/api/webhooks/midtrans/route";
import { db } from "@/server/db";
import { premiumUntil } from "@/server/exam/premium";
import { createOrder, getOrder } from "@/server/payment/service";

const key = "SB-Mid-server-uji";
const ids: string[] = [];
let remote = { status_code: "200", transaction_status: "pending", gross_amount: "17000.00" };
const sent: { transaction_details: { gross_amount: number } }[] = [];

beforeAll(() => {
  vi.stubEnv("MIDTRANS_SERVER_KEY", key);
  vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => {
    if (url.endsWith("/v2/charge")) {
      sent.push(JSON.parse(init!.body as string));
      return Response.json({ status_code: "201", transaction_id: "trx", actions: [{ name: "generate-qr-code", url: "https://api.sandbox.midtrans.com/qr" }] });
    }
    return Response.json(remote);
  });
});

afterAll(async () => {
  await db.order.deleteMany({ where: { userId: { in: ids } } });
  await db.user.deleteMany({ where: { id: { in: ids } } });
  await db.$disconnect();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

async function order() {
  const id = `pay-${crypto.randomUUID()}`;
  ids.push(id);
  await db.user.create({ data: { id, name: "Pembeli", email: `${id}@contoh.id`, termsAcceptedAt: new Date() } });
  remote = { status_code: "200", transaction_status: "pending", gross_amount: "17000.00" };
  const view = await createOrder({ id });
  const row = await db.order.findUniqueOrThrow({ where: { id: view.id } });
  return { userId: id, row, view };
}

function notify(orderId: string, serverKey = key) {
  const body = { order_id: orderId, status_code: "200", gross_amount: "17000.00" };
  const signature_key = createHash("sha512").update(orderId + "200" + "17000.00" + serverKey).digest("hex");
  return webhook(new Request("http://localhost/api/webhooks/midtrans", { method: "POST", body: JSON.stringify({ ...body, signature_key }) }));
}

describe("spec 04 pembayaran", () => {
  it("harga dari server dan order pending dipakai ulang", async () => {
    const { userId, view } = await order();
    expect(sent.at(-1)!.transaction_details.gross_amount).toBe(17000);
    expect((await createOrder({ id: userId })).id).toBe(view.id);
  });

  it("tanda tangan salah 403 tanpa perubahan", async () => {
    const { userId, row } = await order();
    remote.transaction_status = "settlement";
    expect((await notify(row.orderId, "kunci-lain")).status).toBe(403);
    expect(await premiumUntil(userId)).toBeNull();
  });

  it("settlement dua kali menghasilkan satu Premium dan tidak turun status", async () => {
    const { userId, row } = await order();
    remote.transaction_status = "settlement";
    await Promise.all([notify(row.orderId), notify(row.orderId)]);
    remote.transaction_status = "expire";
    await notify(row.orderId);
    expect(await db.entitlement.count({ where: { userId } })).toBe(1);
    expect((await db.order.findUniqueOrThrow({ where: { id: row.id } })).status).toBe("paid");
    expect(await db.auditLog.count({ where: { targetId: row.orderId, action: "payment.paid" } })).toBe(1);
    await expect(createOrder({ id: userId })).rejects.toMatchObject({ status: 409 });
  });

  it("nominal tidak cocok tidak mengaktifkan", async () => {
    const { userId, row } = await order();
    remote = { status_code: "200", transaction_status: "settlement", gross_amount: "1000.00" };
    await notify(row.orderId);
    expect(await premiumUntil(userId)).toBeNull();
  });

  it("tanpa webhook, cek status mengaktifkan; order orang lain 404", async () => {
    const { userId, view } = await order();
    await expect(getOrder("orang-lain", view.id)).rejects.toMatchObject({ status: 404 });
    remote.transaction_status = "settlement";
    expect((await getOrder(userId, view.id)).status).toBe("paid");
    expect(await premiumUntil(userId)).not.toBeNull();
  });

  it("order tak dikenal dijawab 200", async () => {
    expect((await notify("TC-tidak-ada")).status).toBe(200);
  });
});
