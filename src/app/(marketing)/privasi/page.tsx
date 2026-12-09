import type { Metadata } from "next";
import Link from "next/link";
import { legalDocs } from "@/features/legal/content";

export const metadata: Metadata = { title: "Kebijakan privasi", alternates: { canonical: "/privasi" } };

export default function Page() {
  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-4 px-6 py-12 leading-relaxed">
      <Link href="/" className="link">← Beranda</Link>
      <h1 className="text-3xl font-bold text-navy">Kebijakan privasi</h1>
      {legalDocs.privasi.body}
    </main>
  );
}
