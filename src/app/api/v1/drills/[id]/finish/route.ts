import { finishDrill } from "@/server/analytics/service";
import { examRoute } from "@/server/exam/http";

export const POST = (request: Request, { params }: { params: Promise<{ id: string }> }) =>
  examRoute(request, async (user) => finishDrill(user.id, (await params).id, request.headers));
