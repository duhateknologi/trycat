"use client";

import { ChevronLeft, ChevronRight, Clock, Send } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Figure } from "@/features/exam/figure";
import { AnswerOptions } from "@/features/exam/question";
import { ErrorNote } from "@/features/ui/feedback";
import { Spinner } from "@/features/ui/spinner";
import type { getDrill } from "@/server/analytics/service";

type Drill = Awaited<ReturnType<typeof getDrill>>;

export function DrillRunner({ drill }: { drill: Drill }) {
  const router = useRouter();
  const [questions, setQuestions] = useState(drill.questions);
  const [index, setIndex] = useState(0);
  const [left, setLeft] = useState(drill.remainingSeconds);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const saving = useRef<Promise<boolean>>(Promise.resolve(true));
  const unsaved = useRef(new Map<number, string | null>());

  /** Simpan berurutan; yang gagal dikirim ulang saat pilihan berikutnya atau saat selesai. */
  const flush = useCallback(() => {
    saving.current = saving.current.then(async () => {
      for (const [number, selectedKey] of [...unsaved.current]) {
        const res = await fetch(`/api/v1/drills/${drill.id}/answers/${number}`, {
          method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ selectedKey }),
        }).catch(() => null);
        if (!res?.ok && res?.status !== 409) {
          setError("Jawaban belum tersimpan. Periksa koneksi Anda.");
          return false;
        }
        if (unsaved.current.get(number) === selectedKey) unsaved.current.delete(number);
      }
      setError("");
      return true;
    });
    return saving.current;
  }, [drill.id]);

  const finish = useCallback(async () => {
    setBusy(true);
    const saved = await flush();
    const res = saved ? await fetch(`/api/v1/drills/${drill.id}/finish`, { method: "POST" }).catch(() => null) : null;
    if (res?.ok) return router.refresh();
    setError("Gagal menyelesaikan. Periksa koneksi lalu coba lagi.");
    setBusy(false);
  }, [drill.id, flush, router]);

  useEffect(() => {
    const deadline = Date.now() + drill.remainingSeconds * 1000;
    const timer = setInterval(() => {
      const seconds = Math.max(0, Math.round((deadline - Date.now()) / 1000));
      setLeft(seconds);
      if (seconds === 0) {
        clearInterval(timer);
        void finish();
      }
    }, 500);
    return () => clearInterval(timer);
  }, [drill.remainingSeconds, finish]);

  const q = questions[index];
  const answered = questions.filter((x) => x.selectedKey).length;
  const last = index === questions.length - 1;

  function select(key: string | null) {
    setQuestions((all) => all.map((x) => (x.number === q.number ? { ...x, selectedKey: key } : x)));
    unsaved.current.set(q.number, key);
    void flush();
  }

  return (
    <div className="flex w-full flex-col gap-4">
      <div className="card flex items-center justify-between p-4">
        <p className="font-bold">Soal {q.number} <span className="font-normal text-muted">/ {questions.length} · {answered} terjawab</span></p>
        <span className="flex items-center gap-1.5 rounded-full bg-navy-100 px-3 py-1.5 font-bold tabular-nums text-navy">
          <Clock size={16} aria-hidden />{Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}
        </span>
      </div>
      {error && <ErrorNote>{error}</ErrorNote>}
      <section className="card grid grid-cols-1 items-start gap-x-8 p-5 lg:grid-cols-2">
        <div>
          <p className="whitespace-pre-line text-lg leading-relaxed">{q.body}</p>
          {q.figureSvg && <Figure svg={q.figureSvg} className="mt-4" />}
        </div>
        <div className="lg:-mt-5"><AnswerOptions options={q.options} selected={q.selectedKey} onSelect={select} /></div>
      </section>
      <div className="flex justify-between gap-2">
        <button type="button" className="btn btn-line" disabled={index === 0} onClick={() => setIndex(index - 1)}><ChevronLeft size={18} aria-hidden /> Sebelumnya</button>
        {last ? (
          <button type="button" className="btn btn-primary" disabled={busy} onClick={finish}>{busy ? <Spinner /> : <Send size={18} aria-hidden />} Selesai</button>
        ) : (
          <button type="button" className="btn btn-primary" onClick={() => setIndex(index + 1)}>Berikutnya <ChevronRight size={18} aria-hidden /></button>
        )}
      </div>
    </div>
  );
}
