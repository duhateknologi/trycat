import { z } from "zod";
import { audit } from "@/server/audit";
import { db } from "@/server/db";
import { requireAdmin } from "@/server/http/guard";
import { fail, ok } from "@/server/http/response";

const query = z.object({
  actorId: z.string().max(64).optional(),
  action: z.string().max(64).optional(),
  outcome: z.enum(["success", "failure", "denied"]).optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
  page: z.coerce.number().int().min(1).default(1),
});

export async function GET(request: Request) {
  const admin = await requireAdmin(request);
  if (admin instanceof Response) return admin;
  const parsed = query.safeParse(Object.fromEntries(new URL(request.url).searchParams));
  if (!parsed.success) return fail(422, "invalid_query", parsed.error.issues);
  const { from, to, page, ...filter } = parsed.data;
  const where = { ...filter, occurredAt: { gte: from, lte: to } };
  const [items, total] = await Promise.all([
    db.auditLog.findMany({ where, orderBy: { occurredAt: "desc" }, take: 50, skip: (page - 1) * 50 }),
    db.auditLog.count({ where }),
  ]);
  await audit({ action: "admin.audit_read", actor: admin, headers: request.headers });
  return ok({ items, total, page });
}
