import { adminAction, reasonSchema } from "@/server/admin/http";
import { markRefunded } from "@/server/admin/service";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return adminAction(request, reasonSchema, (admin, { reason }) => markRefunded(admin, id, reason, request.headers));
}
