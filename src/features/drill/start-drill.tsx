"use client";

import { Dumbbell } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Spinner } from "@/features/ui/spinner";

export function StartDrillButton({ topic, label = "Latih", primary = false }: { topic: string; label?: string; primary?: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function start() {
    setBusy(true);
    setFailed(false);
    const res = await fetch("/api/v1/drills", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ topic }) }).catch(() => null);
    const json = await res?.json().catch(() => null);
    if (res?.status === 201) return router.push(`/drill/${json.data.id}`);
    setFailed(true);
    setBusy(false);
  }

  return (
    <button type="button" className={`btn shrink-0 !min-h-10 !px-4 text-sm ${primary ? "btn-primary" : "btn-soft"}`} onClick={start} disabled={busy} aria-label={`${label} ${topic}`}>
      {busy ? <Spinner /> : <Dumbbell size={16} aria-hidden />}{failed ? "Coba lagi" : label}
    </button>
  );
}
