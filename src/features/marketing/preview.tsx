import { Clock, Flag } from "lucide-react";
import { Section } from "./section";

const weak = [
  ["Silogisme", "TIU", 35],
  ["Bela Negara", "TWK", 48],
  ["Jejaring Kerja", "TKP", 62],
] as const;

export function Preview() {
  return (
    <Section over="Tampilan aplikasi" title="Seperti ini Anda akan berlatih" note="Berlatih dengan suasana yang mirip CAT, lalu lihat apa yang perlu diperbaiki.">
      <div className="grid items-start gap-5 md:grid-cols-[1.4fr_1fr]">
        <figure className="card overflow-hidden">
          <div className="hero-gradient flex items-center justify-between px-5 py-3 text-sm text-white">
            <b>Soal 42 dari 110</b>
            <span className="flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 font-semibold tabular-nums"><Clock aria-hidden className="size-4" />01:12:45</span>
          </div>
          <div className="flex flex-col gap-3 p-5">
            <p className="font-medium">Semua pegawai mengikuti apel. Sebagian pegawai memakai batik. Simpulan yang tepat adalah …</p>
            {["Semua peserta apel memakai batik", "Sebagian peserta apel memakai batik", "Semua pemakai batik adalah pegawai"].map((text, i) => (
              <p key={text} className={`flex gap-3 rounded-2xl border px-4 py-2.5 text-sm ${i === 1 ? "border-navy bg-navy-100 font-semibold" : "border-line"}`}><span className="text-muted">{"ABC"[i]}</span>{text}</p>
            ))}
            <p className="flex items-center gap-1.5 text-sm font-semibold text-gold-700"><Flag aria-hidden className="size-4" />Tandai ragu-ragu</p>
            <ul aria-hidden className="grid grid-cols-8 gap-1.5 border-t border-line pt-3 text-center text-xs font-semibold sm:grid-cols-10">
              {Array.from({ length: 20 }, (_, i) => i + 33).map((n) => (
                <li key={n} className={`rounded-lg py-1.5 ${n === 42 ? "bg-navy text-white" : n === 37 ? "bg-gold-100 text-gold-700" : n < 42 ? "bg-teal-100 text-teal-600" : "bg-page text-muted"}`}>{n}</li>
              ))}
            </ul>
          </div>
          <figcaption className="sr-only">Ilustrasi layar ujian: hitung mundur, pilihan jawaban, tanda ragu-ragu, dan daftar nomor soal.</figcaption>
        </figure>

        <figure className="card flex flex-col gap-4 p-5">
          <p className="flex items-center justify-between gap-3">
            <b>Fokus latihan</b>
            <span className="rounded-full bg-gold-100 px-2.5 py-0.5 text-xs font-semibold text-gold-700">Premium</span>
          </p>
          {weak.map(([topic, subtest, value]) => (
            <div key={topic}>
              <p className="flex justify-between text-sm"><span><b>{topic}</b> <span className="text-muted">{subtest}</span></span><span className="tabular-nums">{value}%</span></p>
              <div className="mt-1.5 h-2 rounded-full bg-page"><div className={`h-2 rounded-full ${value >= 60 ? "bg-teal" : "bg-gold"}`} style={{ width: `${value}%` }} /></div>
            </div>
          ))}
          <p className="rounded-2xl bg-page p-4 text-sm text-muted">Tiga submateri terlemah muncul otomatis. Tinggal latih ulang 10 soal per topik.</p>
          <figcaption className="text-xs text-muted">Contoh tampilan, bukan data peserta.</figcaption>
        </figure>
      </div>
    </Section>
  );
}
