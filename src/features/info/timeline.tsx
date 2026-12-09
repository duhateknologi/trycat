import { Badge } from "@/features/ui/feedback";
import { SCHEDULE } from "./data";

const short = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Jakarta" });
const date = (d: string) => short.format(new Date(`${d}T00:00:00+07:00`));

/** `upcoming` membatasi pada tahapan yang belum lewat. */
export function Timeline({ upcoming }: { upcoming?: number }) {
  const today = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Jakarta" }).format(new Date());
  const rows = upcoming ? SCHEDULE.filter((s) => s.to >= today).slice(0, upcoming) : SCHEDULE;
  return (
    <ol className="flex flex-col">
      {rows.map((s) => {
        const state = s.to < today ? "past" : s.from <= today ? "now" : "next";
        return (
          <li key={s.label} className={`flex items-start justify-between gap-3 border-t border-line py-3 ${state === "past" ? "opacity-55" : ""}`}>
            <span>
              <b className="block text-sm">{s.label}</b>
              <span className="text-xs text-muted">{date(s.from)} – {date(s.to)}</span>
            </span>
            {state === "now" && <Badge tone="teal">Berlangsung</Badge>}
            {state === "past" && <Badge>Selesai</Badge>}
          </li>
        );
      })}
    </ol>
  );
}
