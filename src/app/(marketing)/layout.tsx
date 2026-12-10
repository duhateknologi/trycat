import Link from "next/link";
import { LegalLink } from "@/features/legal/legal-link";
import { Brand } from "@/features/shell/brand";

export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <footer className="border-t border-line bg-white px-6 py-7">
        <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-3 text-center md:flex-row md:text-left">
          <div><Brand dark /><p className="text-xs text-muted">Soal latihan, bukan soal asli. Bukan layanan resmi BKN.</p></div>
          <nav className="flex gap-6 text-sm text-muted">
            <Link href="/panduan" className="hover:underline">Panduan</Link><LegalLink doc="syarat">Syarat layanan</LegalLink><LegalLink doc="privasi">Privasi</LegalLink>
          </nav>
        </div>
      </footer>
    </>
  );
}
