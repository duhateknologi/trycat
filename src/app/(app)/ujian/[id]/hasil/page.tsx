import { BookOpen, CheckCircle2, Crown, Home, XCircle } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { AppShell } from "@/features/shell/app-shell";
import { ProgressBar } from "@/features/ui/feedback";
import { requireSession } from "@/server/auth/session";
import { premiumUntil } from "@/server/exam/premium";
import { MAXIMUM } from "@/server/exam/rules";
import { ExamError, getResult } from "@/server/exam/service";

export const metadata: Metadata = { title: "Hasil try out", robots: { index: false, follow: false } };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { user } = await requireSession();
  const { id } = await params;
  const result = await getResult(user.id, id).catch((e) => {
    if (!(e instanceof ExamError)) throw e;
    if (e.status === 409) redirect(`/ujian/${id}`);
    notFound();
  });
  const premium = await premiumUntil(user.id);
  return (
    <AppShell title="Hasil try out" subtitle={`${result.finishReason === "expired" ? "Waktu habis" : "Try out selesai"} · ${result.answered}/110 terjawab`}>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className="card flex flex-col items-center justify-center p-5 text-center">
          <p className="text-6xl font-bold tabular-nums text-navy">{result.total}</p>
          <p className={`mt-3 inline-block rounded-full px-4 py-1 text-sm font-semibold ${result.passed ? "bg-teal-100 text-teal-600" : "bg-gold-100 text-gold-700"}`}>
            {result.passed ? "Memenuhi nilai ambang batas" : "Belum memenuhi nilai ambang batas"}
          </p>
        </section>
        <section className="card flex flex-col gap-4 p-5">
          {(["TWK", "TIU", "TKP"] as const).map((s) => {
            const ok = result.scores[s] >= result.passing[s];
            const Icon = ok ? CheckCircle2 : XCircle;
            return (
              <div key={s}>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 font-semibold"><Icon size={18} className={ok ? "text-teal" : "text-danger"} aria-label={ok ? "Lolos" : "Belum lolos"} />{s}</span>
                  <span className="tabular-nums"><b>{result.scores[s]}</b> <span className="text-sm text-muted">/ {MAXIMUM[s]} · ambang {result.passing[s]}</span></span>
                </div>
                <div className="mt-2"><ProgressBar value={result.scores[s]} max={MAXIMUM[s]} tone={ok ? "teal" : "gold"} label={`Skor ${s}`} /></div>
              </div>
            );
          })}
        </section>
        {premium ? (
          <Link className="btn btn-primary" href={`/ujian/${id}/pembahasan`}><BookOpen size={18} aria-hidden /> Lihat pembahasan</Link>
        ) : (
          <Link className="btn btn-primary" href="/premium"><Crown size={18} aria-hidden /> Buka pembahasan dengan Premium</Link>
        )}
        <Link className="btn btn-line" href="/dashboard"><Home size={18} aria-hidden /> Ke beranda</Link>
      </div>
    </AppShell>
  );
}
