import "server-only";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { auth } from "./auth";

export async function getSession() {
  return auth.api.getSession({ headers: await headers() });
}

export async function requireSession() {
  const session = await getSession();
  if (!session) redirect("/masuk");
  return session;
}

/** Halaman masuk/daftar: yang sudah login langsung ke dashboard. */
export async function requireGuest() {
  if (await getSession()) redirect("/dashboard");
}

/** Halaman admin: bukan admin → 404; admin tanpa verifikasi dua langkah diarahkan untuk mengaktifkan. */
export async function requireAdminPage() {
  const { user } = await requireSession();
  const u = user as typeof user & { role?: string; twoFactorEnabled?: boolean };
  if (u.role !== "admin") notFound();
  if (!u.twoFactorEnabled) redirect("/akun?wajib2fa=1");
  return u;
}
