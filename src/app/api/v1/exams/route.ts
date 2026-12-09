import { examRoute } from "@/server/exam/http";
import { listExams, startExam } from "@/server/exam/service";

export const GET = (request: Request) => examRoute(request, (user) => listExams(user.id));
export const POST = (request: Request) => examRoute(request, (user) => startExam(user, request.headers), 201);
