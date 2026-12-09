import type { Metadata } from "next";
import { ExamRunner } from "@/features/exam/runner";
import { requireSession } from "@/server/auth/session";

export const metadata: Metadata = { title: "Try out", robots: { index: false, follow: false } };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  await requireSession();
  return <ExamRunner id={(await params).id} />;
}
