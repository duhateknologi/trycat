import { z } from "zod";
import { startDrill } from "@/server/analytics/service";
import { examRoute } from "@/server/exam/http";
import { ExamError } from "@/server/exam/service";

const body = z.object({ topic: z.string().min(1).max(60) });

export const POST = (request: Request) =>
  examRoute(request, async (user) => {
    const parsed = body.safeParse(await request.json().catch(() => null));
    if (!parsed.success) throw new ExamError(422, "invalid_input");
    return startDrill(user, parsed.data.topic, request.headers);
  }, 201);
