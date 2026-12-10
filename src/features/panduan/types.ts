export type QuizOption = { key: string; text: string; score: number };
export type QuizItem = {
  /** Kode soal di bank soal; dipakai tes untuk mencocokkan isi dan kunci. */
  code: string;
  topic: string;
  body: string;
  options: QuizOption[];
  explanation: string;
};

export type Block =
  | { t: "h2"; text: string }
  | { t: "p"; text: string }
  | { t: "ul" | "ol"; items: string[] }
  | { t: "table"; head: string[]; rows: string[][] }
  | { t: "note"; text: string }
  | { t: "quiz"; subtest: "TWK" | "TIU" | "TKP"; items: QuizItem[] };

export type Group = "Dasar SKD" | "Per subtes" | "Strategi belajar" | "Contoh soal";

export type Guide = {
  slug: string;
  /** Tanpa akhiran situs; templat menambahkan " — Try CAT". Maks 50 karakter. */
  title: string;
  /** Judul di halaman (H1). */
  heading: string;
  /** Maks 155 karakter. */
  description: string;
  group: Group;
  published: string; // YYYY-MM-DD
  updated: string; // YYYY-MM-DD
  related: string[];
  sources?: { label: string; url: string }[];
  body: Block[];
};
