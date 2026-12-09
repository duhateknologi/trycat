import { Figure } from "./figure";
import { ReportButton } from "./report-button";

type Option = { key: string; text: string | null; svg: string | null };

/** Pilihan jawaban yang bisa diklik; dipakai try out dan drill. */
export function AnswerOptions({ options, selected, onSelect }: { options: Option[]; selected: string | null; onSelect: (key: string | null) => void }) {
  return (
    <div role="radiogroup" aria-label="Pilihan jawaban" className="mt-5 flex flex-col gap-2.5">
      {options.map((o) => {
        const on = selected === o.key;
        return (
          <button key={o.key} type="button" role="radio" aria-checked={on} onClick={() => onSelect(on ? null : o.key)}
            className={`flex cursor-pointer items-center gap-3 rounded-2xl border-[1.5px] p-3.5 text-left ${on ? "border-navy bg-navy-100" : "border-line bg-white"}`}>
            <span className={`flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-bold uppercase ${on ? "bg-navy text-white" : "bg-page text-muted"}`}>{o.key}</span>
            {o.svg ? <Figure svg={o.svg} className="w-24" /> : <span>{o.text}</span>}
          </button>
        );
      })}
    </div>
  );
}

export type Reviewed = {
  questionId: string; number: number; subtest: string; topic: string; body: string; figureSvg: string | null;
  explanation: string | null; reference: string | null; score: number;
  options: (Option & { score: number; selected: boolean })[];
};

/** Kartu pembahasan satu soal. */
export function ReviewCard({ q }: { q: Reviewed }) {
  return (
    <article className="card flex flex-col gap-3 p-5">
      <p className="text-xs text-muted">Soal {q.number} · {q.subtest} · {q.topic} · skor {q.score}</p>
      <p className="whitespace-pre-line">{q.body}</p>
      {q.figureSvg && <Figure svg={q.figureSvg} />}
      <ul className="flex flex-col gap-2">
        {q.options.map((o) => {
          const best = o.score === 5;
          return (
            <li key={o.key} className={`flex items-center gap-3 rounded-xl border-[1.5px] p-3 ${best ? "border-teal bg-teal-100" : o.selected ? "border-danger bg-danger-100" : "border-line"}`}>
              <b className="uppercase">{o.key}</b>
              <span className="flex-1">{o.svg ? <Figure svg={o.svg} className="w-24" /> : o.text}</span>
              <span className="text-right text-xs text-muted">
                {o.selected && <span className="block font-semibold text-ink">Pilihan Anda</span>}
                {q.subtest === "TKP" ? `${o.score} poin` : best ? "Kunci" : ""}
              </span>
            </li>
          );
        })}
      </ul>
      {q.explanation && <p className="whitespace-pre-line text-sm">{q.explanation}</p>}
      {q.reference && <p className="text-xs text-muted">Rujukan: {q.reference}</p>}
      <ReportButton questionId={q.questionId} />
    </article>
  );
}
