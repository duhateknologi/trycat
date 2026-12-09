import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { DrillRunner } from "@/features/drill/runner";
import { StartDrillButton } from "@/features/drill/start-drill";
import { ReviewCard } from "@/features/exam/question";
import { AppShell } from "@/features/shell/app-shell";
import { Card } from "@/features/ui/card";
import { getDrill } from "@/server/analytics/service";
import { requireSession } from "@/server/auth/session";
import { ExamError } from "@/server/exam/service";

export const metadata: Metadata = { title: "Drill", robots: { index: false, follow: false } };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { user } = await requireSession();
  const { id } = await params;
  const drill = await getDrill(user.id, id).catch((e) => {
    if (!(e instanceof ExamError)) throw e;
    if (e.status === 402) redirect("/analisis");
    notFound();
  });
  const correct = drill.questions.filter((q) => q.score === 5).length;
  return (
    <AppShell title={`Drill ${drill.topic}`} subtitle={drill.done ? "Hasil dan pembahasan" : `${drill.questions.length} soal, 10 menit`}>
      {!drill.done ? <DrillRunner drill={drill} /> : (
        <div className="flex flex-col gap-4">
          <Card className="items-center text-center">
            <p className="text-4xl font-bold tabular-nums text-navy">{correct}<span className="text-xl text-muted"> / {drill.questions.length}</span></p>
            <p className="text-sm text-muted">jawaban bernilai penuh. Soal lainnya muncul lagi di drill berikutnya.</p>
            <StartDrillButton topic={drill.topic} label="Latih lagi" primary />
            <Link className="link inline-flex items-center gap-1.5" href="/analisis"><ArrowLeft size={16} aria-hidden /> Kembali ke analisis</Link>
          </Card>
          <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-2">
            {drill.questions.map((q) => <ReviewCard key={q.number} q={q} />)}
          </div>
        </div>
      )}
    </AppShell>
  );
}
