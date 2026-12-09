import { MAXIMUM, PASSING } from "@/server/exam/rules";

type Row = { id: string; scoreTwk: number | null; scoreTiu: number | null; scoreTkp: number | null };
const KEYS = { TWK: "scoreTwk", TIU: "scoreTiu", TKP: "scoreTkp" } as const;

/** Skor per subtes dari try out lama ke baru; garis putus-putus = ambang batas. */
export function ScoreChart({ rows }: { rows: Row[] }) {
  const data = rows.slice(0, 8).reverse();
  return (
    <div className="grid gap-5 sm:grid-cols-3">
      {(["TWK", "TIU", "TKP"] as const).map((s) => (
        <figure key={s}>
          <figcaption className="mb-2 flex justify-between text-xs"><b>{s}</b><span className="text-muted">ambang {PASSING[s]}</span></figcaption>
          <div className="relative flex h-28 items-end gap-1.5 border-b border-line" role="img" aria-label={`Skor ${s}: ${data.map((r) => r[KEYS[s]]).join(", ")}`}>
            <span className="absolute inset-x-0 border-t border-dashed border-gold-700" style={{ bottom: `${(PASSING[s] / MAXIMUM[s]) * 100}%` }} />
            {data.map((r) => {
              const v = r[KEYS[s]] ?? 0;
              return <span key={r.id} title={String(v)} className={`max-w-6 flex-1 rounded-t-md ${v >= PASSING[s] ? "bg-teal" : "bg-navy"}`} style={{ height: `${(v / MAXIMUM[s]) * 100}%` }} />;
            })}
          </div>
          <p className="mt-1 text-right text-xs text-muted">terakhir <b className="text-ink">{data.at(-1)?.[KEYS[s]]}</b></p>
        </figure>
      ))}
    </div>
  );
}
