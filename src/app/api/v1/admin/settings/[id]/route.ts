import { revalidatePath } from "next/cache";
import { adminAction, reasonSchema } from "@/server/admin/http";
import { fail } from "@/server/http/response";
import { cancelChange } from "@/server/settings/service";

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return fail(404, "not_found");
  return adminAction(request, reasonSchema, async (admin, { reason }) => {
    const result = await cancelChange(admin, id, reason, request.headers);
    revalidatePath("/");
    return result;
  });
}
