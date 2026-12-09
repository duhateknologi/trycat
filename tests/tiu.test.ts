import { describe, expect, it } from "vitest";
import { questionSchema } from "../src/server/questions/schema";
import { generateTiu, TIU_TOPICS } from "../src/server/questions/tiu";
import { VARIANTS } from "../src/server/questions/tiu-variants";

describe("generator TIU", () => {
  it("setiap bentuk soal lolos skema impor", () => {
    TIU_TOPICS.forEach((topic, index) => {
      for (let i = 0; i < 400; i++) {
        const result = questionSchema.safeParse(generateTiu(index, VARIANTS[index]));
        expect(result.success, `${topic}: ${result.error?.issues[0]?.message}`).toBe(true);
      }
    });
  });

  it("deret dan hitungan tidak menghasilkan angka rusak", () => {
    for (let i = 0; i < 3000; i++) {
      const q = VARIANTS[[3, 4, 5, 6][i % 4]]();
      expect(`${q.q} ${q.o.join(" ")} ${q.e}`).not.toMatch(/NaN|Infinity|undefined|−-/);
    }
  });
});

describe("kunci jawaban", () => {
  it("perbandingan kuantitatif hanya punya satu pilihan benar", () => {
    const read = (v: string) => Number(v.replace(/\./g, "").replace(",", "."));
    for (let i = 0; i < 3000; i++) {
      const q = VARIANTS[5]();
      const [, a, b] = /x = ([-\d.,]+), y = ([-\d.,]+)\.$/.exec(q.e)!;
      const [x, y] = [read(a), read(b)];
      const truth = [x > y, x < y, x === y, x === 2 * y && x !== y];
      expect(truth.filter(Boolean).length, q.q).toBe(1);
      expect(truth[q.c], q.q).toBe(true);
    }
  });
});
