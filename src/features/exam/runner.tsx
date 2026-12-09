"use client";

import { ChevronLeft, ChevronRight, Clock, Flag, LayoutGrid, Send, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { PageLoading, Spinner } from "@/features/ui/spinner";
import type { getExam } from "@/server/exam/service";
import { Figure } from "./figure";
import { NumberGrid } from "./number-grid";
import { AnswerOptions } from "./question";

type Exam = Awaited<ReturnType<typeof getExam>>;
type Save = "saved" | "saving" | "failed";
const timestamp = () => Date.now();

const clock = (s: number) =>
  [Math.floor(s / 3600), Math.floor((s % 3600) / 60), s % 60].map((n) => String(n).padStart(2, "0")).join(":");

export function ExamRunner({ id }: { id: string }) {
  const router = useRouter();
  const [exam, setExam] = useState<Exam | null>(null);
  const [index, setIndex] = useState(0);
  const [left, setLeft] = useState(0);
  const [save, setSave] = useState<Save>("saved");
  const [busy, setBusy] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const deadline = useRef(0);
  const shownAt = useRef(0);
  const pending = useRef(new Map<number, { selectedKey: string | null; flagged: boolean; timeSpentSeconds: number }>());
  const flushing = useRef<Promise<void> | null>(null);
  const grid = useRef<HTMLDialogElement>(null);
  const confirm = useRef<HTMLDialogElement>(null);
  const done = useRef(false);

  const toResult = useCallback(() => {
    done.current = true;
    router.replace(`/ujian/${id}/hasil`);
  }, [id, router]);

  const load = useCallback(async () => {
    setLoadError(false);
    const res = await fetch(`/api/v1/exams/${id}`).catch(() => null);
    if (!res?.ok) return setLoadError(true);
    const data: Exam = (await res.json()).data;
    if (data.status !== "in_progress") return toResult();
    deadline.current = Date.now() + data.remainingSeconds * 1000;
    shownAt.current = Date.now();
    setLeft(data.remainingSeconds);
    setExam(data);
  }, [id, toResult]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  /** Antrean simpan: jawaban terakhir per nomor menang, gagal akan dicoba lagi. */
  const flush = useCallback(() => {
    flushing.current ??= (async () => {
      while (pending.current.size) {
        setSave("saving");
        const [number, body] = pending.current.entries().next().value!;
        const res = await fetch(`/api/v1/exams/${id}/answers/${number}`, {
          method: "PUT",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(body),
        }).catch(() => null);
        if (res?.status === 409) return toResult();
        if (!res?.ok) return setSave("failed");
        if (pending.current.get(number) === body) pending.current.delete(number);
      }
      setSave("saved");
    })().finally(() => { flushing.current = null; });
    return flushing.current;
  }, [id, toResult]);

  const finish = useCallback(async () => {
    setBusy(true);
    await flush();
    const res = await fetch(`/api/v1/exams/${id}/finish`, { method: "POST" }).catch(() => null);
    if (res?.ok) return toResult();
    setBusy(false);
    setSave("failed");
  }, [flush, id, toResult]);

  useEffect(() => {
    if (!exam) return;
    const timer = setInterval(() => {
      const seconds = Math.max(0, Math.round((deadline.current - Date.now()) / 1000));
      setLeft(seconds);
      if (seconds === 0 && !done.current) {
        done.current = true;
        void finish();
      }
    }, 500);
    const retry = setInterval(() => { if (pending.current.size) void flush(); }, 4000);
    const warn = (e: BeforeUnloadEvent) => { if (pending.current.size) e.preventDefault(); };
    window.addEventListener("beforeunload", warn);
    return () => {
      clearInterval(timer);
      clearInterval(retry);
      window.removeEventListener("beforeunload", warn);
    };
  }, [exam, finish, flush]);

  if (loadError) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-3 p-6 text-center">
        <p className="text-muted">Soal gagal dimuat. Periksa koneksi Anda.</p>
        <button className="btn btn-primary" onClick={load}>Coba lagi</button>
      </div>
    );
  }
  if (!exam) return <PageLoading />;

  const q = exam.questions[index];
  const answered = exam.questions.filter((x) => x.selectedKey).length;

  function record(change: { selectedKey?: string | null; flagged?: boolean }) {
    const next = { ...q, ...change };
    const now = timestamp();
    const spent = Math.min(6000, Math.round((now - shownAt.current) / 1000));
    shownAt.current = now;
    setExam((e) => e && { ...e, questions: e.questions.map((x) => (x.number === q.number ? next : x)) });
    const waiting = pending.current.get(q.number)?.timeSpentSeconds ?? 0;
    pending.current.set(q.number, { selectedKey: next.selectedKey, flagged: next.flagged, timeSpentSeconds: waiting + spent });
    void flush();
  }

  function go(i: number) {
    shownAt.current = Date.now();
    setIndex(i);
    grid.current?.close();
    window.scrollTo(0, 0);
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-10 border-b border-line bg-white">
        <div className="flex items-center justify-between gap-3 px-4 py-3 lg:px-9">
          <div>
            <p className="font-bold">Soal {q.number} <span className="font-normal text-muted">/ {exam.questions.length}</span></p>
            <p className="text-xs text-muted">{q.subtest} · {q.topic}</p>
          </div>
          <div className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 font-bold tabular-nums ${left < 600 ? "bg-danger-100 text-danger" : "bg-navy-100 text-navy"}`}>
            <Clock size={16} aria-hidden />
            <span aria-label="Sisa waktu">{clock(left)}</span>
          </div>
        </div>
        <p role="status" className={`pb-1 text-center text-xs ${save === "failed" ? "text-danger" : "text-muted"}`}>
          {save === "saving" ? "Menyimpan…" : save === "failed" ? "Belum tersimpan, mencoba lagi…" : "Jawaban tersimpan"}
        </p>
      </header>

      <div className="flex w-full flex-1 items-start gap-6 px-4 py-5 lg:px-9">
        <main className="min-w-0 flex-1">
          <p className="whitespace-pre-line text-lg leading-relaxed">{q.body}</p>
          {q.figureSvg && <Figure svg={q.figureSvg} className="mt-4" />}
          <AnswerOptions options={q.options} selected={q.selectedKey} onSelect={(key) => record({ selectedKey: key })} />
        </main>
        <aside aria-label="Navigasi soal" className="card sticky top-24 hidden max-h-[calc(100dvh-11rem)] w-96 shrink-0 flex-col gap-3 p-4 lg:flex">
          <NumberGrid questions={exam.questions} index={index} onGo={go} className="grid-cols-8" />
          <button className="btn btn-primary shrink-0" onClick={() => confirm.current?.showModal()}><Send size={18} aria-hidden /> Selesaikan ujian</button>
        </aside>
      </div>

      <footer className="sticky bottom-0 border-t border-line bg-white">
        <div className="flex items-center justify-between gap-2 px-3 py-3 lg:px-9">
          <button className="btn btn-line !px-4" onClick={() => go(index - 1)} disabled={index === 0} aria-label="Soal sebelumnya"><ChevronLeft size={20} aria-hidden /></button>
          <button className={`btn !px-4 ${q.flagged ? "bg-gold-100 text-gold-700" : "btn-line"}`} aria-pressed={q.flagged} onClick={() => record({ flagged: !q.flagged })}>
            <Flag size={18} aria-hidden /> Ragu
          </button>
          <button className="btn btn-soft !px-4 lg:!hidden" onClick={() => grid.current?.showModal()}><LayoutGrid size={18} aria-hidden /> {answered}/{exam.questions.length}</button>
          {index < exam.questions.length - 1 ? (
            <button className="btn btn-primary !px-4" onClick={() => go(index + 1)} aria-label="Soal berikutnya"><ChevronRight size={20} aria-hidden /></button>
          ) : (
            <button className="btn btn-primary !px-4" onClick={() => confirm.current?.showModal()} aria-label="Selesai"><Send size={18} aria-hidden /></button>
          )}
        </div>
      </footer>

      <dialog ref={grid} className="legal-dialog" aria-label="Daftar nomor soal">
        <div className="flex max-h-[80dvh] flex-col gap-4 p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-bold">Daftar soal</h2>
            <button aria-label="Tutup" className="cursor-pointer" onClick={() => grid.current?.close()}><X size={20} aria-hidden /></button>
          </div>
          <NumberGrid questions={exam.questions} index={index} onGo={go} className="grid-cols-6 sm:grid-cols-8" />
          <button className="btn btn-primary" onClick={() => { grid.current?.close(); confirm.current?.showModal(); }}><Send size={18} aria-hidden /> Selesaikan ujian</button>
        </div>
      </dialog>

      <dialog ref={confirm} className="legal-dialog" aria-label="Konfirmasi selesai">
        <div className="flex flex-col gap-4 p-6">
          <h2 className="text-lg font-bold">Selesaikan ujian?</h2>
          <p className="text-muted">
            {answered} soal terjawab, {exam.questions.length - answered} belum dijawab, {exam.questions.filter((x) => x.flagged).length} ditandai ragu-ragu. Setelah selesai, jawaban tidak bisa diubah.
          </p>
          <button className="btn btn-primary" onClick={finish} disabled={busy}>{busy ? <Spinner /> : <Send size={18} aria-hidden />} Ya, selesaikan</button>
          <button className="btn btn-line" onClick={() => confirm.current?.close()} disabled={busy}>Kembali mengerjakan</button>
        </div>
      </dialog>
    </div>
  );
}
