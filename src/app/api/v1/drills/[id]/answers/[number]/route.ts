import { z } from "zod";
import { saveDrillAnswer } from "@/server/analytics/service";
import { examRoute } from "@/server/exam/http";
import { ExamError } from "@/server/exam/service";

const body = z.object({ selectedKey: z.enum(["a", "b", "c", "d", "e"]).nullable() });

export const PUT = (request: Request, { params }: { params: Promise<{ id: string; number: string }> }) =>
  examRoute(request, async (user) => {
    const { id, number } = await params;
    const parsed = body.safeParse(await request.json().catch(() => null));
    const n = Number(number);
    if (!parsed.success || !Number.isInteger(n)) throw new ExamError(422, "invalid_input");
    return saveDrillAnswer(user.id, id, n, parsed.data.selectedKey);
  });
