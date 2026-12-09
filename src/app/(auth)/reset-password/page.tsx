import type { Metadata } from "next";
import { Suspense } from "react";
import { ResetForm } from "@/features/auth/forms";

export const metadata: Metadata = { title: "Kata sandi baru", referrer: "no-referrer" };

export default function Page() {
  return (<><h1 className="mb-5 text-2xl font-bold text-navy">Kata sandi baru</h1><Suspense><ResetForm /></Suspense></>);
}
