import { NextResponse } from "next/server";
import { normalizeCode, REF_COOKIE, REF_DAYS } from "@/server/referral/code";
import { findReferrer } from "@/server/referral/service";

export async function GET(request: Request, { params }: { params: Promise<{ code: string }> }) {
  const code = normalizeCode((await params).code);
  const response = NextResponse.redirect(new URL("/", process.env.BETTER_AUTH_URL ?? request.url), 302);
  response.headers.set("X-Robots-Tag", "noindex");
  if (code && (await findReferrer(code))) {
    response.cookies.set(REF_COOKIE, code, {
      httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: REF_DAYS * 86_400,
    });
  }
  return response;
}
