import { z } from "zod";
import { audit } from "@/server/audit";
import { db } from "@/server/db";
import { fail, ok } from "@/server/http/response";
import { getStatus, validSignature } from "@/server/payment/midtrans";
import { applyStatus } from "@/server/payment/service";

const schema = z.object({
  order_id: z.string().max(100),
  status_code: z.string().max(10),
  gross_amount: z.string().max(30),
  signature_key: z.string().max(200),
});

export async function POST(request: Request) {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success || !validSignature(parsed.data)) {
    await audit({ action: "payment.webhook_rejected", outcome: "denied", headers: request.headers });
    return fail(403, "invalid_signature");
  }
  const order = await db.order.findUnique({ where: { orderId: parsed.data.order_id } });
  if (!order) {
    await audit({ action: "payment.unknown_order", outcome: "failure", headers: request.headers, targetType: "order", targetId: parsed.data.order_id });
    return ok(null);
  }
  try {
    await applyStatus(order, await getStatus(order.orderId));
  } catch (e) {
    console.error("Webhook gagal diproses", (e as Error).message);
    return fail(500, "retry"); // Midtrans akan mengirim ulang
  }
  return ok(null);
}
