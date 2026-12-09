"use client";

import { BarChart3, BookOpen, CalendarDays, Crown, Database, Flag, Gift, Home, ListTree, Receipt, Settings, User, Users } from "lucide-react";
import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import { Spinner } from "@/features/ui/spinner";

// `mobile: false` hanya tampil di menu samping; di ponsel dicapai lewat Beranda atau Akun.
const ITEMS = [
  { href: "/dashboard", label: "Beranda", Icon: Home, mobile: true },
  { href: "/ujian", label: "Try out", Icon: BookOpen, mobile: true },
  { href: "/analisis", label: "Analisis", Icon: BarChart3, mobile: true },
  { href: "/kisi-kisi", label: "Kisi-kisi", Icon: ListTree, mobile: true },
  { href: "/jadwal", label: "Jadwal SKD", Icon: CalendarDays, mobile: false },
  { href: "/premium", label: "Premium", Icon: Crown, mobile: false },
  { href: "/ajak-teman", label: "Ajak Teman", Icon: Gift, mobile: false },
  { href: "/akun", label: "Akun", Icon: User, mobile: true },
];

const ADMIN_ITEMS = [
  { href: "/admin/soal", label: "Bank soal", Icon: Database },
  { href: "/admin/peserta", label: "Peserta", Icon: Users },
  { href: "/admin/transaksi", label: "Transaksi", Icon: Receipt },
  { href: "/admin/laporan", label: "Laporan soal", Icon: Flag },
  { href: "/admin/pengaturan", label: "Pengaturan", Icon: Settings },
];

function NavIcon({ Icon }: { Icon: typeof Home }) {
  return useLinkStatus().pending ? <Spinner className="size-5" /> : <Icon size={20} aria-hidden />;
}

export function Nav({ variant, admin }: { variant: "side" | "bottom"; admin: boolean }) {
  const path = usePathname();
  const items = variant === "bottom" ? ITEMS.filter((i) => i.mobile) : admin ? [...ITEMS, ...ADMIN_ITEMS] : ITEMS;
  return (
    <nav aria-label="Menu utama" className={variant === "side" ? "flex flex-col gap-1.5" : "flex justify-around"}>
      {items.map(({ href, label, Icon }) => {
        const on = path === href || path.startsWith(`${href}/`);
        const style = variant === "side"
          ? `min-h-12 flex-row gap-3 rounded-full px-4 ${on ? "bg-white/15 text-white" : "text-[#b9cbd7] hover:text-white"}`
          : `min-h-11 min-w-14 flex-col justify-center gap-0.5 text-[11px] ${on ? "text-navy" : "text-muted"}`;
        return (
          <Link key={href} href={href} aria-current={on ? "page" : undefined} className={`flex items-center font-semibold ${style}`}>
            <NavIcon Icon={Icon} />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
