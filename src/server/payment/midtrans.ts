import { createHash, timingSafeEqual } from "node:crypto";

export type MidtransStatus = {
  status_code?: string;
  transaction_status?: string;
  fraud_status?: string;
  gross_amount?: string;
  transaction_id?: string;
  actions?: { name: string; url: string }[];
};

const serverKey = () => process.env.MIDTRANS_SERVER_KEY ?? "";
export const configured = () => serverKey() !== "";

const base = () =>
  process.env.MIDTRANS_IS_PRODUCTION === "true" ? "https://api.midtrans.com" : "https://api.sandbox.midtrans.com";

async function call(path: string, body?: unknown): Promise<MidtransStatus> {
  const res = await fetch(base() + path, {
    method: body ? "POST" : "GET",
    headers: {
      accept: "application/json",
      "content-type": "application/json",
      authorization: `Basic ${Buffer.from(`${serverKey()}:`).toString("base64")}`,
    },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`Midtrans HTTP ${res.status}`);
  return res.json();
}

export async function chargeQris(orderId: string, amount: number, minutes: number) {
  const data = await call("/v2/charge", {
    payment_type: "qris",
    transaction_details: { order_id: orderId, gross_amount: amount },
    item_details: [{ id: "premium", price: amount, quantity: 1, name: "Try CAT Premium" }],
    qris: { acquirer: process.env.MIDTRANS_QRIS_ACQUIRER || "gopay" },
    custom_expiry: { expiry_duration: minutes, unit: "minute" },
  });
  const url = data.actions?.find((a) => a.name === "generate-qr-code")?.url;
  // Midtrans mengembalikan HTTP 200 untuk sebagian kegagalan; status_code 201 berarti transaksi dibuat.
  if (data.status_code !== "201" || !url) throw new Error(`Midtrans status ${data.status_code}`);
  return { url, transactionId: data.transaction_id };
}

export const getStatus = (orderId: string) => call(`/v2/${encodeURIComponent(orderId)}/status`);

export function validSignature(n: { order_id: string; status_code: string; gross_amount: string; signature_key: string }) {
  const expected = createHash("sha512").update(n.order_id + n.status_code + n.gross_amount + serverKey()).digest("hex");
  const given = Buffer.from(n.signature_key);
  return configured() && given.length === expected.length && timingSafeEqual(given, Buffer.from(expected));
}
