import { Badge, type Tone } from "@/features/ui/feedback";

export const dateTime = (value: string) => new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" }).format(new Date(value));

const ORDER: Record<string, [string, Tone]> = {
  pending: ["Menunggu", "gold"], paid: ["Lunas", "teal"], expired: ["Kedaluwarsa", "navy"], failed: ["Gagal", "danger"], refunded: ["Direfund", "danger"],
};

export function OrderBadge({ status }: { status: string }) {
  const [label, tone] = ORDER[status] ?? [status, "navy" as Tone];
  return <Badge tone={tone}>{label}</Badge>;
}
