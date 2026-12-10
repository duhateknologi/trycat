import type { Group, Guide } from "./types";
import { passingGrade } from "./content/passing-grade";
import { caraHitung } from "./content/cara-hitung";
import { materi } from "./content/materi";
import { contohTwk, contohTiu, contohTkp } from "./content/contoh-soal";
import { strategi } from "./content/strategi";
import { tipsTwk, tipsTiu, tipsTkp } from "./content/tips";
import { rumusTiu } from "./content/rumus-tiu";
import { kesalahan } from "./content/kesalahan";
import { rencana30 } from "./content/rencana-30-hari";
import { skdSkb } from "./content/skd-skb";

/** Urutan di sini = urutan tampil di indeks. */
export const guides: Guide[] = [
  passingGrade, caraHitung, materi, skdSkb,
  tipsTwk, tipsTiu, tipsTkp, rumusTiu,
  strategi, rencana30, kesalahan,
  contohTwk, contohTiu, contohTkp,
];

export const groups: Group[] = ["Dasar SKD", "Per subtes", "Strategi belajar", "Contoh soal"];
export const findGuide = (slug: string) => guides.find((g) => g.slug === slug);
