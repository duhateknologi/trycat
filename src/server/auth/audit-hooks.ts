import { APIError, createAuthMiddleware, getSessionFromCtx } from "better-auth/api";
import { audit, maskEmail } from "../audit";
import { db } from "../db";

const actions: Record<string, string> = {
  "/sign-up/email": "auth.register",
  "/sign-in/email": "auth.login",
  "/callback/:id": "auth.login",
  "/verify-email": "auth.email_verified",
  "/request-password-reset": "auth.password_reset_request",
  "/send-verification-email": "auth.verification_resend",
  "/reset-password": "auth.password_reset",
};

type Ctx = Parameters<Parameters<typeof createAuthMiddleware>[0]>[0];

/** Logout dicatat sebelum sesi dihapus. */
export async function auditSignOut(ctx: Ctx) {
  const session = await getSessionFromCtx(ctx).catch(() => null);
  if (session) await audit({ action: "auth.logout", actor: session.user as { id: string; role?: string }, headers: ctx.headers });
}

/** Aturan spec 09 yang tidak diatur plugin; juga menandai apakah verifikasi ini untuk aktivasi. */
export async function guardTwoFactor(ctx: Ctx) {
  // Perangkat tepercaya tidak dipakai.
  if (ctx.body?.trustDevice) throw new APIError("BAD_REQUEST", { code: "TRUST_DEVICE_DISABLED" });
  const session = await getSessionFromCtx(ctx).catch(() => null);
  if (!session) return;
  const user = session.user as { id: string; role?: string; twoFactorEnabled?: boolean };
  if (ctx.path === "/two-factor/disable" && user.role === "admin") {
    await audit({ action: "auth.2fa_disabled", outcome: "denied", actor: user, headers: ctx.headers });
    throw new APIError("FORBIDDEN", { code: "ADMIN_REQUIRES_2FA" });
  }
  (ctx.context as { twoFactorActor?: typeof user }).twoFactorActor = user;
}

const twoFactorActions: Record<string, string> = {
  "/two-factor/verify-totp": "auth.2fa_verify",
  "/two-factor/verify-backup-code": "auth.2fa_backup_code",
  "/two-factor/disable": "auth.2fa_disabled",
  "/two-factor/generate-backup-codes": "auth.2fa_backup_regenerated",
};

async function auditTwoFactor(ctx: Ctx) {
  const before = (ctx.context as { twoFactorActor?: { id: string; role?: string; twoFactorEnabled?: boolean } }).twoFactorActor;
  const failed = ctx.context.returned instanceof APIError && ctx.context.returned.statusCode >= 400;
  const actor = before ?? (ctx.context.newSession?.user as { id: string; role?: string } | undefined);
  const enabling = ctx.path === "/two-factor/verify-totp" && before && !before.twoFactorEnabled;
  await audit({ action: enabling ? "auth.2fa_enabled" : twoFactorActions[ctx.path], outcome: failed ? "failure" : "success", actor, headers: ctx.headers });
  // Sesi lama yang dibuat tanpa kode kedua diputus saat fitur diaktifkan.
  if (enabling && !failed && ctx.context.newSession) {
    await db.session.deleteMany({ where: { userId: before.id, token: { not: ctx.context.newSession.session.token } } });
  }
}

export const auditAfter = createAuthMiddleware(async (ctx) => {
  if (twoFactorActions[ctx.path]) return auditTwoFactor(ctx);
  const action = actions[ctx.path];
  if (!action) return;
  const returned = ctx.context.returned;
  const user = ctx.context.newSession?.user as { id: string; role?: string } | undefined;
  const social = ctx.path === "/callback/:id";

  let failed = returned instanceof APIError && returned.statusCode >= 400;
  // Callback dan tautan verifikasi gagal berupa redirect tanpa sesi.
  if (social || ctx.path === "/verify-email") failed = !user;
  // Reset sandi berhasil dicatat oleh onPasswordReset (pelakunya diketahui di sana).
  if (ctx.path === "/reset-password" && !failed) return;

  const email = ctx.body?.email;
  const code = returned instanceof APIError ? (returned.body?.code as string | undefined) : undefined;
  await audit({
    action,
    outcome: failed ? "failure" : "success",
    actor: user,
    headers: ctx.headers,
    metadata: {
      ...(ctx.path.startsWith("/sign-in") || social ? { method: social ? "google" : "email" } : {}),
      ...(email && !user ? { email: maskEmail(email) } : {}),
      ...(failed && code ? { code } : {}),
    },
  });
});
