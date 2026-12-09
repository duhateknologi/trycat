import { examRoute } from "@/server/exam/http";
import { referralStatus } from "@/server/referral/service";

export const GET = (request: Request) => examRoute(request, (user) => referralStatus(user.id));
