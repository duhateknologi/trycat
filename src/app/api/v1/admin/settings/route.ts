import { revalidatePath } from "next/cache";
import { adminAction } from "@/server/admin/http";
import { requireAdmin } from "@/server/http/guard";
import { ok } from "@/server/http/response";
import { changeSchema } from "@/server/settings/http";
import { overview, scheduleChange } from "@/server/settings/service";

export async function GET(request: Request) {
  const admin = await requireAdmin(request);
  if (admin instanceof Response) return admin;
  return ok(await overview());
}

export const POST = (request: Request) =>
  adminAction(request, changeSchema, async (admin, body) => {
    const result = await scheduleChange(admin, { key: body.key, value: body.value, effectiveFrom: body.effectiveFrom ? new Date(body.effectiveFrom) : undefined, reason: body.reason }, request.headers);
    revalidatePath("/");
    return result;
  });
