import { z } from "zod";
import { examRoute } from "@/server/exam/http";
import { ExamError, saveAnswer } from "@/server/exam/service";

const body = z.object({
  selectedKey: z.enum(["a", "b", "c", "d", "e"]).nullable(),
  flagged: z.boolean().default(false),
  timeSpentSeconds: z.number().int().min(0).max(6000).default(0),
});

export const PUT = (request: Request, { params }: { params: Promise<{ id: string; number: string }> }) =>
  examRoute(request, async (user) => {
    const { id, number } = await params;
    const parsed = body.safeParse(await request.json().catch(() => null));
    const n = Number(number);
    if (!parsed.success || !Number.isInteger(n) || n < 1 || n > 110) throw new ExamError(422, "invalid_input");
    return saveAnswer(user.id, id, n, parsed.data);
  });
