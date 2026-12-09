"use client";
import { Flag, Send } from "lucide-react";
import { useState } from "react";
import { ErrorNote } from "@/features/ui/feedback";
import { Modal } from "@/features/ui/modal";
import { Spinner } from "@/features/ui/spinner";

export const REPORT_REASONS: Record<string, string> = {
  kunci_salah: "Kunci jawaban salah", soal_tidak_jelas: "Soal tidak jelas", salah_ketik: "Salah ketik", lainnya: "Lainnya",
};

export function ReportButton({ questionId }: { questionId: string }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("kunci_salah");
  const [note, setNote] = useState("");
  const [done, setDone] = useState("");
  const [failure, setFailure] = useState("");
  const [busy, setBusy] = useState(false);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setFailure("");
    const res = await fetch(`/api/v1/questions/${questionId}/reports`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ reason, note }) }).catch(() => null);
    if (res?.ok) setDone("Laporan terkirim. Terima kasih.");
    else if (res?.status === 409) setDone("Anda sudah pernah melaporkan soal ini.");
    else setFailure("Laporan gagal dikirim. Coba lagi.");
    setBusy(false);
    if (res?.ok || res?.status === 409) setOpen(false);
  }

  if (done) return <p role="status" className="text-xs text-muted">{done}</p>;
  return (
    <>
      <button type="button" className="link flex cursor-pointer items-center gap-1.5 self-start text-xs" onClick={() => setOpen(true)}><Flag size={14} aria-hidden />Laporkan soal</button>
      {open && (
        <Modal open title="Laporkan soal" onClose={() => setOpen(false)}>
          <form onSubmit={send} className="flex flex-col gap-3">
            {failure && <ErrorNote>{failure}</ErrorNote>}
            <label className="flex flex-col gap-1.5 text-sm font-semibold">Alasan
              <select className="input" value={reason} onChange={(e) => setReason(e.target.value)}>
                {Object.entries(REPORT_REASONS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </label>
            <label className="flex flex-col gap-1.5 text-sm font-semibold">Catatan (opsional)
              <textarea className="input min-h-24" maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} />
            </label>
            <button className="btn btn-primary self-end" disabled={busy} aria-busy={busy}>{busy ? <Spinner /> : <Send size={16} aria-hidden />}Kirim</button>
          </form>
        </Modal>
      )}
    </>
  );
}
