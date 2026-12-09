import { db } from "../db";

/** Akun email yang belum terverifikasi bisa dibuat orang lain: cabut sandi dan sesinya saat Google mengambil alih. */
export async function removeUnverifiedCredentials(userId: string) {
  const user = await db.user.findUnique({ where: { id: userId }, select: { emailVerified: true } });
  if (!user || user.emailVerified) return;
  await db.$transaction([
    db.account.deleteMany({ where: { userId, providerId: "credential" } }),
    db.session.deleteMany({ where: { userId } }),
  ]);
}
