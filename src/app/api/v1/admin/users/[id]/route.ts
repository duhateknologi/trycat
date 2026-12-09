import { adminRead } from "@/server/admin/http";
import { getUser } from "@/server/admin/service";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return adminRead(request, "admin.user_view", id, () => getUser(id));
}
