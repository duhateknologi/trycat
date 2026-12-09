"use client";

import { Play, RotateCcw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Spinner } from "@/features/ui/spinner";

const MESSAGES: Record<string, string> = {
  premium_required: "Try out gratis sudah habis. Buka Premium atau ajak teman.",
  insufficient_questions: "Bank soal belum lengkap. Silakan coba lagi nanti.",
  terms_required: "Setujui syarat dan kebijakan privasi terlebih dahulu.",
};

export function StartExamButton({ activeId }: { activeId?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function start() {
    setBusy(true);
    setError("");
    if (activeId) return router.push(`/ujian/${activeId}`);
    const res = await fetch("/api/v1/exams", { method: "POST" }).catch(() => null);
    const json = await res?.json().catch(() => null);
    const id = res?.status === 201 ? json.data.id : res?.status === 409 ? json?.data?.id : null;
    if (id) return router.push(`/ujian/${id}`);
    setError(MESSAGES[json?.message] ?? "Gagal memulai. Periksa koneksi lalu coba lagi.");
    setBusy(false);
  }

  const Icon = activeId ? RotateCcw : Play;
  return (
    <>
      <button className="btn btn-primary" onClick={start} disabled={busy}>
        {busy ? <Spinner /> : <Icon size={18} aria-hidden />}
        {activeId ? "Lanjutkan try out" : "Mulai try out"}
      </button>
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
    </>
  );
}
