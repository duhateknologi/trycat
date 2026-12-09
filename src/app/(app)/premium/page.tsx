import { Check, Gift } from "lucide-react";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import { ClaimForm } from "@/features/gift/claim-form";
import { LegalLink } from "@/features/legal/legal-link";
import { Checkout } from "@/features/payment/checkout";
import { formatDay, formatRupiah } from "@/features/settings/format";
import { AppShell } from "@/features/shell/app-shell";
import { requireSession } from "@/server/auth/session";
import { premiumUntil } from "@/server/exam/premium";
import { GIFT_COOKIE } from "@/server/referral/code";
import { claimableGift } from "@/server/referral/gift";
import { getPublicSettings } from "@/server/settings/service";

export const metadata: Metadata = { title: "Premium", robots: { index: false, follow: false } };

export default async function Page({ searchParams }: { searchParams: Promise<{ hadiah?: string }> }) {
  const { user } = await requireSession();
  const [until, settings] = await Promise.all([premiumUntil(user.id), getPublicSettings()]);
  const endText = formatDay(settings.premiumEnd);
  const { hadiah } = await searchParams;
  const gift = until ? null : await claimableGift(user.id, (await cookies()).get(GIFT_COOKIE)?.value);
  return (
    <AppShell title="Premium">
      {hadiah && until && <p role="status" className="flex items-center gap-3 rounded-2xl border border-gold bg-gold-100 px-4 py-3 text-sm font-semibold text-gold-700"><Gift aria-hidden className="size-5 shrink-0" />Hadiah berhasil diklaim. Premium Anda sudah aktif.</p>}
      {gift && (
        <section className="card border border-gold p-5">
          <h2 className="mb-3 flex items-center gap-2 text-lg font-bold"><Gift aria-hidden className="size-5 text-gold" />Anda mendapat hadiah Premium</h2>
          <div className="max-w-sm"><ClaimForm code={gift} /></div>
        </section>
      )}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <section className="hero-gradient rounded-[22px] p-6 text-white">
        <p className="text-sm opacity-80">Try CAT Premium</p>
        <p className="mt-1 text-4xl font-bold">{formatRupiah(settings.price)}</p>
        <p className="mt-1 text-sm opacity-80">Sekali bayar, aktif sampai {endText}</p>
        <ul className="mt-4 flex flex-col gap-2 text-sm">
          {["Try out tanpa batas", "Pembahasan setiap soal", "Analisis submateri dan drill"].map((x) => (
            <li key={x} className="flex items-center gap-2"><Check size={16} className="text-gold" aria-hidden />{x}</li>
          ))}
        </ul>
      </section>
      <section className="card flex flex-col justify-center p-5">
        <div className="mx-auto w-full max-w-sm">
        {until ? <p className="text-center font-semibold text-teal-600">Akun Anda sudah Premium.</p> : <Checkout endText={endText} />}
        {!until && !gift && <div className="mt-5 border-t border-line pt-5"><ClaimForm /></div>}
        </div>
      </section>
      <div className="text-center text-xs text-muted lg:col-span-2">
        Dengan membayar, Anda menyetujui <LegalLink doc="syarat" className="link">Syarat & Ketentuan</LegalLink>. Soal latihan, bukan soal asli; bukan layanan resmi BKN.
      </div>
      </div>
    </AppShell>
  );
}
