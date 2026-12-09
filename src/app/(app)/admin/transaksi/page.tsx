import type { Metadata } from "next";
import { OrderAdmin } from "@/features/admin/orders";
import { AppShell } from "@/features/shell/app-shell";
import { requireAdminPage } from "@/server/auth/session";

export const metadata: Metadata = { title: "Transaksi", robots: { index: false } };

export default async function Page() {
  await requireAdminPage();
  return (
    <AppShell title="Transaksi">
      <OrderAdmin />
    </AppShell>
  );
}
