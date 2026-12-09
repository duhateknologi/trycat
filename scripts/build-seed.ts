/** Gabungkan semua berkas di data/ menjadi satu seed/bank-soal.json.gz (dicatat di git). */
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { parseFile } from "../src/server/questions/service";
import { questionSchema } from "../src/server/questions/schema";

const items = new Map<string, unknown>();
let bad = 0;
for (const f of readdirSync("data").filter((n) => /\.(json|csv)$/i.test(n)).sort()) {
  for (const raw of parseFile(f, readFileSync(`data/${f}`, "utf8"))) {
    const p = questionSchema.safeParse(raw);
    if (!p.success) { bad++; continue; }
    items.set(p.data.code, raw);
  }
}
writeFileSync("seed/bank-soal.json.gz", gzipSync(JSON.stringify([...items.values()])));
console.log(`${items.size} soal ditulis, ${bad} tidak valid dilewati`);
