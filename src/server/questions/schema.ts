import { z } from "zod";
import { QUOTA, type SubtestName } from "./quota";
import { isSafeSvg } from "./svg";

const svg = z.string().max(20_000).refine(isSafeSvg, "SVG berisi elemen atau atribut yang tidak diizinkan");
const blank = (v: unknown) => (v === "" || v === null ? undefined : v);

const option = z.object({
  key: z.enum(["a", "b", "c", "d", "e"]),
  text: z.preprocess(blank, z.string().trim().max(500).optional()),
  svg: z.preprocess(blank, svg.optional()),
  score: z.number().int().min(0).max(5),
});

export const questionSchema = z
  .object({
    code: z.string().trim().min(1, "code wajib").max(64),
    subtest: z.enum(["TWK", "TIU", "TKP"]),
    topic: z.string().trim(),
    body: z.string().trim().min(1, "soal wajib").max(3000),
    figureSvg: z.preprocess(blank, svg.optional()),
    options: z.array(option).length(5, "harus tepat 5 opsi"),
    explanation: z.preprocess(blank, z.string().trim().max(3000).optional()),
    reference: z.preprocess(blank, z.string().trim().max(300).optional()),
  })
  .superRefine((q, ctx) => {
    const bad = (message: string) => ctx.addIssue({ code: "custom", message });
    if (!(q.topic in QUOTA[q.subtest as SubtestName])) bad(`submateri "${q.topic}" tidak ada di ${q.subtest}`);
    if (new Set(q.options.map((o) => o.key)).size !== 5) bad("kunci opsi harus a sampai e");
    if (q.options.some((o) => !o.text && !o.svg)) bad("opsi kosong");
    if (new Set(q.options.map((o) => `${o.text ?? ""}|${o.svg ?? ""}`)).size !== 5) bad("ada opsi kembar");
    const scores = q.options.map((o) => o.score).sort().join("");
    if (q.subtest === "TKP" ? scores !== "12345" : scores !== "00005") {
      bad(q.subtest === "TKP" ? "nilai TKP harus 1 sampai 5, masing-masing sekali" : "harus satu opsi bernilai 5 dan empat bernilai 0");
    }
    if (q.subtest !== "TKP" && !q.explanation) bad("pembahasan wajib untuk TWK dan TIU");
    if (q.subtest === "TWK" && !q.reference) bad("rujukan wajib untuk TWK");
  });

export type QuestionInput = z.infer<typeof questionSchema>;
