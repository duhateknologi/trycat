import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { SessionCta } from "@/features/shell/session-cta";
import { Inline } from "./inline";
import { Quiz } from "./quiz";
import { findGuide } from "./registry";
import type { Block, Guide } from "./types";

export const formatDate = (iso: string) =>
  new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jakarta" }).format(new Date(`${iso}T12:00:00+07:00`));

function Render({ b }: { b: Block }) {
  switch (b.t) {
    case "h2": return <h2 className="mt-10 text-2xl font-bold tracking-tight text-navy">{b.text}</h2>;
    case "p": return <p className="mt-4 leading-relaxed"><Inline text={b.text} /></p>;
    case "ul": return <ul className="mt-4 list-disc space-y-2 pl-6 leading-relaxed">{b.items.map((x) => <li key={x}><Inline text={x} /></li>)}</ul>;
    case "ol": return <ol className="mt-4 list-decimal space-y-2 pl-6 leading-relaxed">{b.items.map((x) => <li key={x}><Inline text={x} /></li>)}</ol>;
    case "note": return <p className="mt-6 rounded-2xl bg-gold-100 p-4 text-sm leading-relaxed text-gold-700"><Inline text={b.text} /></p>;
    case "table": return (
      <div className="mt-5 overflow-x-auto rounded-2xl border border-line bg-white">
        <table className="w-full min-w-[420px] text-left text-sm">
          <thead className="bg-navy-100 text-navy"><tr>{b.head.map((h) => <th key={h} className="px-4 py-3 font-semibold">{h}</th>)}</tr></thead>
          <tbody>{b.rows.map((r) => <tr key={r[0]} className="border-t border-line">{r.map((c, i) => <td key={i} className="px-4 py-3">{c}</td>)}</tr>)}</tbody>
        </table>
      </div>
    );
    case "quiz": return <div className="mt-6"><Quiz subtest={b.subtest} items={b.items} /></div>;
  }
}

export function Article({ guide }: { guide: Guide }) {
  const related = guide.related.map(findGuide).filter((g): g is Guide => Boolean(g));
  return (
    <main className="mx-auto max-w-3xl px-6 pb-16 pt-6">
      <nav aria-label="Jejak halaman" className="text-sm text-muted">
        <Link href="/" className="link">Beranda</Link> / <Link href="/panduan" className="link">Panduan</Link> / <span>{guide.heading}</span>
      </nav>
      <article>
        <header className="mt-4">
          <p className="text-xs font-semibold uppercase tracking-widest text-teal-600">{guide.group}</p>
          <h1 className="mt-3 text-balance text-3xl font-bold leading-tight tracking-tight text-navy md:text-4xl">{guide.heading}</h1>
          <p className="mt-3 text-sm text-muted">
            Diterbitkan {formatDate(guide.published)}{guide.updated !== guide.published && <> · Diperbarui {formatDate(guide.updated)}</>} · Oleh Try CAT
          </p>
        </header>
        {guide.body.map((b, i) => <Render key={i} b={b} />)}
        {guide.sources && guide.sources.length > 0 && (
          <>
            <h2 className="mt-10 text-lg font-bold text-navy">Sumber</h2>
            <ul className="mt-3 list-disc space-y-1 pl-6 text-sm">
              {guide.sources.map((s) => <li key={s.url}><a className="link" href={s.url} rel="noopener noreferrer" target="_blank">{s.label}</a></li>)}
            </ul>
          </>
        )}
        <p className="mt-8 text-sm text-muted">Soal latihan, bukan soal asli. Bukan layanan resmi BKN.</p>
      </article>
      <section className="hero-gradient mt-10 flex flex-col items-start gap-3 rounded-[28px] p-7 text-white">
        <h2 className="text-xl font-bold">Cek posisi Anda dengan try out SKD</h2>
        <p className="text-white/80">110 soal, 100 menit, skor per subtes dan ambang batas.</p>
        <SessionCta className="btn btn-white"><Link href="/daftar" className="btn btn-white">Coba try out gratis <ArrowRight aria-hidden className="size-4" /></Link></SessionCta>
      </section>
      {related.length > 0 && (
        <section className="mt-10">
          <h2 className="text-lg font-bold text-navy">Panduan terkait</h2>
          <ul className="mt-3 grid gap-3 md:grid-cols-2">
            {related.map((g) => (
              <li key={g.slug}><Link href={`/panduan/${g.slug}`} className="card flex min-h-14 flex-col justify-center border border-line p-4 font-semibold text-navy hover:bg-navy-100">{g.heading}</Link></li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
