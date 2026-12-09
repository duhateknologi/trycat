"use client";
import { Share2 } from "lucide-react";
import { useSyncExternalStore } from "react";
import { CopyButton } from "@/features/ui/copy-button";
import { WhatsAppButton } from "./whatsapp";

const noop = () => () => {};

export function ShareActions({ url, code }: { url: string; code: string }) {
  // Menu bagikan bawaan hanya ada di sebagian peramban; server selalu merender tanpa tombolnya.
  const canShare = useSyncExternalStore(noop, () => "share" in navigator, () => false);
  const text = "Aku lagi latihan SKD CPNS di Try CAT, ada 1 try out gratis. Coba di sini:";

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-1.5">
        <label htmlFor="referral-link" className="text-sm font-semibold">Tautan Anda</label>
        <input id="referral-link" readOnly value={url} onFocus={(e) => e.target.select()} className="input" />
        <p className="text-sm text-muted">Kode ajakan: <b className="font-mono tracking-wider text-ink">{code}</b></p>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <WhatsAppButton text={`${text} ${url}`} />
        <CopyButton value={url} label="Salin tautan" />
        {canShare && <button type="button" className="btn btn-line" onClick={() => navigator.share({ text, url }).catch(() => {})}><Share2 aria-hidden className="size-4" />Bagikan</button>}
      </div>
    </div>
  );
}
