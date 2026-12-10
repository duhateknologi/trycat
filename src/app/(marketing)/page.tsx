import type { Metadata } from "next";
import { ArrowRight, BookOpen, ChartColumn, Check, Clock, UserPlus } from "lucide-react";
import Link from "next/link";
import { SessionCta } from "@/features/shell/session-cta";
import { PanduanTeaser } from "@/features/marketing/panduan-teaser";
import { Facts } from "@/features/marketing/facts";
import { Invite } from "@/features/marketing/invite";
import { Preview } from "@/features/marketing/preview";
import { Reasons } from "@/features/marketing/reasons";
import { Syllabus } from "@/features/marketing/syllabus";
import { Section } from "@/features/marketing/section";
import { formatDay, formatRupiah, freeLabel } from "@/features/settings/format";
import { LandingNav } from "@/features/marketing/landing-nav";
import { getPublicSettings } from "@/server/settings/service";

export const metadata: Metadata = {
  title: { absolute: "Try Out SKD CPNS 2026 Gratis — Simulasi CAT | Try CAT" },
  description: "Simulasi CAT SKD CPNS 2026: 110 soal TWK, TIU, TKP dalam 100 menit, skor per subtes, ambang batas, dan latihan bagian terlemah. Coba gratis.",
  alternates: { canonical: "/" },
  openGraph: { title: "Try Out SKD CPNS 2026 — Simulasi CAT | Try CAT", description: "Tahu subtes mana yang masih kurang. 110 soal, 100 menit, skor TWK, TIU, TKP.", url: "/" },
};
// Harga dan tanggal berlaku bisa diubah admin: dirender ulang tiap 60 detik (dan segera saat admin menyimpan),
// sehingga halaman bisa di-cache CDN dan cepat bagi pengunjung maupun Googlebot.
export const revalidate = 60;

const steps = [
  ["Daftar", "Pakai email atau akun Google."],
  ["Kerjakan try out", "110 soal dengan waktu 100 menit."],
  ["Lihat hasil", "Skor TWK, TIU, TKP dibanding ambang batas."],
  ["Latih yang lemah", "Drill 10 soal per topik (Premium)."],
];
const features = [
  ["Simulasi seperti CAT", "Hitung mundur, daftar nomor soal, tanda ragu-ragu, dan jawaban tersimpan otomatis."],
  ["Analisis per topik", "Tiga topik terlemah langsung terlihat, lengkap dengan akurasinya."],
  ["Pembahasan", "Penjelasan jawaban untuk dipelajari setelah ujian selesai."],
];
const scores = [
  { name: "TWK", value: 90, max: 150, pass: 65 },
  { name: "TIU", value: 70, max: 175, pass: 80 },
  { name: "TKP", value: 186, max: 225, pass: 166 },
];
const premium = ["Try out tanpa batas", "Pembahasan setiap soal", "Analisis per topik", "Drill bagian terlemah"];
const faqs = (endText: string, free: number): string[][] => [
  ["Apakah ini soal asli CPNS?", "Bukan. Ini soal latihan yang mengikuti kisi-kisi SKD, dan Try CAT bukan layanan resmi BKN."],
  ["Berapa lama Premium aktif?", `Sampai ${endText}.`],
  ["Bagaimana cara membayar?", "Pindai kode QRIS dengan aplikasi bank atau e-wallet."],
  ["Apa bedanya gratis dan Premium?", `Gratis: ${free > 0 ? `${free} try out lengkap` : "tanpa try out lengkap"} dengan skor per subtes dan ambang batas. Premium: try out tanpa batas, pembahasan setiap soal, analisis per topik, dan drill.`],
  ["Berapa nilai ambang batas SKD?", "Untuk formasi umum: TWK 65, TIU 80, dan TKP 166. Ketiganya harus terpenuhi. Formasi khusus memakai ketentuan berbeda."],
  ["Apakah soalnya berulang?", "Soal diacak dan yang paling jarang Anda temui didahulukan. Setelah berkali-kali latihan, sebagian soal dapat muncul lagi."],
  ["Apakah nilai di sini menjamin lolos?", "Tidak. Ini alat latihan untuk mengukur dan memperbaiki kemampuan, bukan jaminan kelulusan."],
  ["Bisakah mendapat try out tambahan tanpa membayar?", "Bisa, dengan mengajak teman mendaftar lewat tautan pribadi Anda."],
  ["Apakah bisa dibuka di HP?", "Bisa. Cukup lewat browser, tanpa memasang aplikasi."],
  ["Bagaimana jika koneksi terputus saat ujian?", "Jawaban yang sudah tersimpan tetap ada. Waktu ujian tetap berjalan."],
];

export default async function Home() {
  const settings = await getPublicSettings();
  const endText = formatDay(settings.premiumEnd);
  const faqList = faqs(endText, settings.freeTryouts);
  return (
    <>
      <LandingNav />
      <header className="hero-gradient rounded-b-[32px] px-6 pb-12 pt-24 text-white md:rounded-b-[48px] md:pb-20">
        <div className="mx-auto max-w-5xl">
          <div className="mt-10 grid items-center gap-8 md:grid-cols-[1.2fr_1fr] md:gap-14">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-[#d9bf8c]">Latihan SKD CPNS 2026</p>
              <h1 className="mt-4 text-4xl font-bold leading-tight tracking-tight md:text-6xl">Tahu subtes mana yang masih kurang.</h1>
              <p className="mt-4 text-white/80 md:text-lg">Try out 110 soal dalam 100 menit dengan skor TWK, TIU, dan TKP, lalu latih bagian terlemah Anda.</p>
              <SessionCta className="btn btn-white mt-6 w-full md:w-auto"><Link href="/daftar" className="btn btn-white mt-6 w-full md:w-auto">Coba try out gratis <ArrowRight aria-hidden className="size-4" /></Link></SessionCta>
              <p className="mt-3 text-sm text-white/80">Daftar dengan email atau Google. {freeLabel(settings.freeTryouts)}.</p>
              <p className="mt-4 inline-block rounded-full bg-white/10 px-4 py-1.5 text-sm">Jadwal SKD: 2–21 Februari 2027 <span className="text-white/70">(dapat berubah)</span></p>
            </div>
            <div className="card flex flex-col gap-4 p-5 text-ink">
              <p className="flex justify-between text-sm text-muted"><span>Contoh hasil</span><span>Skor 346 / 550</span></p>
              {scores.map((s) => (
                <div key={s.name}>
                  <p className="flex justify-between text-sm">
                    <span><b>{s.name} <span className="text-lg text-navy">{s.value}</span></b> / {s.max}</span>
                    <span className={s.value >= s.pass ? "font-semibold text-teal-600" : "font-semibold text-danger"}>{s.value >= s.pass ? "Lolos" : `Kurang ${s.pass - s.value}`}</span>
                  </p>
                  <div className="mt-1.5 h-2 rounded-full bg-page">
                    <div className={`h-2 rounded-full ${s.value >= s.pass ? "bg-teal" : "bg-danger"}`} style={{ width: `${(s.value / s.max) * 100}%` }} />
                  </div>
                  <p className="mt-1 text-xs text-muted">Ambang batas {s.pass}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </header>

      <main>
        <div className="px-6"><Facts /></div>
        <Reasons />
        <Syllabus />
        <Section id="cara-kerja" over="Cara kerja" title="Empat langkah, tanpa menunggu admin">
          <ol className="grid gap-5 md:grid-cols-4">
            {steps.map(([a, b], i) => (
              <li key={a} className="card p-6">
                <span className="grid size-10 place-items-center rounded-full bg-navy font-bold text-white">{i + 1}</span>
                <h3 className="mt-5 text-lg font-semibold">{a}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{b}</p>
              </li>
            ))}
          </ol>
        </Section>

        <Section tone="white" over="Fitur" title="Bukan sekadar angka skor">
            <div className="grid gap-5 md:grid-cols-3">
              {features.map(([a, b], i) => {
                const Icon = [Clock, ChartColumn, BookOpen][i];
                return (
                <div key={a} className="card p-7"><span className="mb-5 grid size-11 place-items-center rounded-2xl bg-navy-100 text-navy"><Icon aria-hidden className="size-5" /></span><h3 className="text-lg font-semibold">{a}</h3><p className="mt-2.5 text-sm leading-relaxed text-muted">{b}</p></div>
                );
              })}
            </div>
        </Section>

        <Preview />

        <Section id="contoh" tone="white" over="Contoh soal" title="Coba lihat cara kami membahas">
          <div className="grid items-start gap-5 md:grid-cols-[1.4fr_1fr]">
            <div className="card p-6">
              <p className="text-xs font-semibold uppercase tracking-widest text-teal-600">TIU · Deret angka</p>
              <p className="mt-3 text-lg">3, 6, 11, 18, 27, … Angka selanjutnya adalah?</p>
              <ul className="mt-4 flex flex-col gap-2">
                {[35, 36, 37, 38, 39].map((v, i) => (
                  <li key={v} className={`flex min-h-13 items-center gap-3 rounded-2xl border px-4 font-semibold ${v === 38 ? "border-teal bg-teal-100" : "border-line"}`}>
                    <span className="text-muted">{"ABCDE"[i]}</span>{v}
                    {v === 38 && <span className="ml-auto text-xs text-teal-600">Jawaban benar</span>}
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-[22px] bg-gold-100 p-6">
              <p className="text-xs font-semibold uppercase tracking-widest text-gold-700">Pembahasan</p>
              <p className="mt-3">Selisih antarangka adalah 3, 5, 7, 9, yaitu bilangan ganjil berurutan. Selisih berikutnya 11, sehingga 27 + 11 = <b>38</b>.</p>
            </div>
          </div>
        </Section>

        <Section id="harga" over="Harga" title="Mulai gratis, bayar kalau cocok" width="narrow">
            <div className="grid gap-5 md:grid-cols-2">
              <div className="card flex flex-col gap-3 border border-line p-7">
                <h3 className="text-lg font-semibold">Gratis</h3>
                <p className="text-4xl font-bold text-navy">Rp0</p>
                {[settings.freeTryouts > 0 ? `${settings.freeTryouts} try out lengkap` : "Tanpa try out lengkap", "Skor per subtes dan ambang batas"].map((t) => <p key={t} className="flex gap-2"><Check aria-hidden className="mt-1 size-4 shrink-0 text-teal-600" />{t}</p>)}
                <p className="text-muted">Tanpa pembahasan, analisis, dan drill</p>
                <SessionCta className="btn btn-soft mt-auto"><Link href="/daftar" className="btn btn-soft mt-auto"><UserPlus aria-hidden className="size-4" />Daftar gratis</Link></SessionCta>
              </div>
              <div className="hero-gradient flex flex-col gap-3 rounded-[22px] p-7 text-white">
                <h3 className="flex justify-between text-lg font-semibold">Premium <span className="text-xs text-[#d9bf8c]">s.d. {endText}</span></h3>
                <p className="text-4xl font-bold">{formatRupiah(settings.price)}</p>
                {premium.map((t) => <p key={t} className="flex gap-2"><Check aria-hidden className="mt-1 size-4 shrink-0 text-[#5fc0a3]" />{t}</p>)}
                <p className="text-sm text-white/80">Sekali bayar lewat QRIS, aktif otomatis</p>
                <SessionCta className="btn btn-white" href="/premium" label="Lanjut ke Premium"><Link href="/daftar" className="btn btn-white">Mulai dengan Premium <ArrowRight aria-hidden className="size-4" /></Link></SessionCta>
              </div>
            </div>
        </Section>

        <PanduanTeaser />

        <Invite />

        <Section id="tanya-jawab" over="Tanya jawab" title="Sebelum Anda mulai" width="narrow">
          <div className="flex flex-col gap-3">
            {faqList.map(([q, a]) => (
              <details key={q} className="card px-5">
                <summary className="flex min-h-14 cursor-pointer items-center font-semibold">{q}</summary>
                <p className="pb-4 text-muted">{a}</p>
              </details>
            ))}
          </div>
        </Section>

        <section className="mx-auto max-w-5xl px-6 pb-16 md:pb-24">
          <div className="hero-gradient flex flex-col items-center gap-4 rounded-[28px] px-6 py-14 text-center text-white">
            <h2 className="text-2xl font-bold md:text-3xl">Cek dulu posisi Anda sekarang.</h2>
            <SessionCta className="btn btn-white"><Link href="/daftar" className="btn btn-white">Coba try out gratis <ArrowRight aria-hidden className="size-4" /></Link></SessionCta>
          </div>
        </section>
      </main>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@graph": [
              { "@type": "Organization", "@id": "https://try-cat.web.id/#org", name: "Try CAT", url: "https://try-cat.web.id", logo: "https://try-cat.web.id/icon.svg" },
              { "@type": "WebSite", "@id": "https://try-cat.web.id/#site", url: "https://try-cat.web.id", name: "Try CAT", inLanguage: "id-ID", publisher: { "@id": "https://try-cat.web.id/#org" } },
            ],
          }),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: faqList.map(([name, text]) => ({ "@type": "Question", name, acceptedAnswer: { "@type": "Answer", text } })),
          }),
        }}
      />
    </>
  );
}
