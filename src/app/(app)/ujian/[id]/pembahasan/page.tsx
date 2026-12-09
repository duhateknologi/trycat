import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ReviewCard } from "@/features/exam/question";
import { AppShell } from "@/features/shell/app-shell";
import { requireSession } from "@/server/auth/session";
import { ExamError, getReview } from "@/server/exam/service";

export const metadata: Metadata = { title: "Pembahasan", robots: { index: false, follow: false } };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { user } = await requireSession();
  const { id } = await params;
  const items = await getReview(user.id, id).catch((e) => {
    if (!(e instanceof ExamError)) throw e;
    if (e.status === 402) redirect(`/ujian/${id}/hasil`);
    if (e.status === 409) redirect(`/ujian/${id}`);
    notFound();
  });
  return (
    <AppShell title="Pembahasan">
      <Link className="link inline-flex items-center gap-1.5" href={`/ujian/${id}/hasil`}><ArrowLeft size={18} aria-hidden /> Kembali ke hasil</Link>
      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-2">
        {items.map((q) => <ReviewCard key={q.number} q={q} />)}
      </div>
    </AppShell>
  );
}
