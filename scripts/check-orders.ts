import "dotenv/config";
import { db } from "../src/server/db";
import { checkPending } from "../src/server/payment/service";

/** Cron tiap 5 menit di server: cadangan bila webhook tidak sampai. */
checkPending()
  .then((n) => { if (n) console.log(`${n} order diperiksa`); })
  .catch((e) => { console.error(e.message); process.exitCode = 1; })
  .finally(() => db.$disconnect());
