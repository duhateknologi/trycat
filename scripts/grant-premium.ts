import "dotenv/config";
import { audit } from "../src/server/audit";
import { db } from "../src/server/db";
import { formatDay } from "../src/features/settings/format";
import { getPremiumEnd } from "../src/server/settings/service";

/** Untuk uji coba sebelum pembayaran (spec 04) tersedia. */
async function main() {
  const email = process.argv[2]?.trim().toLowerCase();
  const user = email ? await db.user.findUnique({ where: { email } }) : null;
  if (!user) throw new Error("Pakai: npm run grant-premium -- <email terdaftar>");
  const expiresAt = await getPremiumEnd(true);
  await db.entitlement.upsert({
    where: { userId_source: { userId: user.id, source: "manual" } },
    create: { userId: user.id, source: "manual", expiresAt },
    update: { expiresAt },
  });
  await audit({ action: "admin.premium_granted", actor: { id: "cli", role: "system" }, targetType: "user", targetId: user.id });
  console.log(`${email} Premium sampai ${formatDay(expiresAt)}`);
}

main()
  .catch((e) => { console.error(e.message); process.exitCode = 1; })
  .finally(() => db.$disconnect());
