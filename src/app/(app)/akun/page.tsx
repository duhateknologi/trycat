import { CalendarDays, Crown, Database, FileText, Flag, Gift, Receipt, Settings, ShieldAlert, ShieldCheck, Users } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { TwoFactorSettings } from "@/features/auth/two-factor";
import { LegalLink } from "@/features/legal/legal-link";
import { SignOutButton } from "@/features/shell/account";
import { AppShell } from "@/features/shell/app-shell";
import { MenuGroup, menuRow, MenuRowContent } from "@/features/ui/menu-list";
import { requireSession } from "@/server/auth/session";
import { db } from "@/server/db";
import { premiumUntil } from "@/server/exam/premium";

export const metadata: Metadata = { title: "Akun", robots: { index: false, follow: false } };

const day = new Intl.DateTimeFormat("id-ID", { dateStyle: "long", timeZone: "Asia/Jakarta" });

const ADMIN_MENU = [
  ["/admin/soal", "Bank soal", Database],
  ["/admin/peserta", "Peserta", Users],
  ["/admin/transaksi", "Transaksi", Receipt],
  ["/admin/laporan", "Laporan soal", Flag],
  ["/admin/pengaturan", "Pengaturan", Settings],
] as const;

export default async function Page({ searchParams }: { searchParams: Promise<{ wajib2fa?: string }> }) {
  const { user } = await requireSession();
  const until = await premiumUntil(user.id);
  const { role, twoFactorEnabled } = user as { role?: string; twoFactorEnabled?: boolean };
  const admin = role === "admin";
  const hasPassword = (await db.account.count({ where: { userId: user.id, providerId: "credential" } })) > 0;
  const { wajib2fa } = await searchParams;
  const initials = user.name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase();

  return (
    <AppShell title="Akun" subtitle="Profil, keamanan, dan informasi layanan">
      <div className="flex w-full flex-col gap-5">
        {wajib2fa && !twoFactorEnabled && (
          <p role="alert" className="flex items-center gap-3 rounded-2xl border border-gold bg-gold-100 px-4 py-3 text-sm font-semibold text-gold-700">
            <ShieldAlert aria-hidden className="size-5 shrink-0" />
            Aktifkan verifikasi dua langkah dulu untuk membuka halaman admin.
          </p>
        )}

        <section className="card flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:p-6">
          <div className="flex min-w-0 flex-1 items-center gap-4">
            <span aria-hidden className="hero-gradient grid size-16 shrink-0 place-items-center rounded-full text-xl font-bold text-white ring-4 ring-navy-100">{initials}</span>
            <div className="min-w-0">
              <p className="flex flex-wrap items-center gap-2">
                <span className="text-lg font-bold tracking-tight">{user.name}</span>
                {admin && <span className="rounded-full bg-navy-100 px-2.5 py-0.5 text-xs font-semibold text-navy">Admin</span>}
              </p>
              <p className="break-all text-sm text-muted">{user.email}</p>
            </div>
          </div>
          {until ? (
            <div className="flex items-center gap-3 rounded-2xl bg-gold-100 px-4 py-3 text-gold-700">
              <Crown aria-hidden className="size-6 shrink-0" />
              <p className="text-sm"><b className="block">Premium aktif</b>sampai {day.format(until)}</p>
            </div>
          ) : (
            <Link href="/premium" className="btn btn-primary"><Crown aria-hidden className="size-4" />Buka Premium</Link>
          )}
        </section>

        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <section className="flex flex-col gap-2">
            <h2 className="px-1 text-xs font-bold uppercase tracking-wider text-muted">Keamanan</h2>
            <TwoFactorSettings enabled={!!twoFactorEnabled} hasPassword={hasPassword} admin={admin} />
          </section>

          <div className="flex flex-col gap-5">
            {/* Menu samping sudah memuat tautan ini di layar lebar. */}
            <MenuGroup title="Menu" className="lg:hidden">
              <Link href="/jadwal" className={menuRow}><MenuRowContent Icon={CalendarDays} label="Jadwal SKD" /></Link>
              <Link href="/ajak-teman" className={menuRow}><MenuRowContent Icon={Gift} label="Ajak Teman" hint="Bagikan tautan dan dapatkan hadiah" /></Link>
            </MenuGroup>
            {admin && (
              <MenuGroup title="Admin" className="lg:hidden">
                {ADMIN_MENU.map(([href, label, Icon]) => (
                  <Link key={href} href={href} className={menuRow}><MenuRowContent Icon={Icon} label={label} /></Link>
                ))}
              </MenuGroup>
            )}
            <MenuGroup title="Informasi">
              <LegalLink doc="syarat" className={menuRow}><MenuRowContent Icon={FileText} label="Syarat & Ketentuan" hint="Aturan penggunaan layanan" /></LegalLink>
              <LegalLink doc="privasi" className={menuRow}><MenuRowContent Icon={ShieldCheck} label="Kebijakan Privasi" hint="Cara kami menjaga data Anda" /></LegalLink>
            </MenuGroup>
            <div className="flex flex-col"><SignOutButton /></div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
