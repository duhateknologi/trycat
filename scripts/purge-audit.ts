import "dotenv/config";
import { db } from "../src/server/db";

/** Hapus log audit berusia lebih dari 12 bulan. Jalankan terjadwal (cron) di server. */
async function main() {
  const [, count] = await db.$transaction([
    db.$executeRaw`SET LOCAL app.audit_purge = 'on'`,
    db.$executeRaw`DELETE FROM audit_log WHERE "occurredAt" < now() - interval '12 months'`,
  ]);
  console.log(`${count} baris log audit dihapus`);
}

main()
  .catch((e) => { console.error(e.message); process.exitCode = 1; })
  .finally(() => db.$disconnect());
