import type { Metadata } from "next";
import { LoginForm } from "@/features/auth/forms";
import { requireGuest } from "@/server/auth/session";

export const metadata: Metadata = { title: "Masuk" };

export default async function Page({ searchParams }: { searchParams: Promise<{ error?: string; reset?: string; verifikasi?: string }> }) {
  await requireGuest();
  const { error, reset, verifikasi } = await searchParams;
  const code = error?.replace(/[^a-zA-Z0-9_ -]/g, "").slice(0, 60);
  return (<><h1 className="mb-5 text-2xl font-bold text-navy">Masuk</h1><LoginForm staleLink={verifikasi === "kedaluwarsa"} passwordReset={reset === "1"} oauthError={code} google={Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET)} /></>);
}
