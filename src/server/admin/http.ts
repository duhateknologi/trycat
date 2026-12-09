import { z } from "zod";
import { audit } from "../audit";
import { requireAdmin } from "../http/guard";
import { fail, ok } from "../http/response";
import { SettingError } from "../settings/service";
import { AdminError, type Admin, type ListQuery } from "./service";

export const reasonSchema = z.object({ reason: z.string().trim().min(5).max(300) });

const listSchema = z.object({
  search: z.string().trim().max(100).default(""),
  filter: z.string().max(20).default(""),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
});

async function run(work: () => Promise<unknown>) {
  try {
    return ok((await work()) ?? null);
  } catch (e) {
    if (e instanceof AdminError || e instanceof SettingError) return fail(e.status, e.code);
    throw e;
  }
}

/** Daftar untuk halaman admin; membaca data peserta dan transaksi ikut dicatat. */
export async function adminList(request: Request, action: string, load: (q: ListQuery) => Promise<unknown>) {
  const admin = await requireAdmin(request);
  if (admin instanceof Response) return admin;
  const query = listSchema.safeParse(Object.fromEntries(new URL(request.url).searchParams));
  if (!query.success) return fail(422, "invalid");
  await audit({ action, actor: admin, headers: request.headers, metadata: { page: query.data.page } });
  return run(() => load(query.data));
}

export async function adminRead(request: Request, action: string, targetId: string, load: () => Promise<unknown>) {
  const admin = await requireAdmin(request);
  if (admin instanceof Response) return admin;
  await audit({ action, actor: admin, headers: request.headers, targetType: "user", targetId });
  return run(load);
}

/** Aksi yang mengubah data: alasan wajib. */
export async function adminAction<T extends { reason: string }>(request: Request, schema: z.ZodType<T>, work: (admin: Admin, body: T) => Promise<unknown>) {
  const admin = await requireAdmin(request);
  if (admin instanceof Response) return admin;
  const body = schema.safeParse(await request.json().catch(() => null));
  if (!body.success) return fail(422, "reason_required");
  return run(() => work(admin, body.data));
}
