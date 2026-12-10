import type { Metadata } from "next";
import Link from "next/link";
import { formatDate } from "@/features/panduan/article";
import { groups, guides } from "@/features/panduan/registry";
import { siteUrl } from "@/app/layout";

export const metadata: Metadata = {
  title: "Panduan SKD CPNS 2026",
  description: "Panduan SKD CPNS 2026: passing grade, cara hitung nilai, materi TWK TIU TKP, strategi mengerjakan, rencana belajar, dan contoh soal dengan pembahasan.",
  alternates: { canonical: "/panduan" },
};

export default function Page() {
  const ld = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "Panduan SKD CPNS 2026",
    url: `${siteUrl}/panduan`,
    hasPart: guides.map((g) => ({ "@type": "Article", headline: g.heading, url: `${siteUrl}/panduan/${g.slug}` })),
  };
  return (
    <main className="mx-auto max-w-3xl px-6 pb-16 pt-6">
      <nav aria-label="Jejak halaman" className="text-sm text-muted"><Link href="/" className="link">Beranda</Link> / <span>Panduan</span></nav>
      <h1 className="mt-4 text-balance text-3xl font-bold leading-tight tracking-tight text-navy md:text-4xl">Panduan SKD CPNS 2026</h1>
      <p className="mt-3 leading-relaxed text-muted">Kumpulan panduan untuk calon peserta SKD: ambang batas resmi, cara menghitung nilai, materi, strategi belajar, dan contoh soal dengan pembahasan.</p>
      {groups.map((group) => (
        <section key={group} className="mt-10">
          <h2 className="text-xl font-bold text-navy">{group}</h2>
          <ul className="mt-4 flex flex-col gap-3">
            {guides.filter((g) => g.group === group).map((g) => (
              <li key={g.slug}>
                <Link href={`/panduan/${g.slug}`} className="card flex flex-col gap-1 border border-line p-5 hover:bg-navy-100">
                  <span className="text-lg font-semibold text-navy">{g.heading}</span>
                  <span className="text-sm leading-relaxed text-muted">{g.description}</span>
                  <span className="text-xs text-muted">Diperbarui {formatDate(g.updated)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
    </main>
  );
}
