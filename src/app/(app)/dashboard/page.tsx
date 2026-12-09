import { BookOpen, Check, Gift } from "lucide-react";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { History } from "@/features/exam/history";
import { OutOfTryouts } from "@/features/referral/out-of-tryouts";
import { StartExamButton } from "@/features/exam/start-button";
import { TopicRow } from "@/features/analytics/topic-row";
import { ScoreChart } from "@/features/dashboard/score-chart";
import { Timeline } from "@/features/info/timeline";
import { Card, SectionCard, Stat } from "@/features/ui/card";
import { getAnalytics } from "@/server/analytics/service";
import { PASSING } from "@/server/exam/rules";
import { TermsConsent } from "@/features/shell/account";
import { AppShell } from "@/features/shell/app-shell";
import { requireSession } from "@/server/auth/session";
import { premiumUntil } from "@/server/exam/premium";
import { listExams } from "@/server/exam/service";
import { GIFT_COOKIE } from "@/server/referral/code";
import { claimableGift } from "@/server/referral/gift";
import { tryoutQuota } from "@/server/referral/service";
import { getPrice } from "@/server/settings/service";
import { formatRupiah } from "@/features/settings/format";

export const metadata: Metadata = { title: "Beranda", robots: { index: false, follow: false } };

/** Hitungan hari ke SKD; hanya tampil bila SKD_DATE diisi. */
function daysToSkd() {
  const target = Date.parse(`${process.env.SKD_DATE}T00:00:00+07:00`);
  const days = Math.ceil((target - Date.now()) / 86_400_000);
  return days > 0 ? days : null;
}

export default async function Page() {
  const { user } = await requireSession();
  const [exams, premium, quota, price] = await Promise.all([listExams(user.id), premiumUntil(user.id), tryoutQuota(user.id), getPrice()]);
  const active = exams.find((e) => e.status === "in_progress");
  const done = exams.filter((e) => e.status === "finished");
  const best = done.length ? Math.max(...done.map((e) => e.scoreTotal ?? 0)) : null;
  const days = daysToSkd();
  const gift = premium ? null : await claimableGift(user.id, (await cookies()).get(GIFT_COOKIE)?.value);
  const weakest = premium && done.length ? (await getAnalytics(user.id)).weakest : [];
  const canStart = !!active || !!premium || quota.remaining > 0;

  const steps = [
    { label: "Kerjakan try out", note: "110 soal, 100 menit", done: done.length > 0 },
    { label: "Lihat skor dan ambang batas", note: "Tahu subtes mana yang masih kurang", done: done.length > 0 },
    { label: "Buka Premium", note: "Pembahasan dan latihan ulang tanpa batas", done: !!premium },
  ];
  const current = steps.findIndex((s) => !s.done);
  const stats = [
    { label: "Skor terakhir", value: done[0]?.scoreTotal ?? "–" },
    { label: "Skor terbaik", value: best ?? "–" },
    { label: "Try out selesai", value: done.length },
  ];

  return (
    <AppShell title={`Halo, ${user.name}`} subtitle={done.length ? "Lanjutkan latihan Anda." : "Mulai dari try out pertama Anda."}>
      {!user.termsAcceptedAt && <TermsConsent />}
      {gift && (
        <Link href="/premium" className="flex items-center gap-3 rounded-2xl border border-gold bg-gold-100 px-4 py-3 text-sm font-semibold text-gold-700">
          <Gift aria-hidden className="size-5 shrink-0" />Anda mendapat hadiah Premium. Klaim sekarang.
        </Link>
      )}
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="flex min-w-0 flex-col gap-4">
          <Card>
            <p className="text-xs font-semibold uppercase tracking-widest text-teal-600">Langkah berikutnya</p>
            <h2 className="text-lg font-bold">
              {active ? "Try out Anda belum selesai" : canStart ? (done.length ? "Kerjakan try out lagi" : "Kerjakan try out pertama") : "Try out gratis sudah habis"}
            </h2>
            <p className="text-sm text-muted">
              {active ? "Waktu terus berjalan. Lanjutkan sekarang." : canStart ? `110 soal TWK, TIU, TKP dalam 100 menit.${premium ? "" : ` Sisa try out gratis: ${quota.remaining}.`}` : `Buka Premium ${formatRupiah(price)} sekali bayar, atau ajak teman untuk try out tambahan.`}
            </p>
            {canStart ? <StartExamButton activeId={active?.id} /> : <OutOfTryouts />}
          </Card>

          {done.length > 0 && (
            <>
              <section className="grid grid-cols-3 gap-3">{stats.map((s) => <Stat key={s.label} {...s} />)}</section>
              <SectionCard title="Perkembangan skor"><ScoreChart rows={done} /></SectionCard>
            </>
          )}

          {weakest.length > 0 && (
            <SectionCard title="Fokus latihan" href="/analisis" linkLabel="Analisis lengkap">
              <ul>{weakest.map((t) => <TopicRow key={t.subtest + t.topic} t={t} />)}</ul>
            </SectionCard>
          )}

          {current >= 0 && (
            <SectionCard title="Alur belajar">
              <ol className="flex flex-col gap-3">
                {steps.map((s, i) => (
                  <li key={s.label} aria-current={i === current ? "step" : undefined} className="flex items-center gap-3">
                    <span className={`flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-bold ${s.done ? "bg-teal-100 text-teal-600" : i === current ? "bg-navy text-white" : "bg-page text-muted"}`}>
                      {s.done ? <Check size={16} aria-label="Selesai" /> : i + 1}
                    </span>
                    <span><b className="block text-sm">{s.label}</b><span className="text-xs text-muted">{s.note}</span></span>
                  </li>
                ))}
              </ol>
            </SectionCard>
          )}

          {done.length > 0 ? (
            <SectionCard title="Riwayat terbaru" href="/ujian"><div><History rows={done.slice(0, 3)} /></div></SectionCard>
          ) : !active && (
            <p className="flex items-center gap-2 text-sm text-muted"><BookOpen size={16} aria-hidden /> Riwayat skor muncul setelah try out pertama.</p>
          )}
        </div>

        <aside className="flex flex-col gap-4">
          {days && (
            <Card className="hero-gradient !gap-0 text-white">
              <p className="text-sm opacity-80">Menuju SKD (perkiraan)</p>
              <p className="text-4xl font-bold tabular-nums">{days} hari</p>
            </Card>
          )}
          {!premium && (
            <SectionCard title="Ajak Teman" href="/ajak-teman" linkLabel="Bagikan">
              <p className="flex gap-3 text-sm text-muted"><Gift size={18} className="shrink-0 text-gold" aria-hidden />Tiap teman yang mendaftar memberi Anda try out tambahan.</p>
            </SectionCard>
          )}
          <SectionCard title="Jadwal terdekat" href="/jadwal"><Timeline upcoming={3} /></SectionCard>
          <SectionCard title="Ambang batas" href="/kisi-kisi" linkLabel="Kisi-kisi">
            <dl className="grid grid-cols-3 gap-2 text-center">
              {Object.entries(PASSING).map(([k, v]) => (
                <div key={k} className="rounded-2xl bg-page py-3"><dt className="text-xs text-muted">{k}</dt><dd className="text-xl font-bold tabular-nums text-navy">{v}</dd></div>
              ))}
            </dl>
          </SectionCard>
        </aside>
      </div>
    </AppShell>
  );
}
