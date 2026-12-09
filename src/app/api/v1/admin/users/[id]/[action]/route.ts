import { adminAction, reasonSchema } from "@/server/admin/http";
import { USER_ACTIONS, userAction, type UserAction } from "@/server/admin/service";
import { fail } from "@/server/http/response";

export async function POST(request: Request, { params }: { params: Promise<{ id: string; action: string }> }) {
  const { id, action } = await params;
  if (!USER_ACTIONS.includes(action as UserAction)) return fail(404, "not_found");
  return adminAction(request, reasonSchema, (admin, { reason }) => userAction(admin, id, action as UserAction, reason, request.headers));
}
