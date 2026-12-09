import { z } from "zod";
import { AdminError } from "@/server/admin/service";
import { auth } from "@/server/auth/auth";
import { fail, ok, sameOrigin } from "@/server/http/response";
import { createReport } from "@/server/reports/service";

const schema = z.object({
  reason: z.enum(["kunci_salah", "soal_tidak_jelas", "salah_ketik", "lainnya"]),
  note: z.string().trim().max(500).optional(),
});

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(request)) return fail(403, "bad_origin");
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) return fail(401, "unauthenticated");
  const body = schema.safeParse(await request.json().catch(() => null));
  if (!body.success) return fail(422, "invalid");
  try {
    await createReport(session.user, (await params).id, body.data, request.headers);
    return ok(null, 201);
  } catch (e) {
    if (e instanceof AdminError) return fail(e.status, e.code);
    throw e;
  }
}
