import { ok } from "@/server/http/response";
import { paymentRoute } from "@/server/payment/http";
import { createOrder } from "@/server/payment/service";

// Tidak membaca body: harga hanya dari server.
export const POST = (request: Request) =>
  paymentRoute(request, async (user) => ok(await createOrder(user, request.headers), 201));
