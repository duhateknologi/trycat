import type { Metadata } from "next";
import { QuestionAdmin } from "@/features/admin/questions";
import { AppShell } from "@/features/shell/app-shell";
import { requireAdminPage } from "@/server/auth/session";

export const metadata: Metadata = { title: "Bank soal", robots: { index: false } };

export default async function Page() {
  await requireAdminPage();
  return (
    <AppShell title="Bank soal">
      <QuestionAdmin />
    </AppShell>
  );
}
