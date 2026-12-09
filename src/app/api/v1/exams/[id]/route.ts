import { examRoute } from "@/server/exam/http";
import { getExam } from "@/server/exam/service";

type Context = { params: Promise<{ id: string }> };

export const GET = (request: Request, { params }: Context) =>
  examRoute(request, async (user) => getExam(user.id, (await params).id));
