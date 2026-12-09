import { audit, maskEmail } from "../audit";
import { db } from "../db";

export const UNVERIFIED_DAYS = 7;

/** Akun yang boleh ditimpa atau dibersihkan: peserta biasa, belum verifikasi, tidak diblokir, belum pernah membeli. */
const disposable = { emailVerified: false, role: "participant", blockedAt: null, orders: { none: {} } } as const;

/**
 * Spec 12 A. Daftar ulang dengan email yang belum terverifikasi menimpa akun lama (sandi dan tautan lama tidak berlaku),
 * sehingga penyusup yang lebih dulu mendaftar dengan email orang lain tidak mempertahankan sandinya.
 */
export async function replaceUnverified(email: string, headers?: Headers) {
  const user = await db.user.findFirst({ where: { email: email.trim().toLowerCase(), ...disposable }, select: { id: true } });
  if (!user) return false;
  await db.user.delete({ where: { id: user.id } });
  await audit({ action: "auth.unverified_replaced", headers, metadata: { email: maskEmail(email) } });
  return true;
}

/** Spec 12 B. Hapus akun yang tidak diverifikasi dalam `days` hari. Dijalankan terjadwal. */
export async function purgeUnverified(days = UNVERIFIED_DAYS) {
  const { count } = await db.user.deleteMany({ where: { ...disposable, createdAt: { lt: new Date(Date.now() - days * 86_400_000) } } });
  if (count) await audit({ action: "auth.unverified_purged", metadata: { count, days } });
  return count;
}

/** Spec 12 A. Tautan verifikasi yang terbit sebelum akun ditimpa tidak boleh memverifikasi akun baru. */
export async function isStaleVerification(token: unknown) {
  if (typeof token !== "string") return false;
  try {
    const payload = JSON.parse(Buffer.from(token.split(".")[1] ?? "", "base64url").toString()) as { email?: string; iat?: number };
    if (!payload.email || !payload.iat) return false;
    const user = await db.user.findUnique({ where: { email: payload.email.toLowerCase() }, select: { createdAt: true, emailVerified: true } });
    // iat berdetik bulat: beri toleransi 1,5 detik agar tautan sah dari pendaftaran yang sama tidak ditolak.
    return Boolean(user && !user.emailVerified && payload.iat * 1000 < user.createdAt.getTime() - 1500);
  } catch {
    return false;
  }
}
