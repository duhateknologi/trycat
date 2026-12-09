"use client";
import { RefreshCw, Undo2 } from "lucide-react";
import { useState } from "react";
import { ReasonDialog, type Pending } from "@/features/ui/reason-dialog";
import { adminApi, useAdminList } from "./api";
import { dateTime, OrderBadge } from "./format";
import { ListCard } from "./list-card";

type Row = { id: string; orderId: string; status: string; amount: number; createdAt: string; refundNote: string | null; user: { name: string; email: string } };

export function OrderAdmin() {
  const list = useAdminList<Row>("orders");
  const [pending, setPending] = useState<Pending | null>(null);
  const ask = (o: Row, action: "recheck" | "refunded", title: string, hint: string) =>
    setPending({ title, hint, run: async (reason) => {
      await adminApi(`orders/${o.id}/${action}`, { method: "POST", body: { reason } });
      list.reload();
    } });

  return (
    <>
      <ListCard<Row>
        list={list} caption="Transaksi" rowKey={(r) => r.id} searchLabel="Cari nomor pesanan atau email"
        filters={[["", "Semua status"], ["pending", "Menunggu"], ["paid", "Lunas"], ["expired", "Kedaluwarsa"], ["failed", "Gagal"], ["refunded", "Direfund"]]}
        columns={[
          { header: "Pesanan", cell: (r) => <><span className="block font-mono text-xs">{r.orderId}</span><span className="text-muted">{r.user.email}</span></> },
          { header: "Nominal", cell: (r) => `Rp${r.amount.toLocaleString("id-ID")}` },
          { header: "Status", cell: (r) => <><OrderBadge status={r.status} />{r.refundNote && <span className="block text-xs text-muted">{r.refundNote}</span>}</> },
          { header: "Dibuat", cell: (r) => <span className="whitespace-nowrap">{dateTime(r.createdAt)}</span> },
          { header: "Aksi", cell: (r) => r.status === "paid"
            ? <button type="button" className="btn btn-line" onClick={() => ask(r, "refunded", "Tandai sudah direfund", "Kembalikan dana di dashboard Midtrans lebih dulu. Premium dari pesanan ini dicabut dan tidak bisa dibatalkan.")}><Undo2 size={16} aria-hidden />Refund</button>
            : r.status !== "refunded" && <button type="button" className="btn btn-line" onClick={() => ask(r, "recheck", "Cek ulang ke Midtrans", "Premium aktif hanya bila Midtrans menyatakan lunas.")}><RefreshCw size={16} aria-hidden />Cek</button> },
        ]}
      />
      <ReasonDialog pending={pending} onClose={() => setPending(null)} />
    </>
  );
}
