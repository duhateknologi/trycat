import { BarChart3, Crown, Lock, Play } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { TopicRow } from "@/features/analytics/topic-row";
import { AppShell } from "@/features/shell/app-shell";
import { Card, SectionCard } from "@/features/ui/card";
import { EmptyState } from "@/features/ui/feedback";
import { getAnalytics } from "@/server/analytics/service";
import { requireSession } from "@/server/auth/session";
import { premiumUntil } from "@/server/exam/premium";

export const metadata: Metadata = { title: "Analisis", robots: { index: false, follow: false } };

export default async function Page() {
  const { user } = await requireSession();
  const premium = await premiumUntil(user.id);
  const data = premium ? await getAnalytics(user.id) : null;
  return (
    <AppShell title="Analisis" subtitle="Kenali submateri yang paling perlu dilatih">
      {!data ? (
        <Card>
          <EmptyState Icon={Lock} title="Analisis tersedia di Premium">
            <p>Lihat akurasi tiap submateri, tiga yang terlemah, lalu latih dengan drill 10 soal.</p>
            <Link className="btn btn-primary" href="/premium"><Crown size={18} aria-hidden /> Buka Premium</Link>
          </EmptyState>
        </Card>
      ) : !data.topics.length ? (
        <Card>
          <EmptyState Icon={BarChart3} title="Belum ada data">
            <p>Selesaikan satu try out untuk melihat analisis.</p>
            <Link className="btn btn-primary" href="/ujian"><Play size={18} aria-hidden /> Mulai try out</Link>
          </EmptyState>
        </Card>
      ) : (
        <>
          <SectionCard title="Tiga terlemah">
            <ul>{data.weakest.map((t) => <TopicRow key={t.subtest + t.topic} t={t} />)}</ul>
          </SectionCard>
          <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-3">
            {(["TWK", "TIU", "TKP"] as const).map((s) => (
              <SectionCard key={s} title={s}>
                <ul>{data.topics.filter((t) => t.subtest === s).sort((a, b) => a.accuracy - b.accuracy).map((t) => <TopicRow key={t.topic} t={t} />)}</ul>
              </SectionCard>
            ))}
          </div>
        </>
      )}
    </AppShell>
  );
}
