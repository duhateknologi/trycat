import Link from "next/link";
import { requireSession } from "@/server/auth/session";
import { premiumUntil } from "@/server/exam/premium";
import { getPrice } from "@/server/settings/service";
import { formatRupiah } from "@/features/settings/format";
import { Brand } from "./brand";
import { Nav } from "./nav";

const day = new Intl.DateTimeFormat("id-ID", { dateStyle: "long", timeZone: "Asia/Jakarta" });

/** Kerangka halaman setelah masuk: menu samping di layar lebar, menu bawah di ponsel. */
export async function AppShell({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  const { user } = await requireSession();
  const [until, price] = await Promise.all([premiumUntil(user.id), getPrice()]);
  const admin = (user as { role?: string }).role === "admin";
  return (
    <div className="min-h-dvh lg:flex">
      <aside className="hero-gradient sticky top-0 hidden h-dvh w-60 shrink-0 flex-col gap-6 overflow-y-auto px-4 py-7 lg:flex">
        <div className="px-4"><Brand /></div>
        <Nav variant="side" admin={admin} />
        <Link href="/premium" className="mt-auto rounded-2xl bg-white/10 p-4 text-white">
          <b className="block">{until ? "Premium aktif" : "Akun gratis"}</b>
          <span className="text-xs text-[#d3e0e8]">{until ? `s.d. ${day.format(until)}` : `Buka Premium ${formatRupiah(price)}`}</span>
        </Link>
      </aside>
      <div className="min-w-0 flex-1 pb-28 lg:pb-10">
        <header className="hero-gradient flex flex-col gap-3 rounded-b-[28px] px-5 pb-6 pt-4 text-white lg:rounded-none lg:bg-none lg:px-9 lg:pb-2 lg:pt-8 lg:text-ink">
          <div className="lg:hidden"><Brand /></div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
            {subtitle && <p className="text-sm opacity-80">{subtitle}</p>}
          </div>
        </header>
        <main className="flex w-full flex-col gap-4 px-4 pt-4 lg:mx-0 lg:px-9">{children}</main>
      </div>
      <div className="fixed inset-x-0 bottom-0 z-10 rounded-t-[28px] bg-white px-2 pb-3 pt-2 shadow-[0_-6px_30px_-12px_rgb(34_88_122/0.25)] lg:hidden">
        <Nav variant="bottom" admin={admin} />
      </div>
    </div>
  );
}
