import { audit } from "../audit";
import { auth } from "../auth/auth";
import { fail, ok, sameOrigin } from "../http/response";
import { ExamError, type Actor } from "./service";

/** Pembungkus endpoint peserta: sesi, CSRF, dan pemetaan error. */
export async function examRoute(request: Request, run: (user: Actor) => Promise<unknown>, status = 200) {
  const session = await auth.api.getSession({ headers: request.headers });
  const user = session?.user as Actor | undefined;
  const denied = request.method !== "GET" && !sameOrigin(request) ? "bad_origin" : !user ? "unauthenticated" : null;
  if (denied) {
    await audit({ action: "security.access_denied", outcome: "denied", actor: user, headers: request.headers, metadata: { path: new URL(request.url).pathname, reason: denied } });
    return fail(denied === "bad_origin" ? 403 : 401, denied);
  }
  try {
    return ok(await run(user!), status);
  } catch (e) {
    if (e instanceof ExamError) return fail(e.status, e.code, e.data ?? null);
    console.error("Kesalahan endpoint ujian", (e as Error).message);
    return fail(500, "server_error");
  }
}
