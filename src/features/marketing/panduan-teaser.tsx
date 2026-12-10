import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { Section } from "./section";

const picks = [
  ["passing-grade-skd-cpns-2026", "Passing grade SKD CPNS 2026", "Nilai ambang batas resmi TWK, TIU, dan TKP."],
  ["cara-hitung-nilai-skd", "Cara hitung nilai SKD", "Skor tiap subtes dan target soal benar."],
  ["strategi-mengerjakan-skd", "Strategi 100 menit", "Mengatur waktu untuk 110 soal."],
  ["contoh-soal-tkp", "Contoh soal TKP", "Lengkap dengan skor tiap pilihan."],
] as const;

export function PanduanTeaser() {
  return (
    <Section tone="white" over="Panduan" title="Belajar SKD lebih terarah" note="Ringkasan resmi, strategi, dan contoh soal dengan pembahasan.">
      <ul className="grid gap-4 md:grid-cols-2">
        {picks.map(([slug, title, note]) => (
          <li key={slug}>
            <Link href={`/panduan/${slug}`} className="card flex h-full flex-col gap-1 p-5 hover:bg-navy-100">
              <span className="text-lg font-semibold text-navy">{title}</span>
              <span className="text-sm text-muted">{note}</span>
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-6 text-center"><Link href="/panduan" className="link inline-flex items-center gap-1 font-semibold">Lihat semua panduan <ArrowRight aria-hidden className="size-4" /></Link></p>
    </Section>
  );
}
