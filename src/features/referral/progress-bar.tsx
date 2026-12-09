export function ProgressBar({ label, value, max, note }: { label: string; value: number; max: number; note: string }) {
  const shown = Math.min(value, max);
  return (
    <div className="flex flex-col gap-1.5">
      <p className="flex justify-between gap-3 text-sm"><span className="font-semibold">{label}</span><span className="tabular-nums text-muted">{shown} dari {max}</span></p>
      <div role="progressbar" aria-label={label} aria-valuenow={shown} aria-valuemin={0} aria-valuemax={max} className="h-2.5 rounded-full bg-page">
        <div className="h-2.5 rounded-full bg-teal" style={{ width: `${(shown / max) * 100}%` }} />
      </div>
      <p className="text-xs text-muted">{note}</p>
    </div>
  );
}
