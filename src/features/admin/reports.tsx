"use client";
import { Check, Eye, X } from "lucide-react";
import { useState } from "react";
import { Badge } from "@/features/ui/feedback";
import { Modal } from "@/features/ui/modal";
import { ReasonDialog, type Pending } from "@/features/ui/reason-dialog";
import { REPORT_REASONS } from "@/features/exam/report-button";
import { adminApi, useAdminList } from "./api";
import { dateTime } from "./format";
import { ListCard } from "./list-card";
import { QuestionDetail } from "./question-detail";

type Row = { id: string; reason: string; note: string | null; status: string; createdAt: string; questionId: string; question: { code: string; status: string }; user: { email: string } };

export function ReportAdmin() {
  const list = useAdminList<Row>("reports", "open");
  const [pending, setPending] = useState<Pending | null>(null);
  const [detail, setDetail] = useState<string | null>(null);
  const ask = (r: Row, status: "resolved" | "rejected", title: string) =>
    setPending({ title: `${title}: ${r.question.code}`, hint: "Status soal tidak berubah otomatis. Aktifkan atau nonaktifkan di Bank soal.", run: async (reason) => {
      await adminApi(`reports/${r.id}`, { method: "PATCH", body: { status, reason } });
      list.reload();
    } });

  return (
    <>
      <ListCard<Row>
        list={list} caption="Laporan soal" rowKey={(r) => r.id}
        filters={[["open", "Belum ditangani"], ["resolved", "Selesai"], ["rejected", "Ditolak"]]}
        columns={[
          { header: "Soal", cell: (r) => <><span className="block font-mono text-xs">{r.question.code}</span>{r.question.status === "inactive" && <Badge tone="danger">Nonaktif</Badge>}</> },
          { header: "Alasan", cell: (r) => <><b className="block">{REPORT_REASONS[r.reason]}</b>{r.note && <span className="text-muted">{r.note}</span>}</> },
          { header: "Pelapor", cell: (r) => <><span className="block">{r.user.email}</span><span className="text-xs text-muted">{dateTime(r.createdAt)}</span></> },
          { header: "Aksi", cell: (r) => (
            <span className="flex gap-2">
              <button type="button" className="btn btn-line" aria-label="Lihat soal" onClick={() => setDetail(r.questionId)}><Eye size={16} aria-hidden /></button>
              {r.status === "open" && <>
                <button type="button" className="btn btn-soft" onClick={() => ask(r, "resolved", "Selesaikan laporan")}><Check size={16} aria-hidden />Selesai</button>
                <button type="button" className="btn btn-line" onClick={() => ask(r, "rejected", "Tolak laporan")}><X size={16} aria-hidden />Tolak</button>
              </>}
            </span>
          ) },
        ]}
      />
      <Modal open={!!detail} title="Detail soal" onClose={() => setDetail(null)}>{detail && <QuestionDetail key={detail} id={detail} />}</Modal>
      <ReasonDialog pending={pending} onClose={() => setPending(null)} />
    </>
  );
}
