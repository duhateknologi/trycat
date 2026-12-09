"use client";

import { useEffect, useState } from "react";
import { Figure } from "@/features/exam/figure";
import { Badge, ErrorNote } from "@/features/ui/feedback";
import { Spinner } from "@/features/ui/spinner";

type Detail = {
  code: string; subtest: string; topic: string; body: string; figureSvg: string | null;
  options: { key: string; text?: string; svg?: string; score: number }[];
  explanation: string | null; reference: string | null; status: "active" | "inactive"; createdAt: string;
};

const day = new Intl.DateTimeFormat("id-ID", { dateStyle: "long", timeZone: "Asia/Jakarta" });

export function QuestionDetail({ id }: { id: string }) {
  const [q, setQ] = useState<Detail | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let current = true;
    fetch(`/api/v1/admin/questions/${id}`)
      .then(async (res) => {
        const json = await res.json();
        if (!json.success) throw new Error(json.message);
        if (current) setQ(json.data);
      })
      .catch(() => { if (current) setFailed(true); });
    return () => { current = false; };
  }, [id]);

  if (failed) return <ErrorNote>Detail soal gagal dimuat.</ErrorNote>;
  if (!q) return <p className="flex gap-2 text-muted"><Spinner />Memuat…</p>;
  return (
    <>
      <div className="flex flex-wrap gap-2">
        <Badge>{q.subtest}</Badge>
        <Badge tone="gold">{q.topic}</Badge>
        <Badge tone={q.status === "active" ? "teal" : "danger"}>{q.status === "active" ? "Aktif" : "Nonaktif"}</Badge>
      </div>
      <p className="whitespace-pre-line leading-relaxed">{q.body}</p>
      {q.figureSvg && <Figure svg={q.figureSvg} />}
      <ul className="flex flex-col gap-2">
        {q.options.map((o) => (
          <li key={o.key} className={`flex items-center gap-3 rounded-xl border-[1.5px] p-3 ${o.score === 5 ? "border-teal bg-teal-100" : "border-line"}`}>
            <b className="uppercase">{o.key}</b>
            <span className="flex-1">{o.svg ? <Figure svg={o.svg} className="w-24" /> : o.text}</span>
            <span className="shrink-0 text-xs text-muted">{q.subtest === "TKP" ? `${o.score} poin` : o.score === 5 ? "Kunci" : ""}</span>
          </li>
        ))}
      </ul>
      {q.explanation && <div><h3 className="text-sm font-bold">Pembahasan</h3><p className="whitespace-pre-line text-sm">{q.explanation}</p></div>}
      {q.reference && <div><h3 className="text-sm font-bold">Rujukan</h3><p className="text-sm">{q.reference}</p></div>}
      <p className="break-all border-t border-line pt-3 text-xs text-muted">{q.code} · ditambahkan {day.format(new Date(q.createdAt))}</p>
    </>
  );
}
