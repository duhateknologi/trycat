import { StartDrillButton } from "@/features/drill/start-drill";
import { ProgressBar } from "@/features/ui/feedback";

export function TopicRow({ t }: { t: { subtest: string; topic: string; accuracy: number; averageSeconds: number } }) {
  return (
    <li className="flex items-center gap-3 border-t border-line py-3">
      <div className="min-w-0 flex-1">
        <div className="mb-1.5 flex justify-between gap-2 text-sm">
          <span className="truncate"><b>{t.topic}</b> <span className="text-muted">{t.subtest}</span></span>
          <span className="shrink-0 tabular-nums">{t.accuracy}%{t.averageSeconds ? <span className="text-muted"> · {t.averageSeconds} dtk</span> : null}</span>
        </div>
        <ProgressBar value={t.accuracy} max={100} tone={t.accuracy >= 60 ? "teal" : "gold"} label={`Akurasi ${t.topic}`} />
      </div>
      <StartDrillButton topic={t.topic} />
    </li>
  );
}
