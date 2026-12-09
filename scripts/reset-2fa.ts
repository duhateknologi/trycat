import "dotenv/config";
import { audit } from "../src/server/audit";
import { db } from "../src/server/db";

async function main() {
  const email = process.argv[2]?.trim().toLowerCase();
  if (!email) throw new Error("Pakai: npm run reset-2fa -- <email>");
  const user = await db.user.findUnique({ where: { email } });
  if (!user) throw new Error(`Akun ${email} tidak ditemukan`);
  await db.$transaction([
    db.twoFactor.deleteMany({ where: { userId: user.id } }),
    db.user.update({ where: { id: user.id }, data: { twoFactorEnabled: false } }),
    db.session.deleteMany({ where: { userId: user.id } }),
  ]);
  await audit({ action: "auth.2fa_reset", targetType: "user", targetId: user.id });
  console.log(`Verifikasi dua langkah ${email} direset. Masuk lagi lalu aktifkan ulang.`);
}

main()
  .catch((e) => { console.error(e.message); process.exitCode = 1; })
  .finally(() => db.$disconnect());
