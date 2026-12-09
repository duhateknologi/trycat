"use client";
import { createAuthClient } from "better-auth/react";
import { LayoutDashboard } from "lucide-react";
import Link from "next/link";

const client = createAuthClient();

/** Ajakan masuk/daftar di halaman publik; berganti menjadi tautan ke aplikasi bila sudah login.
 *  Diperiksa di peramban agar halaman publik tetap statis. */
export function SessionCta({ className, href = "/dashboard", label = "Buka Dashboard", children }: {
  className: string; href?: string; label?: string; children: React.ReactNode;
}) {
  const { data } = client.useSession();
  if (!data) return children;
  return <Link href={href} className={className}><LayoutDashboard aria-hidden className="mr-2 size-4 shrink-0" />{label}</Link>;
}
