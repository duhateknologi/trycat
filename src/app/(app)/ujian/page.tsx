import { Clock, ListChecks, Target } from "lucide-react";
import type { Metadata } from "next";
import { History } from "@/features/exam/history";
import { StartExamButton } from "@/features/exam/start-button";
import { OutOfTryouts } from "@/features/referral/out-of-tryouts";
import { TermsConsent } from "@/features/shell/account";
import { AppShell } from "@/features/shell/app-shell";
import { Card, SectionCard } from "@/features/ui/card";
import { requireSession } from "@/server/auth/session";
import { premiumUntil } from "@/server/exam/premium";
import { PASSING } from "@/server/exam/rules";
import { listExams } from "@/server/exam/service";
import { tryoutQuota } from "@/server/referral/service";

export const metadata: Metadata = { title: "Try out", robots: { index: false, follow: false } };

export default async function Page() {
  const { user } = await requireSession();
  const [exams, premium, quota] = await Promise.all([listExams(user.id), premiumUntil(user.id), tryoutQuota(user.id)]);
  const active = exams.find((e) => e.status === "in_progress");
  const done = exams.filter((e) => e.status === "finished");
  const rules = [
    { Icon: ListChecks, text: "110 soal: TWK 30, TIU 35, TKP 45" },
    { Icon: Clock, text: "100 menit. Waktu tetap berjalan walau halaman ditutup." },
    { Icon: Target, text: `Ambang batas: TWK ${PASSING.TWK}, TIU ${PASSING.TIU}, TKP ${PASSING.TKP}` },
  ];
  return (
    <AppShell title="Try out" subtitle="Simulasi SKD dengan sistem CAT">
      {!user.termsAcceptedAt && <TermsConsent />}
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[24rem_minmax(0,1fr)]">
      <Card>
        <ul className="flex flex-col gap-2 text-sm">
          {rules.map(({ Icon, text }) => (
            <li key={text} className="flex items-center gap-3"><Icon size={18} className="shrink-0 text-teal" aria-hidden />{text}</li>
          ))}
        </ul>
        {!premium && !active && quota.bonus > 0 && <p className="text-sm text-muted">Sisa try out gratis: <b className="text-ink">{quota.remaining}</b></p>}
        {active || premium || quota.remaining > 0 ? <StartExamButton activeId={active?.id} /> : <OutOfTryouts />}
      </Card>
      <SectionCard title="Riwayat">
        {done.length ? <div><History rows={done} /></div> : <p className="text-sm text-muted">Belum ada try out yang selesai.</p>}
      </SectionCard>
      </div>
    </AppShell>
  );
}
