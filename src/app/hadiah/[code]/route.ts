import { NextResponse } from "next/server";
import { auth } from "@/server/auth/auth";
import { GIFT_COOKIE, normalizeGiftCode, REF_DAYS } from "@/server/referral/code";

/** Menyimpan kode lalu mengarahkan; keabsahan kode diperiksa saat diklaim. */
export async function GET(request: Request, { params }: { params: Promise<{ code: string }> }) {
  const code = normalizeGiftCode((await params).code);
  const session = await auth.api.getSession({ headers: request.headers });
  const response = NextResponse.redirect(new URL(session ? "/premium" : "/daftar", process.env.BETTER_AUTH_URL ?? request.url), 302);
  response.headers.set("X-Robots-Tag", "noindex");
  if (code) {
    response.cookies.set(GIFT_COOKIE, code, {
      httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: REF_DAYS * 86_400,
    });
  }
  return response;
}
