import { auth } from "@/server/auth/auth";
import { premiumUntil } from "@/server/exam/premium";
import { fail, ok } from "@/server/http/response";

export async function GET(request: Request) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) return fail(401, "unauthenticated");
  const { id, name, email, role, termsAcceptedAt } = session.user;
  return ok({ user: { id, name, email, role, termsAcceptedAt }, premiumUntil: await premiumUntil(id) });
}
