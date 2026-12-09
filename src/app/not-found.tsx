import Link from "next/link";

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-content-center gap-4 p-6 text-center">
      <h1 className="text-2xl font-bold text-navy">Halaman tidak ditemukan</h1>
      <Link href="/" className="btn btn-primary">Ke beranda</Link>
    </main>
  );
}
