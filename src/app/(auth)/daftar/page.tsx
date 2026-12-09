import type { Metadata } from "next";
import { cookies, headers } from "next/headers";
import { RegisterForm } from "@/features/auth/forms";
import { requireGuest } from "@/server/auth/session";
import { normalizeCode, REF_COOKIE } from "@/server/referral/code";

export const metadata: Metadata = { title: "Daftar" };

export default async function Page() {
  await requireGuest();
  const referralCode = normalizeCode((await cookies()).get(REF_COOKIE)?.value) ?? "";
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  return (<><h1 className="mb-5 text-2xl font-bold text-navy">Daftar</h1><RegisterForm google={Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET)} nonce={nonce} referralCode={referralCode} /></>);
}
