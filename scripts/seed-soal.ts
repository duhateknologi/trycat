import "dotenv/config";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { audit } from "../src/server/audit";
import { db } from "../src/server/db";
import { importQuestions } from "../src/server/questions/service";

async function main() {
  const dryRun = process.argv.includes("--dry-run");
  const overwrite = process.argv.includes("--perbarui");
  const items = JSON.parse(gunzipSync(readFileSync("seed/bank-soal.json.gz")).toString("utf8")) as unknown[];
  const r = await importQuestions(items, dryRun, overwrite);
  console.log(`${dryRun ? "[uji coba] " : ""}baru ${r.created}, diperbarui ${r.updated}, dilewati ${r.skipped}, gagal ${r.failed.length}`);
  for (const f of r.failed.slice(0, 20)) console.log(`  baris ${f.row} ${f.code}: ${f.reason}`);
  await audit({ action: "admin.questions_import", actor: { id: "cli", role: "system" }, metadata: { seed: true, dryRun, created: r.created, updated: r.updated, skipped: r.skipped, failed: r.failed.length } });
}

main()
  .catch((e) => { console.error(e.message); process.exitCode = 1; })
  .finally(() => db.$disconnect());
