import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import type { QuestionInput } from "../src/server/questions/schema";
import { generateBank, signature } from "../src/server/questions/tiu";

// npm run generate-tiu -- 50 data/tiu.json
// npm run generate-tiu -- 45 data/tiu-baru.json data/tiu.json   (bentuk baru saja, tanpa mengulang berkas lama)
// Angka tunggal, atau satu angka per submateri dipisah koma (urutan kuota TIU).
const counts = (process.argv[2] ?? "50").split(",").map(Number);
const perTopic = counts.length > 1 ? counts : counts[0];
const out = process.argv[3] ?? "data/tiu.json";
const previous = process.argv[4];
const skip = new Set(previous && existsSync(previous) ? (JSON.parse(readFileSync(previous, "utf8")) as QuestionInput[]).map(signature) : []);
const bank = generateBank(perTopic, { variantsOnly: Boolean(previous), skip });
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, JSON.stringify(bank, null, 1));
console.log(`${bank.length} soal TIU ditulis ke ${out}`);
