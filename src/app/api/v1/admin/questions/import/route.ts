import { audit } from "@/server/audit";
import { requireAdmin } from "@/server/http/guard";
import { fail, ok } from "@/server/http/response";
import { importQuestions, MAX_FILE_BYTES, parseFile } from "@/server/questions/service";

export async function POST(request: Request) {
  const admin = await requireAdmin(request);
  if (admin instanceof Response) return admin;
  if (Number(request.headers.get("content-length") ?? 0) > MAX_FILE_BYTES + 10_000) return fail(413, "file_too_large");
  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return fail(422, "file_required");
  if (file.size > MAX_FILE_BYTES) return fail(413, "file_too_large");
  let items: unknown[];
  try {
    items = parseFile(file.name, await file.text());
  } catch (e) {
    return fail(422, "file_unreadable", (e as Error).message);
  }
  const result = await importQuestions(items, form!.get("dryRun") === "true");
  await audit({
    action: "admin.questions_import", actor: admin, headers: request.headers,
    metadata: { dryRun: result.dryRun, created: result.created, skipped: result.skipped, failed: result.failed.length },
  });
  return ok(result);
}
