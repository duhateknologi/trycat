import "dotenv/config";
import { db } from "../src/server/db";
import { closeExpired } from "../src/server/exam/service";

/** Cron tiap menit di server. */
closeExpired()
  .then((n) => { if (n) console.log(`${n} sesi ditutup`); })
  .catch((e) => { console.error(e.message); process.exitCode = 1; })
  .finally(() => db.$disconnect());
