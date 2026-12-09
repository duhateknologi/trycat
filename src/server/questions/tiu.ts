import { createHash } from "node:crypto";
import { QUOTA } from "./quota";
import type { QuestionInput } from "./schema";
import { G } from "./tiu-generators";
import { VARIANTS } from "./tiu-variants";

type Raw = { q: string; o: string[]; c: number; e: string; fig?: string };

// Urutan sama dengan kuota TIU.
const KINDS = ["silogisme", "induktif", "analitis", "hitung", "deret", "banding", "cerita", "serial", "analogi", "matriks"] as const;
export const TIU_TOPICS = Object.keys(QUOTA.TIU);

export const classic = (index: number) => (G as Record<string, () => Raw>)[KINDS[index]]();

export function generateTiu(index: number, make: () => Raw = () => (Math.random() < 0.3 ? classic(index) : VARIANTS[index]())): QuestionInput {
  const kind = KINDS[index];
  const raw = make();
  const figural = Boolean(raw.fig);
  // code berasal dari isi soal, jadi soal yang sama tidak terimpor dua kali.
  const content = [raw.q, raw.fig ?? "", ...[...raw.o].sort(), raw.o[raw.c]].join("|");
  return {
    code: `TIU-${kind}-${createHash("sha256").update(content).digest("hex").slice(0, 16)}`,
    subtest: "TIU",
    topic: TIU_TOPICS[index],
    body: raw.q,
    figureSvg: raw.fig,
    options: raw.o.map((value, i) => ({
      key: (["a", "b", "c", "d", "e"] as const)[i],
      ...(figural ? { svg: value } : { text: value }),
      score: i === raw.c ? 5 : 0,
    })),
    explanation: raw.e,
  };
}

/** Pembeda soal: teks, gambar, dan jawaban benar (pengecoh tidak dihitung). */
export const signature = (q: QuestionInput) => {
  const right = q.options.find((o) => o.score === 5);
  return [q.body, q.figureSvg ?? "", right?.text ?? right?.svg ?? ""].join("|");
};

/** `variantsOnly` untuk menambah bank dengan bentuk baru saja; `skip` berisi soal yang sudah ada. */
export function generateBank(perTopic: number | number[], { variantsOnly = false, skip = new Set<string>() } = {}) {
  return TIU_TOPICS.flatMap((_, index) => {
    const wanted = Array.isArray(perTopic) ? perTopic[index] : perTopic;
    const unique = new Map<string, QuestionInput>();
    for (let tries = 0; unique.size < wanted && tries < wanted * 80; tries++) {
      const q = generateTiu(index, variantsOnly ? VARIANTS[index] : undefined);
      if (!skip.has(signature(q))) unique.set(signature(q), q);
    }
    return [...unique.values()];
  });
}
