import Link from "next/link";
import { Brand } from "@/features/shell/brand";
import { SessionCta } from "@/features/shell/session-cta";
import { LogIn } from "lucide-react";

export default function PanduanLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="sticky top-0 z-50 border-b border-line bg-white/95 backdrop-blur">
        <nav aria-label="Menu panduan" className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-6">
          <Brand dark />
          <div className="flex items-center gap-5 font-medium text-navy">
            <Link href="/panduan" className="hidden sm:block">Semua panduan</Link>
            <SessionCta className="btn btn-soft"><Link href="/masuk" className="btn btn-soft"><LogIn aria-hidden className="mr-2 size-4" />Masuk</Link></SessionCta>
          </div>
        </nav>
      </header>
      {children}
    </>
  );
}
