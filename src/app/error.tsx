"use client";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="grid min-h-dvh place-content-center gap-4 p-6 text-center">
      <h1 className="text-2xl font-bold text-navy">Terjadi kesalahan</h1>
      <button type="button" className="btn btn-primary" onClick={reset}>Coba lagi</button>
    </main>
  );
}
