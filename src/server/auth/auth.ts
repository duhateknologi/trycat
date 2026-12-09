import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { captcha, twoFactor } from "better-auth/plugins";
import { db } from "../db";
import { audit } from "../audit";
import { REF_COOKIE } from "../referral/code";
import { linkReferral } from "../referral/service";
import { auditAfter, auditSignOut, guardTwoFactor } from "./audit-hooks";
import { sendResetPassword, sendVerification } from "./mail";
import { removeUnverifiedCredentials } from "./link-guard";
import { maySignIn } from "./two-factor-guard";
import { isStaleVerification, replaceUnverified } from "./unverified";

const google =
  process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
    ? { clientId: process.env.GOOGLE_CLIENT_ID, clientSecret: process.env.GOOGLE_CLIENT_SECRET }
    : undefined;

export const auth = betterAuth({
  appName: "Try CAT",
  database: prismaAdapter(db, { provider: "postgresql" }),
  user: {
    additionalFields: {
      role: { type: "string", input: false, defaultValue: "participant" },
      termsAcceptedAt: { type: "date", input: false, required: false },
    },
  },
  session: { expiresIn: 60 * 60 * 24 * 30, updateAge: 60 * 60 * 24 },
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
    resetPasswordTokenExpiresIn: 60 * 60,
    revokeSessionsOnPasswordReset: true,
    onPasswordReset: async ({ user }, request) => {
      // Spec 12 D: tautan reset hanya sampai ke pemilik kotak surat, jadi email itu terbukti miliknya.
      if (!user.emailVerified) await db.user.update({ where: { id: user.id }, data: { emailVerified: true } });
      await audit({ action: "auth.password_reset", actor: user as { id: string; role?: string }, headers: request?.headers });
    },
    sendResetPassword: async ({ user, url }) => {
      // Tidak ditunggu agar waktu respons tidak membocorkan email terdaftar.
      void sendResetPassword(user.email, user.name, url).catch((e) => console.error("Gagal kirim email reset", e.message));
    },
  },
  emailVerification: {
    sendOnSignUp: true,
    sendOnSignIn: true,
    autoSignInAfterVerification: true,
    expiresIn: 60 * 60 * 24,
    sendVerificationEmail: async ({ user, url }) => {
      void sendVerification(user.email, user.name, url).catch((e) => console.error("Gagal kirim email verifikasi", e.message));
    },
  },
  socialProviders: google ? { google } : {},
  // Spec 01 aturan 4: tautkan hanya bila email terverifikasi Google (trustedProviders kosong).
  account: { accountLinking: { enabled: true, requireLocalEmailVerified: false, trustedProviders: [] } },
  databaseHooks: {
    session: {
      create: {
        before: async (session, ctx) => ((await maySignIn(session.userId, ctx?.path)) ? undefined : false),
      },
    },
    account: {
      create: {
        before: async (account) => {
          if (account.providerId === "google") await removeUnverifiedCredentials(account.userId);
        },
        after: async (account, ctx) => {
          if (account.providerId === "google") await audit({ action: "auth.google_linked", actor: { id: account.userId }, headers: ctx?.headers });
        },
      },
    },
    user: {
      create: {
        before: async (user, ctx) => ({
          data: ctx?.path === "/sign-up/email" ? { ...user, termsAcceptedAt: new Date() } : user,
        }),
        // Ajakan hanya dicatat untuk akun baru. Daftar lewat form memakai isian "Kode ajakan"; Google memakai cookie.
        after: async (user, ctx) => {
          if (!ctx) return;
          const typed = (ctx.body as { referralCode?: unknown } | undefined)?.referralCode;
          await linkReferral(user.id, typeof typed === "string" ? typed : ctx.getCookie(REF_COOKIE), ctx.headers)
            .catch((e) => console.error("Gagal mencatat ajakan", (e as Error).message));
        },
      },
    },
  },
  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      if (ctx.path === "/sign-out") await auditSignOut(ctx);
      if (ctx.path.startsWith("/two-factor/")) await guardTwoFactor(ctx);
      if (ctx.path === "/verify-email" && (await isStaleVerification(ctx.query?.token))) throw ctx.redirect("/masuk?verifikasi=kedaluwarsa");
      if (ctx.path !== "/sign-up/email") return;
      const { name, email, acceptTerms } = ctx.body ?? {};
      const trimmed = typeof name === "string" ? name.trim() : "";
      if (trimmed.length < 2 || trimmed.length > 60) throw new APIError("UNPROCESSABLE_ENTITY", { code: "INVALID_NAME" });
      if (typeof email !== "string" || email.length > 190) throw new APIError("UNPROCESSABLE_ENTITY", { code: "INVALID_EMAIL" });
      if (acceptTerms !== true) throw new APIError("UNPROCESSABLE_ENTITY", { code: "TERMS_REQUIRED" });
      await replaceUnverified(email, ctx.headers);
    }),
    after: auditAfter,
  },
  rateLimit: {
    enabled: true,
    window: 60,
    max: 100,
    customRules: {
      "/sign-in/email": { window: 60, max: 10 },
      "/sign-up/email": { window: 60, max: 5 },
      "/request-password-reset": { window: 60, max: 3 },
      "/send-verification-email": { window: 60, max: 3 },
    },
  },
  // IP klien hanya dipercaya dari Cloudflare; Nginx wajib menolak akses langsung.
  advanced: { ipAddress: { ipAddressHeaders: ["cf-connecting-ip"] }, cookiePrefix: "trycat" },
  plugins: [
    ...(process.env.TURNSTILE_SECRET_KEY
      ? [captcha({
          provider: "cloudflare-turnstile",
          secretKey: process.env.TURNSTILE_SECRET_KEY,
          endpoints: ["/sign-up/email", "/request-password-reset"],
        })]
      : []),
    // Hanya TOTP dan kode cadangan: tanpa sendOTP, kode lewat email/SMS tidak tersedia.
    twoFactor({ issuer: "Try CAT" }),
    nextCookies(),
  ],
});
