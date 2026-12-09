import "dotenv/config";
import { db } from "../src/server/db";
import { purgeUnverified, UNVERIFIED_DAYS } from "../src/server/auth/unverified";

/** Hapus akun yang tidak memverifikasi email dalam 7 hari. Jalankan terjadwal (cron) tiap hari. */
async function main() {
  console.log(`${await purgeUnverified()} akun belum terverifikasi (> ${UNVERIFIED_DAYS} hari) dihapus`);
}

main()
  .catch((e) => { console.error(e.message); process.exitCode = 1; })
  .finally(() => db.$disconnect());
