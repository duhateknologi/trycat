import { Crosshair, Scale, Timer } from "lucide-react";
import { PASSING } from "@/server/exam/rules";
import { Section } from "./section";

const reasons = [
  { Icon: Scale, title: "Skor total tinggi belum tentu aman", text: `Ketiga ambang batas harus terpenuhi: TWK ${PASSING.TWK}, TIU ${PASSING.TIU}, TKP ${PASSING.TKP}. Satu subtes kurang, hasilnya belum lolos.` },
  { Icon: Timer, title: "Waktunya sempit", text: "110 soal dalam 100 menit, rata-rata sekitar 54 detik per soal. Ritme itu perlu dilatih, bukan hanya dibaca." },
  { Icon: Crosshair, title: "Belajar semua itu melelahkan", text: "Lebih hemat tenaga kalau tahu submateri mana yang paling sering salah, lalu fokus ke sana." },
];

export function Reasons() {
  return (
    <Section over="Kenapa latihan" title="Yang sering membuat peserta tersandung">
      <div className="grid gap-5 md:grid-cols-3">
        {reasons.map(({ Icon, title, text }) => (
          <div key={title} className="card p-7">
            <span className="mb-5 grid size-11 place-items-center rounded-2xl bg-gold-100 text-gold-700"><Icon aria-hidden className="size-5" /></span>
            <h3 className="text-lg font-semibold">{title}</h3>
            <p className="mt-2.5 text-sm leading-relaxed text-muted">{text}</p>
          </div>
        ))}
      </div>
    </Section>
  );
}
