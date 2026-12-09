import { z } from "zod";

export const email = z.string().trim().toLowerCase().max(190, "Maksimal 190 karakter").pipe(z.email("Email tidak valid"));
export const password = z.string().min(8, "Minimal 8 karakter").max(128, "Maksimal 128 karakter");

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Minimal 2 karakter").max(60, "Maksimal 60 karakter"),
  email,
  password,
  referralCode: z.string().trim().max(20, "Kode terlalu panjang").default(""),
  acceptTerms: z.literal(true, { error: "Setujui syarat layanan untuk mendaftar" }),
});
export const loginSchema = z.object({ email, password: z.string().min(1, "Isi kata sandi").max(128) });
export const forgotSchema = z.object({ email });
export const resetSchema = z.object({ password });
