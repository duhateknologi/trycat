import { randomBytes } from "node:crypto";
import { Prisma, type Order } from "@/generated/prisma/client";
import { audit } from "../audit";
import { db } from "../db";
import { premiumUntil } from "../exam/premium";
import { syncReferrerOf } from "../referral/service";
import { chargeQris, configured, getStatus, type MidtransStatus } from "./midtrans";
import { getPremiumEnd, getPrice } from "../settings/service";
import { ORDER_MINUTES } from "./price";

export class PaymentError extends Error {
  constructor(public status: number, public code: string) {
    super(code);
  }
}

const view = (o: Order) => ({
  id: o.id,
  status: o.status,
  amount: o.amount,
  hasQr: !!o.qrUrl,
  remainingSeconds: o.status === "pending" ? Math.max(0, Math.ceil((o.expiresAt.getTime() - Date.now()) / 1000)) : 0,
});

const record = (action: string, order: Order, outcome: "success" | "failure" = "success") =>
  audit({ action, outcome, actor: { id: order.userId }, targetType: "order", targetId: order.orderId });

/** Menerapkan status dari Midtrans. Hanya dipanggil dengan jawaban Status API, bukan isi webhook. */
export async function applyStatus(order: Order, s: MidtransStatus) {
  const status = s.transaction_status;
  if (status === "settlement" && s.fraud_status !== "deny") {
    if (Number(s.gross_amount) !== order.amount) return record("payment.amount_mismatch", order, "failure");
    const end = await getPremiumEnd(true);
    const activated = await db.$transaction(async (tx) => {
      const { count } = await tx.order.updateMany({
        where: { id: order.id, status: { notIn: ["paid", "refunded"] } },
        data: { status: "paid", paidAt: new Date(), midtransTransactionId: s.transaction_id },
      });
      if (!count) return false;
      await tx.entitlement.upsert({
        where: { userId_source: { userId: order.userId, source: order.orderId } },
        create: { userId: order.userId, source: order.orderId, expiresAt: end },
        update: {},
      });
      return true;
    });
    if (!activated) return;
    await record("payment.paid", order);
    await syncReferrerOf(order.userId);
    // Dua pembayaran dari satu akun perlu dikembalikan manual.
    const paid = await db.order.count({ where: { userId: order.userId, status: "paid" } });
    const gifted = await db.entitlement.count({ where: { userId: order.userId, source: { startsWith: "gift:" }, revokedAt: null } });
    if (paid > 1 || gifted) await record("payment.duplicate", order, "failure");
    return;
  }
  const next = status === "expire" ? "expired" : status && ["deny", "cancel", "failure"].includes(status) ? "failed" : null;
  if (!next) return;
  const { count } = await db.order.updateMany({ where: { id: order.id, status: "pending" }, data: { status: next } });
  if (count) await record(`payment.${next}`, order);
}

/** Bertanya ke Midtrans lalu menutup order yang sudah lewat waktu. */
export async function syncOrder(order: Order) {
  await applyStatus(order, await getStatus(order.orderId));
  if (order.expiresAt.getTime() < Date.now()) {
    const { count } = await db.order.updateMany({ where: { id: order.id, status: "pending" }, data: { status: "expired" } });
    if (count) await record("payment.expired", order);
  }
}

export async function createOrder(user: { id: string }, headers?: Headers) {
  const [price, end] = await Promise.all([getPrice(true), getPremiumEnd(true)]);
  if (Date.now() > end.getTime()) throw new PaymentError(410, "sales_closed");
  if (!configured()) throw new PaymentError(503, "payment_unavailable");
  const account = await db.user.findUnique({ where: { id: user.id }, select: { termsAcceptedAt: true } });
  if (!account?.termsAcceptedAt) throw new PaymentError(403, "terms_required");

  const pending = await db.order.findFirst({ where: { userId: user.id, status: "pending" } });
  if (pending) {
    if (pending.expiresAt.getTime() > Date.now() && pending.qrUrl) return view(pending);
    // Bisa saja sudah dibayar: tanya Midtrans dulu sebelum membuat QR baru.
    await syncOrder(pending).catch(() => {});
    await db.order.updateMany({ where: { id: pending.id, status: "pending" }, data: { status: "expired" } });
  }
  if (await premiumUntil(user.id)) throw new PaymentError(409, "already_premium");

  const orderId = `TC-${Date.now().toString(36)}-${randomBytes(6).toString("hex")}`;
  let order: Order;
  try {
    order = await db.order.create({
      data: { orderId, userId: user.id, amount: price, expiresAt: new Date(Date.now() + ORDER_MINUTES * 60_000) },
    });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") throw new PaymentError(409, "order_in_progress");
    throw e;
  }
  try {
    const { url, transactionId } = await chargeQris(orderId, price, ORDER_MINUTES);
    order = await db.order.update({ where: { id: order.id }, data: { qrUrl: url, midtransTransactionId: transactionId } });
  } catch (e) {
    console.error("Gagal membuat QRIS", (e as Error).message);
    await db.order.update({ where: { id: order.id }, data: { status: "failed" } });
    await record("payment.charge_failed", order, "failure");
    throw new PaymentError(502, "gateway_error");
  }
  await audit({ action: "payment.order_created", actor: user, headers, targetType: "order", targetId: orderId });
  return view(order);
}

async function owned(userId: string, id: string) {
  const order = /^[0-9a-f-]{36}$/i.test(id) ? await db.order.findFirst({ where: { id, userId } }) : null;
  if (!order) throw new PaymentError(404, "not_found");
  return order;
}

const lastCheck = new Map<string, number>();

export async function getOrder(userId: string, id: string) {
  const order = await owned(userId, id);
  if (order.status === "pending" && Date.now() - (lastCheck.get(order.id) ?? 0) > 4_000) {
    lastCheck.set(order.id, Date.now());
    // Cadangan bila webhook tidak sampai. Gagal bertanya tidak menggagalkan halaman.
    await syncOrder(order).catch((e) => console.error("Gagal cek status", (e as Error).message));
    return view(await owned(userId, id));
  }
  return view(order);
}

export async function getQr(userId: string, id: string) {
  const order = await owned(userId, id);
  if (order.status !== "pending" || !order.qrUrl) throw new PaymentError(404, "not_found");
  const res = await fetch(order.qrUrl, { signal: AbortSignal.timeout(10_000) }).catch(() => null);
  if (!res?.ok) throw new PaymentError(502, "gateway_error");
  return res;
}

export async function checkPending() {
  const orders = await db.order.findMany({ where: { status: "pending" }, orderBy: { createdAt: "asc" }, take: 100 });
  for (const o of orders) await syncOrder(o).catch((e) => console.error(o.orderId, (e as Error).message));
  return orders.length;
}
