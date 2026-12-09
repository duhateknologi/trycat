import { Crown, Gift, UserPlus } from "lucide-react";
import { Section } from "./section";

const rewards = [
  { Icon: UserPlus, title: "Teman mendaftar", text: "Anda dapat try out tambahan, sampai 3 teman." },
  { Icon: Gift, title: "Teman membeli Premium", text: "Anda dapat 2 try out tambahan lagi." },
  { Icon: Crown, title: "3 teman membeli", text: "Premium gratis untuk Anda. Sudah Premium? Dapat kode untuk dihadiahkan." },
];

export function Invite() {
  return (
    <Section tone="white" over="Ajak teman" title="Berjuang bersama, dapat hadiah" note="Belajar bareng lebih semangat. Bagikan tautan pribadi dari akun Anda.">
        <ul className="grid gap-5 md:grid-cols-3">
          {rewards.map(({ Icon, title, text }) => (
            <li key={title} className="card flex gap-4 p-7">
              <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-teal-100 text-teal-600"><Icon aria-hidden className="size-5" /></span>
              <span><b className="block">{title}</b><span className="text-sm text-muted">{text}</span></span>
            </li>
          ))}
        </ul>
        <p className="mt-8 text-center text-xs text-muted">Try out tambahan menampilkan skor, tanpa pembahasan dan analisis.</p>
    </Section>
  );
}
