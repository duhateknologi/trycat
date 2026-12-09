import { db } from "../db";

// Jalur yang boleh membuat sesi untuk akun ber-TOTP atau admin. Lainnya (Google, tautan email) ditolak.
const SECOND_FACTOR_PATHS = ["/sign-in/email", "/change-password"];

export async function maySignIn(userId: string, path: string | undefined) {
  const user = await db.user.findUnique({ where: { id: userId }, select: { role: true, twoFactorEnabled: true, blockedAt: true } });
  if (!user || user.blockedAt) return false;
  if (!path || (user.role !== "admin" && !user.twoFactorEnabled)) return true;
  return SECOND_FACTOR_PATHS.includes(path) || path.startsWith("/two-factor/");
}
