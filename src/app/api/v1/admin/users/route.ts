import { adminList } from "@/server/admin/http";
import { listUsers } from "@/server/admin/service";

export const GET = (request: Request) => adminList(request, "admin.user_list", listUsers);
