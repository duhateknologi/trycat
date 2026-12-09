import { examRoute } from "@/server/exam/http";
import { getResult } from "@/server/exam/service";

type Context = { params: Promise<{ id: string }> };

export const GET = (request: Request, { params }: Context) =>
  examRoute(request, async (user) => getResult(user.id, (await params).id));
