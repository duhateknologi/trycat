import { z } from "zod";
import { adminAction, reasonSchema } from "@/server/admin/http";
import { decideReport } from "@/server/reports/service";

const schema = reasonSchema.extend({ status: z.enum(["resolved", "rejected"]) });

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return adminAction(request, schema, (admin, b) => decideReport(admin, id, b.status, b.reason, request.headers));
}
