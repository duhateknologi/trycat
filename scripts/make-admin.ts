import "dotenv/config";
import { db } from "../src/server/db";

async function main() {
  const email = process.argv[2]?.trim().toLowerCase();
  if (!email) throw new Error("Pakai: npm run make-admin -- <email>");
  const { count } = await db.user.updateMany({ where: { email }, data: { role: "admin" } });
  if (!count) throw new Error(`Akun ${email} tidak ditemukan`);
  console.log(`${email} sekarang admin`);
}

main()
  .catch((e) => { console.error(e.message); process.exitCode = 1; })
  .finally(() => db.$disconnect());
