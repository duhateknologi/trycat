import { audit } from "../audit";
import { auth } from "./auth";

/** Rate limit ditolak sebelum hook Better Auth jalan, jadi dicatat di sini. */
export async function handleAuth(request: Request) {
  const response = await auth.handler(request);
  if (response.status === 429) {
    await audit({ action: "security.rate_limited", outcome: "denied", headers: request.headers, metadata: { path: new URL(request.url).pathname } });
  }
  return response;
}
