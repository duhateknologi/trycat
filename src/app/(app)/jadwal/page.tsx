import { Info } from "lucide-react";
import type { Metadata } from "next";
import { Timeline } from "@/features/info/timeline";
import { AppShell } from "@/features/shell/app-shell";
import { Card, SectionCard } from "@/features/ui/card";

export const metadata: Metadata = { title: "Jadwal SKD", robots: { index: false, follow: false } };

export default function Page() {
  return (
    <AppShell title="Jadwal seleksi CPNS 2026" subtitle="Tahapan utama sampai pengumuman akhir">
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <SectionCard title="Tahapan"><Timeline /></SectionCard>
        <Card>
          <p className="flex gap-2 text-sm text-muted">
            <Info size={18} className="shrink-0" aria-hidden />
            Mengacu pada Surat Kepala BKN 7758/B-KS.04.01/SD/K/2026. Jadwal dapat berubah dan tiap instansi bisa punya ketentuan sendiri. Selalu cek sscasn.bkn.go.id.
          </p>
        </Card>
      </div>
    </AppShell>
  );
}
