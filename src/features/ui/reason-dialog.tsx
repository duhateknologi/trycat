"use client";
import { Check } from "lucide-react";
import { useState } from "react";
import { ErrorNote } from "./feedback";
import { Modal } from "./modal";
import { Spinner } from "./spinner";

export type Pending = { title: string; hint?: string; run: (reason: string) => Promise<void> };

/** Konfirmasi aksi yang wajib beralasan. */
export function ReasonDialog({ pending, onClose }: { pending: Pending | null; onClose: () => void }) {
  const [reason, setReason] = useState("");
  const [failure, setFailure] = useState("");
  const [busy, setBusy] = useState(false);
  const close = () => { setReason(""); setFailure(""); onClose(); };

  return (
    <Modal open={!!pending} title={pending?.title ?? ""} onClose={close}>
      <form className="flex flex-col gap-3" onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setFailure("");
        try {
          await pending!.run(reason.trim());
          close();
        } catch (error) {
          setFailure((error as Error).message);
        }
        setBusy(false);
      }}>
        {pending?.hint && <p className="text-sm text-muted">{pending.hint}</p>}
        {failure && <ErrorNote>{failure}</ErrorNote>}
        <label className="flex flex-col gap-1.5 text-sm font-semibold">
          Alasan (dicatat di log)
          <textarea className="input min-h-24" maxLength={300} value={reason} onChange={(e) => setReason(e.target.value)} />
        </label>
        <button className="btn btn-primary self-end" disabled={busy || reason.trim().length < 5} aria-busy={busy}>{busy ? <Spinner /> : <Check size={16} aria-hidden />}Konfirmasi</button>
      </form>
    </Modal>
  );
}
