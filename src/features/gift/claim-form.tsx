"use client";
import { Gift } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ErrorNote } from "@/features/ui/feedback";
import { Spinner } from "@/features/ui/spinner";

const messages: Record<string, string> = {
  invalid_code: "Kode hadiah tidak berlaku.",
  code_used: "Kode hadiah sudah dipakai.",
  own_code: "Kode ini milik Anda sendiri. Berikan kepada orang lain.",
  already_premium: "Akun Anda sudah Premium.",
  already_claimed: "Satu akun hanya bisa mengklaim satu hadiah.",
  too_many_attempts: "Terlalu banyak percobaan. Coba lagi dalam satu menit.",
};

/** Dengan `code` dari tautan: tinggal menekan Klaim. Tanpa itu: ketik kodenya. */
export function ClaimForm({ code }: { code?: string | null }) {
  const router = useRouter();
  const [value, setValue] = useState(code ?? "");
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setFailure("");
    const res = await fetch("/api/v1/gifts/claim", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ code: value }) }).catch(() => null);
    if (res?.ok) { router.push("/premium?hadiah=1"); router.refresh(); return; }
    const body = await res?.json().catch(() => null);
    setFailure(messages[body?.message] ?? "Gagal mengklaim. Coba lagi.");
    setBusy(false);
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
      {failure && <ErrorNote>{failure}</ErrorNote>}
      <div className="flex flex-col gap-1.5">
        <label htmlFor="gift-code" className="text-sm font-semibold">{code ? "Kode hadiah Anda" : "Punya kode hadiah?"}</label>
        <input id="gift-code" className="input font-mono uppercase tracking-wider" autoComplete="off" autoCapitalize="characters" maxLength={20} value={value} onChange={(e) => setValue(e.target.value)} />
      </div>
      <button className={`btn ${code ? "btn-primary" : "btn-soft"}`} disabled={busy || !value.trim()} aria-busy={busy}>
        {busy ? <Spinner /> : <Gift aria-hidden className="size-4" />}{busy ? "Mengklaim…" : "Klaim hadiah"}
      </button>
    </form>
  );
}
