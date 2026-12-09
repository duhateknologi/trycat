import { z } from "zod";
import { db } from "@/server/db";
import { requireAdmin } from "@/server/http/guard";
import { fail, ok } from "@/server/http/response";

const query = z.object({
  subtest: z.enum(["TWK", "TIU", "TKP"]).optional(),
  topic: z.string().max(60).optional(),
  status: z.enum(["active", "inactive"]).optional(),
  search: z.string().max(100).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(10),
});

export async function GET(request: Request) {
  const admin = await requireAdmin(request);
  if (admin instanceof Response) return admin;
  const parsed = query.safeParse(Object.fromEntries(new URL(request.url).searchParams));
  if (!parsed.success) return fail(422, "invalid_query", parsed.error.issues);
  const { search, page, pageSize, ...filter } = parsed.data;
  const where = {
    ...filter,
    ...(search ? { OR: [{ code: { contains: search, mode: "insensitive" as const } }, { body: { contains: search, mode: "insensitive" as const } }] } : {}),
  };
  const [items, total] = await Promise.all([
    db.question.findMany({ where, orderBy: [{ createdAt: "desc" }, { code: "asc" }], take: pageSize, skip: (page - 1) * pageSize, select: { id: true, code: true, subtest: true, topic: true, body: true, status: true } }),
    db.question.count({ where }),
  ]);
  return ok({ items, total, page });
}
