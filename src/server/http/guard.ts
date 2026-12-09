import { audit } from "../audit";
import { auth } from "../auth/auth";
import { fail, sameOrigin } from "./response";

/** Mengembalikan admin yang sedang masuk, atau Response penolakan. */
export async function requireAdmin(request: Request) {
  const mutation = request.method !== "GET";
  const session = await auth.api.getSession({ headers: request.headers });
  const user = session?.user as { id: string; role?: string } | undefined;
  const deny = async (status: number, message: string) => {
    await audit({ action: "security.access_denied", outcome: "denied", actor: user, headers: request.headers, metadata: { path: new URL(request.url).pathname, reason: message } });
    return fail(status, message);
  };
  if (mutation && !sameOrigin(request)) return deny(403, "bad_origin");
  if (!user) return deny(401, "unauthenticated");
  if (user.role !== "admin") return deny(403, "forbidden");
  if (!(session?.user as { twoFactorEnabled?: boolean }).twoFactorEnabled) return deny(403, "two_factor_required");
  return user;
}
