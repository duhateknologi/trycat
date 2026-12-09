"use client";
import { Ban, CircleCheck, Crown, Eye, KeyRound, Mail } from "lucide-react";
import { useState } from "react";
import { Badge, ErrorNote } from "@/features/ui/feedback";
import { Modal } from "@/features/ui/modal";
import { ReasonDialog, type Pending } from "@/features/ui/reason-dialog";
import { Spinner } from "@/features/ui/spinner";
import { adminApi, useAdminList } from "./api";
import { dateTime, OrderBadge } from "./format";
import { ListCard } from "./list-card";

type Row = { id: string; name: string; email: string; role: string; emailVerified: boolean; blockedAt: string | null; createdAt: string; premium: boolean };
type Detail = Omit<Row, "premium"> & {
  twoFactorEnabled: boolean; blockReason: string | null; premiumUntil: string | null; exams: number; drills: number;
  orders: { id: string; orderId: string; status: string; createdAt: string }[];
  logs: { id: string; occurredAt: string; action: string; outcome: string }[];
};

function Status({ u }: { u: { blockedAt: string | null; emailVerified: boolean } }) {
  if (u.blockedAt) return <Badge tone="danger">Diblokir</Badge>;
  return u.emailVerified ? <Badge tone="teal">Terverifikasi</Badge> : <Badge tone="gold">Belum verifikasi</Badge>;
}

export function UserAdmin() {
  const list = useAdminList<Row>("users");
  const [detail, setDetail] = useState<Detail | null>(null);
  const [opening, setOpening] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState<Pending | null>(null);

  async function open(id: string) {
    setOpening(id);
    setError("");
    try { setDetail(await adminApi<Detail>(`users/${id}`)); } catch (e) { setError((e as Error).message); }
    setOpening("");
  }

  // Detail ditutup dulu agar dialog alasan tidak tertumpuk di atasnya.
  function ask(u: Detail, action: string, title: string, hint?: string) {
    setDetail(null);
    setPending({ title: `${title}: ${u.name}`, hint, run: async (reason) => {
      await adminApi(`users/${u.id}/${action}`, { method: "POST", body: { reason } });
      list.reload();
      await open(u.id);
    } });
  }

  return (
    <>
      {error && <ErrorNote>{error}</ErrorNote>}
      <ListCard<Row>
        list={list} caption="Peserta" rowKey={(r) => r.id} searchLabel="Cari nama atau email"
        filters={[["", "Semua peserta"], ["premium", "Premium"], ["free", "Gratis"], ["unverified", "Belum verifikasi"], ["blocked", "Diblokir"]]}
        columns={[
          { header: "Peserta", cell: (r) => <><b className="block">{r.name}</b><span className="text-muted">{r.email}</span></> },
          { header: "Paket", cell: (r) => r.role === "admin" ? <Badge>Admin</Badge> : <Badge tone={r.premium ? "gold" : "navy"}>{r.premium ? "Premium" : "Gratis"}</Badge> },
          { header: "Status", cell: (r) => <Status u={r} /> },
          { header: "Daftar", cell: (r) => <span className="whitespace-nowrap">{dateTime(r.createdAt)}</span> },
          { header: "Aksi", cell: (r) => <button type="button" className="btn btn-line" aria-label={`Detail ${r.email}`} onClick={() => open(r.id)}>{opening === r.id ? <Spinner /> : <Eye size={16} aria-hidden />}</button> },
        ]}
      />
      <Modal open={!!detail} title="Detail peserta" onClose={() => setDetail(null)}>
        {detail && (
          <>
            <div>
              <b className="block">{detail.name}</b>
              <span className="break-all text-sm text-muted">{detail.email}</span>
              <span className="mt-2 flex flex-wrap gap-2"><Status u={detail} />{detail.twoFactorEnabled && <Badge>Dua langkah aktif</Badge>}</span>
              {detail.blockReason && <p className="mt-2 text-sm text-danger">Alasan blokir: {detail.blockReason}</p>}
              <p className="mt-2 text-sm">{detail.premiumUntil ? `Premium sampai ${dateTime(detail.premiumUntil)}` : "Akun gratis"} · {detail.exams} try out · {detail.drills} drill</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {!detail.premiumUntil && <button type="button" className="btn btn-soft" onClick={() => ask(detail, "premium", "Beri Premium", "Untuk kompensasi. Bukan pengganti pembayaran.")}><Crown size={16} aria-hidden />Beri Premium</button>}
              {!detail.emailVerified && <button type="button" className="btn btn-line" onClick={() => ask(detail, "resend-verification", "Kirim ulang verifikasi")}><Mail size={16} aria-hidden />Kirim verifikasi</button>}
              <button type="button" className="btn btn-line" onClick={() => ask(detail, "password-reset", "Kirim tautan reset sandi")}><KeyRound size={16} aria-hidden />Reset sandi</button>
              {detail.blockedAt
                ? <button type="button" className="btn btn-line" onClick={() => ask(detail, "unblock", "Buka blokir")}><CircleCheck size={16} aria-hidden />Buka blokir</button>
                : <button type="button" className="btn btn-line text-danger" onClick={() => ask(detail, "block", "Blokir akun", "Semua sesi login peserta diputus.")}><Ban size={16} aria-hidden />Blokir</button>}
            </div>
            <section>
              <h3 className="font-bold">Pesanan</h3>
              {detail.orders.length === 0 ? <p className="text-sm text-muted">Belum ada pesanan.</p> : (
                <ul className="text-sm">{detail.orders.map((o) => <li key={o.id} className="flex flex-wrap items-center justify-between gap-2 border-t border-line py-2"><span className="break-all font-mono text-xs">{o.orderId}</span><span className="text-muted">{dateTime(o.createdAt)}</span><OrderBadge status={o.status} /></li>)}</ul>
              )}
            </section>
            <section>
              <h3 className="font-bold">Aktivitas terakhir</h3>
              <ul className="text-sm">{detail.logs.map((l) => <li key={l.id} className="flex justify-between gap-2 border-t border-line py-1.5"><span>{l.action}{l.outcome !== "success" && <span className="text-danger"> ({l.outcome})</span>}</span><span className="whitespace-nowrap text-muted">{dateTime(l.occurredAt)}</span></li>)}</ul>
            </section>
          </>
        )}
      </Modal>
      <ReasonDialog pending={pending} onClose={() => setPending(null)} />
    </>
  );
}
