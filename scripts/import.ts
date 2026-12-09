import "dotenv/config";
import { readFileSync } from "node:fs";
import { audit } from "../src/server/audit";
import { db } from "../src/server/db";
import { importQuestions, parseFile } from "../src/server/questions/service";

async function main() {
  const dryRun = process.argv.includes("--dry-run");
  const overwrite = process.argv.includes("--perbarui");
  const file = process.argv.slice(2).find((a) => !a.startsWith("--"));
  if (!file) throw new Error("Pakai: npm run import-soal -- <file.json|file.csv> [--dry-run] [--perbarui]");
  const result = await importQuestions(parseFile(file, readFileSync(file, "utf8")), dryRun, overwrite);
  console.log(`${dryRun ? "[uji coba] " : ""}baru ${result.created}, diperbarui ${result.updated}, dilewati ${result.skipped}, gagal ${result.failed.length}`);
  for (const f of result.failed.slice(0, 20)) console.log(`  baris ${f.row} ${f.code}: ${f.reason}`);
  await audit({ action: "admin.questions_import", actor: { id: "cli", role: "system" }, metadata: { dryRun, created: result.created, updated: result.updated, skipped: result.skipped, failed: result.failed.length } });
}

main()
  .catch((e) => { console.error(e.message); process.exitCode = 1; })
  .finally(() => db.$disconnect());
