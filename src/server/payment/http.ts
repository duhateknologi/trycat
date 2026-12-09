import { audit } from "../audit";
import { auth } from "../auth/auth";
import { fail, sameOrigin } from "../http/response";
import { PaymentError } from "./service";

export async function paymentRoute(request: Request, run: (user: { id: string }) => Promise<Response>) {
  const session = await auth.api.getSession({ headers: request.headers });
  const user = session?.user;
  const denied = request.method !== "GET" && !sameOrigin(request) ? "bad_origin" : !user ? "unauthenticated" : null;
  if (denied) {
    await audit({ action: "security.access_denied", outcome: "denied", actor: user, headers: request.headers, metadata: { path: new URL(request.url).pathname, reason: denied } });
    return fail(denied === "bad_origin" ? 403 : 401, denied);
  }
  try {
    return await run(user!);
  } catch (e) {
    if (e instanceof PaymentError) return fail(e.status, e.code);
    console.error("Kesalahan endpoint pembayaran", (e as Error).message);
    return fail(500, "server_error");
  }
}
