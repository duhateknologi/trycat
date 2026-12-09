"use client";

import { CheckCircle2, Download, Play, QrCode, RotateCcw } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { formatRupiah } from "@/features/settings/format";
import { Spinner } from "@/features/ui/spinner";

type Order = { id: string; status: "pending" | "paid" | "expired" | "failed"; amount: number; hasQr: boolean; remainingSeconds: number };

const MESSAGES: Record<string, string> = {
  already_premium: "Akun Anda sudah Premium.",
  sales_closed: "Penjualan Premium sudah ditutup.",
  payment_unavailable: "Pembayaran belum tersedia.",
  terms_required: "Setujui syarat dan kebijakan privasi di dashboard terlebih dahulu.",
  order_in_progress: "Pesanan sedang dibuat. Tunggu sebentar lalu coba lagi.",
};

export function Checkout({ endText }: { endText: string }) {
  const [order, setOrder] = useState<Order | null>(null);
  const [left, setLeft] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function pay() {
    setBusy(true);
    setError("");
    const res = await fetch("/api/v1/orders", { method: "POST" }).catch(() => null);
    const json = await res?.json().catch(() => null);
    if (res?.status === 201) {
      setOrder(json.data);
      setLeft(json.data.remainingSeconds);
    } else setError(MESSAGES[json?.message] ?? "Gagal menghubungi layanan pembayaran. Coba lagi.");
    setBusy(false);
  }

  const id = order?.status === "pending" ? order.id : null;
  const check = useCallback(async () => {
    const res = await fetch(`/api/v1/orders/${id}`).catch(() => null);
    if (!res?.ok) return;
    const data: Order = (await res.json()).data;
    setOrder(data);
    setLeft(data.remainingSeconds);
  }, [id]);

  useEffect(() => {
    if (!id) return;
    const poll = setInterval(check, 5000);
    const tick = setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000);
    return () => { clearInterval(poll); clearInterval(tick); };
  }, [id, check]);

  if (order?.status === "paid") {
    return (
      <div className="flex flex-col items-center gap-3 text-center">
        <CheckCircle2 size={48} className="text-teal" aria-hidden />
        <p className="text-lg font-bold">Pembayaran berhasil</p>
        <p className="text-sm text-muted">Premium aktif sampai {endText}.</p>
        <Link className="btn btn-primary w-full" href="/dashboard"><Play size={18} aria-hidden /> Mulai try out</Link>
      </div>
    );
  }

  if (order?.status === "pending") {
    return (
      <div className="flex flex-col items-center gap-3 text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/api/v1/orders/${order.id}/qr`} alt={`Kode QRIS pembayaran ${formatRupiah(order.amount)}`} width={260} height={260} />
        <p className="font-bold">{formatRupiah(order.amount)}</p>
        <p role="status" className="flex items-center gap-2 text-sm text-muted">
          <Spinner /> Menunggu pembayaran · {String(Math.floor(left / 60)).padStart(2, "0")}:{String(left % 60).padStart(2, "0")}
        </p>
        <p className="text-sm text-muted">Pindai dengan aplikasi bank atau e-wallet. Bila membayar dari ponsel ini, unduh QR lalu pilih dari galeri.</p>
        <a className="btn btn-line w-full" href={`/api/v1/orders/${order.id}/qr`} download="qris-trycat.png"><Download size={18} aria-hidden /> Unduh QR</a>
        <button className="btn btn-soft w-full" onClick={check}><RotateCcw size={18} aria-hidden /> Saya sudah bayar</button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {order && <p role="alert" className="text-sm text-muted">{order.status === "expired" ? "Kode QR kedaluwarsa." : "Pembayaran tidak berhasil."}</p>}
      <button className="btn btn-primary" onClick={pay} disabled={busy}>
        {busy ? <Spinner /> : <QrCode size={18} aria-hidden />} {order ? "Buat QR baru" : "Bayar dengan QRIS"}
      </button>
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
    </div>
  );
}
