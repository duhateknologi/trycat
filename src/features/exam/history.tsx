import { ChevronRight } from "lucide-react";
import Link from "next/link";

const date = new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" });

type Row = { id: string; startedAt: Date; scoreTotal: number | null; passed: boolean | null };

export function History({ rows }: { rows: Row[] }) {
  return rows.map((e) => (
    <Link key={e.id} href={`/ujian/${e.id}/hasil`} className="flex items-center justify-between border-t border-line py-3">
      <span className="text-sm">{date.format(e.startedAt)}</span>
      <span className="flex items-center gap-2">
        <b className="tabular-nums">{e.scoreTotal}</b>
        <span className={`text-xs ${e.passed ? "text-teal-600" : "text-muted"}`}>{e.passed ? "Lolos ambang" : "Belum lolos"}</span>
        <ChevronRight size={16} className="text-muted" aria-hidden />
      </span>
    </Link>
  ));
}
