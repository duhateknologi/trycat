import { adminList } from "@/server/admin/http";
import { listOrders } from "@/server/admin/service";

export const GET = (request: Request) => adminList(request, "admin.order_list", listOrders);
