import { examRoute } from "@/server/exam/http";
import { GIFT_COOKIE } from "@/server/referral/code";
import { claimGift } from "@/server/referral/gift";

export async function POST(request: Request) {
  const response = await examRoute(request, async (user) => {
    const body = (await request.json().catch(() => null)) as { code?: unknown } | null;
    return claimGift(user, body?.code, request.headers);
  });
  if (response.ok) response.headers.append("set-cookie", `${GIFT_COOKIE}=; Path=/; Max-Age=0`);
  return response;
}
