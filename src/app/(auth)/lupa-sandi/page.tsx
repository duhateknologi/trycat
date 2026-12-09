import type { Metadata } from "next";
import { headers } from "next/headers";
import { ForgotForm } from "@/features/auth/forms";

export const metadata: Metadata = { title: "Lupa kata sandi" };

export default async function Page() {
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  return (<><h1 className="mb-5 text-2xl font-bold text-navy">Lupa kata sandi</h1><ForgotForm nonce={nonce} /></>);
}
