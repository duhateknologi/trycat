const TONES = {
  teal: "bg-teal-100 text-teal-600",
  gold: "bg-gold-100 text-gold-700",
  danger: "bg-danger-100 text-danger",
  navy: "bg-navy-100 text-navy",
};
export type Tone = keyof typeof TONES;

export function Badge({ tone = "navy", children }: { tone?: Tone; children: React.ReactNode }) {
  return <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${TONES[tone]}`}>{children}</span>;
}

export function ErrorNote({ children }: { children: React.ReactNode }) {
  return <p role="alert" className="rounded-xl bg-danger-100 px-4 py-3 text-sm text-danger">{children}</p>;
}

export function EmptyState({ Icon, title, children }: { Icon: React.ComponentType<{ size?: number; className?: string }>; title: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 py-6 text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-navy-100 text-navy"><Icon size={22} /></span>
      <b>{title}</b>
      {children && <div className="flex max-w-sm flex-col items-center gap-3 text-sm text-muted">{children}</div>}
    </div>
  );
}

export function ProgressBar({ value, max, tone = "teal", label }: { value: number; max: number; tone?: "teal" | "gold"; label: string }) {
  return (
    <div role="progressbar" aria-label={label} aria-valuenow={value} aria-valuemin={0} aria-valuemax={max} className="h-2 rounded-full bg-line">
      <div className={`h-2 rounded-full ${tone === "teal" ? "bg-teal" : "bg-gold"}`} style={{ width: `${max ? (value / max) * 100 : 0}%` }} />
    </div>
  );
}
