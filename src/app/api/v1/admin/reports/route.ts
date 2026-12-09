import { adminList } from "@/server/admin/http";
import { listReports } from "@/server/reports/service";

export const GET = (request: Request) => adminList(request, "admin.report_list", listReports);
