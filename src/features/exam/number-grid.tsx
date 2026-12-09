type Item = { number: number; selectedKey: string | null; flagged: boolean };

/** Peta nomor soal; dipakai panel samping (desktop) dan dialog (ponsel). */
export function NumberGrid({ questions, index, onGo, className }: { questions: Item[]; index: number; onGo: (i: number) => void; className: string }) {
  return (
    <>
      <p className="text-xs text-muted">Biru: terjawab · Emas: ragu-ragu · Putih: belum dijawab</p>
      <div className={`grid min-h-0 gap-1.5 overflow-y-auto p-1 ${className}`}>
        {questions.map((x, i) => (
          <button key={x.number} type="button" onClick={() => onGo(i)} aria-current={i === index ? "step" : undefined}
            aria-label={`Soal ${x.number}${x.flagged ? ", ragu-ragu" : x.selectedKey ? ", terjawab" : ""}`}
            className={`h-9 cursor-pointer rounded-xl border-[1.5px] text-sm font-semibold ${x.flagged ? "border-gold bg-gold-100 text-gold-700" : x.selectedKey ? "border-navy bg-navy text-white" : "border-line bg-white"} ${i === index ? "ring-2 ring-teal" : ""}`}>
            {x.number}
          </button>
        ))}
      </div>
    </>
  );
}
