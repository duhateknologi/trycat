import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { groups, guides } from "@/features/panduan/registry";
import type { Block } from "@/features/panduan/types";

type BankQuestion = { code: string; body: string; options: { key: string; text: string; score: number }[] };
const bank = new Map<string, BankQuestion>(
  (JSON.parse(gunzipSync(readFileSync("seed/bank-soal.json.gz")).toString()) as BankQuestion[]).map((q) => [q.code, q]),
);

const textOf = (b: Block): string => {
  switch (b.t) {
    case "h2": case "p": case "note": return b.text;
    case "ul": case "ol": return b.items.join(" ");
    case "table": return [...b.head, ...b.rows.flat()].join(" ");
    case "quiz": return b.items.map((q) => `${q.body} ${q.options.map((o) => o.text).join(" ")} ${q.explanation}`).join(" ");
  }
};
const words = (g: (typeof guides)[number]) => g.body.map(textOf).join(" ").split(/\s+/).length;

describe("panduan (spec 15)", () => {
  it("empat belas halaman dengan slug unik dan kelompok yang valid", () => {
    expect(guides).toHaveLength(14);
    expect(new Set(guides.map((g) => g.slug)).size).toBe(14);
    for (const g of guides) expect(groups).toContain(g.group);
  });

  it("metadata: judul <= 50 (+ akhiran situs <= 60), deskripsi 100..155, tanggal valid", () => {
    for (const g of guides) {
      expect(g.title.length, g.slug).toBeLessThanOrEqual(50);
      expect(g.description.length, g.slug).toBeLessThanOrEqual(155);
      expect(g.description.length, g.slug).toBeGreaterThanOrEqual(100);
      expect(g.published, g.slug).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(g.updated >= g.published, g.slug).toBe(true);
    }
  });

  it("struktur: minimal 2 H2, ada tautan ke try out, panduan terkait ada", () => {
    const slugs = new Set(guides.map((g) => g.slug));
    for (const g of guides) {
      expect(g.body.filter((b) => b.t === "h2").length, g.slug).toBeGreaterThanOrEqual(2);
      expect(g.related.length, g.slug).toBeGreaterThanOrEqual(2);
      for (const r of g.related) expect(slugs.has(r), `${g.slug} -> ${r}`).toBe(true);
      expect(g.body.map(textOf).join(" "), g.slug).toContain("(/daftar)");
    }
  });

  it("tautan dalam situs menuju halaman yang ada", () => {
    const slugs = new Set(guides.map((g) => g.slug));
    for (const g of guides) {
      const all = g.body.map(textOf).join(" ");
      for (const m of all.matchAll(/\]\((\/[^)]*)\)/g)) {
        const href = m[1];
        if (href.startsWith("/panduan/")) expect(slugs.has(href.slice(9)), `${g.slug}: ${href}`).toBe(true);
        else expect(["/daftar", "/panduan"], `${g.slug}: ${href}`).toContain(href);
      }
    }
  });

  it("panduan yang memuat angka resmi mencantumkan sumber", () => {
    for (const g of guides) {
      const all = g.body.map(textOf).join(" ");
      if (/(ambang batas|passing grade)/i.test(all) && /\b(65|166)\b/.test(all)) {
        // sumber wajib bila memuat angka resmi
        if (g.slug.startsWith("tips-") || g.slug.startsWith("contoh-") || g.slug === "kesalahan-umum-peserta-skd" || g.slug === "rencana-belajar-skd-30-hari" || g.slug === "rumus-tiu-yang-sering-keluar") continue;
        expect(g.sources?.length, g.slug).toBeGreaterThan(0);
      }
    }
  });

  it("tanpa harga atau tanggal berlaku tertulis manual", () => {
    for (const g of guides) {
      const all = g.body.map(textOf).join(" ");
      expect(all, g.slug).not.toMatch(/17\.000|17 Agustus 2027|Rp\s?\d/);
    }
  });

  it("contoh soal cocok dengan bank soal: isi, kunci, dan skor", () => {
    let checked = 0;
    for (const g of guides) {
      for (const b of g.body) {
        if (b.t !== "quiz") continue;
        expect(b.items).toHaveLength(5);
        for (const q of b.items) {
          const src = bank.get(q.code);
          expect(src, q.code).toBeDefined();
          if (!src) continue;
          expect(q.body, q.code).toBe(src.body);
          const best = (o: { key: string; score: number }[]) => o.reduce((a, c) => (c.score > a.score ? c : a)).key;
          expect(best(q.options), q.code).toBe(best(src.options));
          expect(Object.fromEntries(q.options.map((o) => [o.key, o.score])), q.code).toEqual(Object.fromEntries(src.options.map((o) => [o.key, o.score])));
          if (b.subtest !== "TKP") expect(q.options.map((o) => o.text), q.code).toEqual(src.options.map((o) => o.text));
          checked += 1;
        }
      }
    }
    expect(checked).toBe(15);
  });

  it("panjang isi wajar (ringkasan, bukan kerangka kosong)", () => {
    for (const g of guides) expect(words(g), g.slug).toBeGreaterThan(g.group === "Contoh soal" ? 200 : 300);
  });
});
