import type { Metadata } from "next";
import { StartDrillButton } from "@/features/drill/start-drill";
import { QUESTION_COUNT, SYLLABUS } from "@/features/info/data";
import { AppShell } from "@/features/shell/app-shell";
import { SectionCard } from "@/features/ui/card";
import { Badge } from "@/features/ui/feedback";
import { requireSession } from "@/server/auth/session";
import { premiumUntil } from "@/server/exam/premium";
import { PASSING } from "@/server/exam/rules";

export const metadata: Metadata = { title: "Kisi-kisi SKD", robots: { index: false, follow: false } };

export default async function Page() {
  const { user } = await requireSession();
  const premium = await premiumUntil(user.id);
  return (
    <AppShell title="Kisi-kisi SKD" subtitle="110 soal, 100 menit. Ringkasan dari KepmenPANRB 674 Tahun 2026">
      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-3">
        {SYLLABUS.map((s) => (
          <SectionCard key={s.subtest} title={`${s.subtest} · ${s.name}`}>
            <p className="flex gap-2"><Badge>{QUESTION_COUNT[s.subtest]} soal</Badge><Badge tone="gold">Ambang {PASSING[s.subtest]}</Badge></p>
            <ul>
              {s.items.map(([topic, note]) => (
                <li key={topic} className="flex items-center gap-3 border-t border-line py-3">
                  <span className="min-w-0 flex-1"><b className="block text-sm">{topic}</b><span className="text-xs text-muted">{note}</span></span>
                  {premium && <StartDrillButton topic={topic} />}
                </li>
              ))}
            </ul>
          </SectionCard>
        ))}
      </div>
      <p className="text-xs text-muted">Ambang batas untuk kebutuhan umum; kebutuhan khusus punya ketentuan berbeda. TWK dan TIU: benar 5, salah atau kosong 0. TKP: 1 sampai 5.</p>
    </AppShell>
  );
}
