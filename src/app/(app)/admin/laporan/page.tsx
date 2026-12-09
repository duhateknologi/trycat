import type { Metadata } from "next";
import { ReportAdmin } from "@/features/admin/reports";
import { AppShell } from "@/features/shell/app-shell";
import { requireAdminPage } from "@/server/auth/session";

export const metadata: Metadata = { title: "Laporan soal", robots: { index: false } };

export default async function Page() {
  await requireAdminPage();
  return (
    <AppShell title="Laporan soal">
      <ReportAdmin />
    </AppShell>
  );
}
