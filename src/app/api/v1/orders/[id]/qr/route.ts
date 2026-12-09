import { paymentRoute } from "@/server/payment/http";
import { getQr } from "@/server/payment/service";

export const GET = (request: Request, { params }: { params: Promise<{ id: string }> }) =>
  paymentRoute(request, async (user) => {
    const image = await getQr(user.id, (await params).id);
    return new Response(image.body, { headers: { "content-type": "image/png", "cache-control": "private, no-store" } });
  });
