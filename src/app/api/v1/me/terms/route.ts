import { audit } from "@/server/audit";
import { auth } from "@/server/auth/auth";
import { db } from "@/server/db";
import { fail, ok, sameOrigin } from "@/server/http/response";

export async function POST(request: Request) {
  if (!sameOrigin(request)) return fail(403, "bad_origin");
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) return fail(401, "unauthenticated");
  const { count } = await db.user.updateMany({
    where: { id: session.user.id, termsAcceptedAt: null },
    data: { termsAcceptedAt: new Date() },
  });
  if (count) await audit({ action: "account.terms_accepted", actor: session.user as { id: string; role?: string }, headers: request.headers });
  return ok(null);
}
