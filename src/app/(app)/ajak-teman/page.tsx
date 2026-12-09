import { Crown, Gift, HeartHandshake, Ticket, UserCheck, UserPlus } from "lucide-react";
import type { Metadata } from "next";
import { GiftList } from "@/features/gift/gift-list";
import { ProgressBar } from "@/features/referral/progress-bar";
import { ShareActions } from "@/features/referral/share";
import { AppShell } from "@/features/shell/app-shell";
import { SectionCard, Stat } from "@/features/ui/card";
import { formatDay } from "@/features/settings/format";
import { requireSession } from "@/server/auth/session";
import { premiumUntil } from "@/server/exam/premium";
import { getPublicSettings } from "@/server/settings/service";
import { BONUS_PER_BUYER, BUYERS_FOR_PREMIUM, referralStatus, SIGNUP_CAP } from "@/server/referral/service";

export const metadata: Metadata = { title: "Ajak Teman", robots: { index: false, follow: false } };

const freeRewards = (end: string) => [
  { Icon: UserPlus, title: "+1 try out", text: `Tiap teman mendaftar dan verifikasi email. Maksimal ${SIGNUP_CAP} teman.` },
  { Icon: Ticket, title: `+${BONUS_PER_BUYER} try out`, text: "Tambahan lagi tiap teman membeli Premium. Tanpa batas." },
  { Icon: Crown, title: "Premium gratis", text: `Setelah ${BUYERS_FOR_PREMIUM} teman membeli Premium. Berlaku s.d. ${end}.` },
];
const premiumRewards = (free: number) => [
  { Icon: Gift, title: "Kode hadiah Premium", text: `Tiap ${BUYERS_FOR_PREMIUM} teman membeli Premium, Anda mendapat 1 kode untuk diberikan kepada siapa saja.` },
  { Icon: HeartHandshake, title: "Bantu teman bersiap", text: free > 0 ? `Tiap teman yang mendaftar mendapat ${free} try out gratis.` : "Tiap teman yang mendaftar bisa mencoba Try CAT." },
];

export default async function Page() {
  const { user } = await requireSession();
  const [status, settings] = await Promise.all([referralStatus(user.id), getPublicSettings()]);
  const premium = await premiumUntil(user.id);
  const base = (process.env.BETTER_AUTH_URL ?? "").replace(/\/$/, "");
  const towardNext = status.buyers % BUYERS_FOR_PREMIUM;

  return (
    <AppShell title="Ajak Teman" subtitle={premium ? "Bagikan tautan, hadiahkan Premium" : "Bagikan tautan, dapatkan try out tambahan"}>
      {status.premiumGranted && (
        <p role="status" className="flex items-center gap-3 rounded-2xl border border-gold bg-gold-100 px-4 py-3 text-sm font-semibold text-gold-700"><Gift aria-hidden className="size-5 shrink-0" />Selamat, Premium gratis dari ajakan sudah aktif di akun Anda.</p>
      )}
      {premium && status.verified > 0 && (
        <p className="rounded-2xl bg-teal-100 px-4 py-3 text-sm text-teal-600">Terima kasih sudah membantu teman. {status.verified} teman bergabung, {status.buyers} membeli Premium.</p>
      )}

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="flex min-w-0 flex-col gap-4">
          <SectionCard title="Bagikan"><ShareActions url={`${base}/r/${status.code}`} code={status.code} /></SectionCard>
          <section className={`grid gap-3 ${premium ? "grid-cols-2" : "grid-cols-3"}`}>
            <Stat label="Teman terdaftar" value={status.verified} />
            <Stat label="Teman membeli" value={status.buyers} />
            {!premium && <Stat label="Sisa try out" value={status.remainingTryouts} />}
          </section>
          {premium ? (
            <SectionCard title="Hadiahkan Premium">
              <ProgressBar label="Menuju hadiah berikutnya" value={towardNext} max={BUYERS_FOR_PREMIUM} note="Dihitung dari teman yang membayar Premium." />
              <div className="border-t border-line pt-3"><GiftList gifts={status.gifts} baseUrl={base} /></div>
            </SectionCard>
          ) : (
            <>
              <SectionCard title="Progres">
                {status.verified === 0 && <p className="flex items-center gap-2 text-sm text-muted"><UserCheck aria-hidden className="size-4" />Belum ada teman yang terdaftar.</p>}
                <ProgressBar label="Bonus pendaftaran" value={status.verified} max={SIGNUP_CAP} note={status.verified >= SIGNUP_CAP ? "Batas bonus pendaftaran tercapai. Bonus berikutnya dari teman yang membeli." : "Teman dihitung setelah verifikasi email."} />
                <ProgressBar label="Menuju Premium gratis" value={status.buyers} max={BUYERS_FOR_PREMIUM} note="Dihitung dari teman yang membayar Premium." />
              </SectionCard>
              {status.gifts.length > 0 && <SectionCard title="Kode hadiah"><GiftList gifts={status.gifts} baseUrl={base} /></SectionCard>}
            </>
          )}
        </div>

        <SectionCard title="Hadiah">
          <ul className="flex flex-col gap-4">
            {(premium ? premiumRewards(settings.freeTryouts) : freeRewards(formatDay(settings.premiumEnd))).map(({ Icon, title, text }) => (
              <li key={title} className="flex gap-3.5">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-navy-100 text-navy"><Icon aria-hidden className="size-5" /></span>
                <span><b className="block text-sm">{title}</b><span className="text-sm text-muted">{text}</span></span>
              </li>
            ))}
          </ul>
          <p className="border-t border-line pt-3 text-xs text-muted">
            {premium ? "Kode hadiah tidak untuk diperjualbelikan." : "Try out hadiah menampilkan skor saja, tanpa pembahasan, analisis, dan drill."} Anda hanya melihat jumlah teman, bukan data mereka.
          </p>
        </SectionCard>
      </div>
    </AppShell>
  );
}
