import { examRoute } from "@/server/exam/http";
import { finishExam } from "@/server/exam/service";

type Context = { params: Promise<{ id: string }> };

export const POST = (request: Request, { params }: Context) =>
  examRoute(request, async (user) => finishExam(user.id, (await params).id, request.headers));
