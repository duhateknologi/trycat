import type { QuizItem } from "./types";
import { Inline } from "./inline";

export function Quiz({ subtest, items }: { subtest: string; items: QuizItem[] }) {
  return (
    <ol className="not-prose flex flex-col gap-5">
      {items.map((q, n) => {
        const best = q.options.reduce((a, b) => (b.score > a.score ? b : a));
        return (
          <li key={q.code} className="card border border-line p-5">
            <p className="text-xs font-semibold uppercase tracking-widest text-teal-600">{subtest} · {q.topic} · Soal {n + 1}</p>
            <p className="mt-3 whitespace-pre-line text-lg">{q.body}</p>
            <ul className="mt-4 flex flex-col gap-2">
              {q.options.map((o) => (
                <li key={o.key} className="flex min-h-12 items-center gap-3 rounded-2xl border border-line px-4">
                  <span className="font-semibold uppercase text-muted">{o.key}</span>{o.text}
                </li>
              ))}
            </ul>
            <details className="mt-4 rounded-2xl bg-gold-100 px-4">
              <summary className="flex min-h-12 cursor-pointer items-center font-semibold text-gold-700">Lihat jawaban dan pembahasan</summary>
              <div className="pb-4">
                <p><strong>{subtest === "TKP" ? "Jawaban dengan skor tertinggi (5)" : "Jawaban benar"}: {best.key.toUpperCase()}.</strong> {best.text}</p>
                {subtest === "TKP" && (
                  <p className="mt-2 text-sm text-muted">Skor pilihan: {[...q.options].sort((a, b) => a.key.localeCompare(b.key)).map((o) => `${o.key.toUpperCase()} = ${o.score}`).join(", ")}.</p>
                )}
                <p className="mt-2"><Inline text={q.explanation} /></p>
              </div>
            </details>
          </li>
        );
      })}
    </ol>
  );
}
