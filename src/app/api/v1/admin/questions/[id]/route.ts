import { z } from "zod";
import { audit } from "@/server/audit";
import { db } from "@/server/db";
import { requireAdmin } from "@/server/http/guard";
import { fail, ok } from "@/server/http/response";

const body = z.object({ status: z.enum(["active", "inactive"]) });

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin(request);
  if (admin instanceof Response) return admin;
  const id = z.uuid().safeParse((await params).id);
  if (!id.success) return fail(422, "invalid_input");
  const question = await db.question.findUnique({ where: { id: id.data } });
  if (!question) return fail(404, "not_found");
  await audit({ action: "admin.question_view", actor: admin, headers: request.headers, targetType: "question", targetId: id.data });
  return ok(question);
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin(request);
  if (admin instanceof Response) return admin;
  const id = z.uuid().safeParse((await params).id);
  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!id.success || !parsed.success) return fail(422, "invalid_input");
  const { count } = await db.question.updateMany({ where: { id: id.data }, data: parsed.data });
  if (!count) return fail(404, "not_found");
  await audit({ action: "admin.question_status", actor: admin, headers: request.headers, targetType: "question", targetId: id.data, metadata: parsed.data });
  return ok(null);
}
