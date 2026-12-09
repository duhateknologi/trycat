import type { Metadata } from "next";
import { SettingsAdmin } from "@/features/admin/settings";
import { AppShell } from "@/features/shell/app-shell";
import { requireAdminPage } from "@/server/auth/session";

export const metadata: Metadata = { title: "Pengaturan", robots: { index: false } };

export default async function Page() {
  await requireAdminPage();
  return (
    <AppShell title="Pengaturan">
      <SettingsAdmin />
    </AppShell>
  );
}
