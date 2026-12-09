import { ok } from "@/server/http/response";
import { paymentRoute } from "@/server/payment/http";
import { getOrder } from "@/server/payment/service";

export const GET = (request: Request, { params }: { params: Promise<{ id: string }> }) =>
  paymentRoute(request, async (user) => ok(await getOrder(user.id, (await params).id)));
