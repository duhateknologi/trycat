import type { Metadata } from "next";
import Link from "next/link";
import { SessionCta } from "@/features/shell/session-cta";

export const metadata: Metadata = { title: "Harga", alternates: { canonical: "/harga" } };

export default function Page() {
  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-4 px-6 py-12 leading-relaxed">
      <Link href="/" className="link">← Beranda</Link>
      <h1 className="text-3xl font-bold text-navy">Harga</h1>
      <p><b>Gratis:</b> 1 try out lengkap dengan skor per subtes dan ambang batas.</p>
      <p><b>Premium Rp17.000:</b> try out tanpa batas, pembahasan, analisis per topik, dan drill. Sekali bayar lewat QRIS, aktif sampai 28 Februari 2027.</p>
      <p className="text-muted">Soal latihan, bukan soal asli. Bukan layanan resmi BKN.</p>
      <SessionCta className="btn btn-primary"><Link href="/daftar" className="btn btn-primary">Daftar gratis</Link></SessionCta>
    </main>
  );
}
