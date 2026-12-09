import { requireAdmin } from "@/server/http/guard";
import { ok } from "@/server/http/response";
import { stock } from "@/server/questions/service";

export async function GET(request: Request) {
  const admin = await requireAdmin(request);
  if (admin instanceof Response) return admin;
  return ok(await stock());
}
