import type { Metadata } from "next";
import { UserAdmin } from "@/features/admin/users";
import { AppShell } from "@/features/shell/app-shell";
import { requireAdminPage } from "@/server/auth/session";

export const metadata: Metadata = { title: "Peserta", robots: { index: false } };

export default async function Page() {
  await requireAdminPage();
  return (
    <AppShell title="Peserta">
      <UserAdmin />
    </AppShell>
  );
}
