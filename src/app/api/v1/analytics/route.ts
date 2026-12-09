import { getAnalytics } from "@/server/analytics/service";
import { examRoute } from "@/server/exam/http";

export const GET = (request: Request) => examRoute(request, (user) => getAnalytics(user.id));
