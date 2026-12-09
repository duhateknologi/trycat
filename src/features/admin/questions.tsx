"use client";
import { ChartColumn, CircleCheck, CircleOff, Database, Eye, Plus, Upload } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Modal } from "@/features/ui/modal";
import { Badge, EmptyState, ErrorNote } from "@/features/ui/feedback";
import { Spinner } from "@/features/ui/spinner";
import { DataTable, Pagination } from "@/features/ui/table";
import { QuestionDetail } from "./question-detail";

type Question = { id: string; code: string; subtest: string; topic: string; body: string; status: "active" | "inactive" };
type Stock = { subtest: string; topic: string; quota: number; active: number };
type Result = { created: number; skipped: number; dryRun: boolean; failed: { row: number; code: string; reason: string }[] };

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`/api/v1/admin/questions${path}`, init);
  const json = await res.json();
  if (!json.success) throw new Error(typeof json.errors === "string" ? json.errors : json.message);
  return json.data as T;
}

export function QuestionAdmin() {
  const [filter, setFilter] = useState({ subtest: "", status: "", search: "", page: 1, pageSize: 10 });
  const [detail, setDetail] = useState<string | null>(null);
  const [dialog, setDialog] = useState<"import" | "stock" | null>(null);
  const [list, setList] = useState<{ items: Question[]; total: number } | null>(null);
  const [stock, setStock] = useState<Stock[]>([]);
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [version, setVersion] = useState(0);

  const load = useCallback(async () => {
    const query = new URLSearchParams(Object.entries(filter).filter(([, v]) => v).map(([k, v]) => [k, String(v)]));
    try {
      const [items, counts] = await Promise.all([api<{ items: Question[]; total: number }>(`?${query}`), api<Stock[]>("/stock")]);
      setList(items);
      setStock(counts);
    } catch (e) {
      setError(`Gagal memuat: ${(e as Error).message}`);
    }
  }, [filter]);

  useEffect(() => {
    const timer = setTimeout(load, 250);
    return () => clearTimeout(timer);
  }, [load, version]);

  async function upload(form: HTMLFormElement, dryRun: boolean) {
    const data = new FormData(form);
    data.set("dryRun", String(dryRun));
    setBusy(dryRun ? "check" : "import");
    setError("");
    setResult(null);
    try {
      setResult(await api<Result>("/import", { method: "POST", body: data }));
      setVersion((v) => v + 1);
    } catch (e) {
      setError(`Impor gagal: ${(e as Error).message}`);
    }
    setBusy("");
  }

  async function toggle(q: Question) {
    setBusy(q.id);
    try {
      await api(`/${q.id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ status: q.status === "active" ? "inactive" : "active" }) });
      setVersion((v) => v + 1);
    } catch (e) {
      setError((e as Error).message);
    }
    setBusy("");
  }

  const short = stock.filter((s) => s.active < s.quota).length;
  function open(name: "import" | "stock") {
    setResult(null);
    setError("");
    setDialog(name);
  }

  const set = (patch: Partial<typeof filter>) => setFilter((f) => ({ ...f, page: 1, ...patch }));

  return (
    <div className="flex flex-col gap-5">
      {error && !dialog && <ErrorNote>{error}</ErrorNote>}

      <section className="card flex flex-col gap-3 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm text-muted">{list ? `${list.total} soal` : "Memuat…"}</p>
          <div className="flex gap-2">
            <button type="button" className={`btn !min-h-11 !px-4 text-sm ${short ? "bg-danger-100 text-danger" : "btn-line"}`} onClick={() => open("stock")}>
              <ChartColumn aria-hidden className="size-4" />Stok soal{short > 0 && ` · ${short} kurang`}
            </button>
            <button type="button" className="btn btn-primary !size-11 !min-h-11 !p-0" title="Impor soal" aria-label="Impor soal" onClick={() => open("import")}>
              <Plus aria-hidden className="size-5" />
            </button>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <input type="search" aria-label="Cari" placeholder="Cari kode atau teks soal" autoFocus className="input min-w-48 flex-1" value={filter.search} onChange={(e) => set({ search: e.target.value })} />
          <select aria-label="Subtes" className="input !w-auto" value={filter.subtest} onChange={(e) => set({ subtest: e.target.value })}>
            <option value="">Semua subtes</option><option>TWK</option><option>TIU</option><option>TKP</option>
          </select>
          <select aria-label="Status" className="input !w-auto" value={filter.status} onChange={(e) => set({ status: e.target.value })}>
            <option value="">Semua status</option><option value="active">Aktif</option><option value="inactive">Nonaktif</option>
          </select>
          <select aria-label="Jumlah per halaman" className="input !w-auto" value={filter.pageSize} onChange={(e) => set({ pageSize: Number(e.target.value) })}>
            {[10, 25, 50].map((n) => <option key={n} value={n}>{n} per halaman</option>)}
          </select>
        </div>
        {!list ? <p className="flex gap-2 text-muted"><Spinner />Memuat…</p> : !list.items.length ? <EmptyState Icon={Database} title="Tidak ada soal yang cocok" /> : (
          <DataTable caption="Daftar soal" rows={list.items} rowKey={(q) => q.id} columns={[
            { header: "Kode", cell: (q) => <span className="block max-w-36 truncate text-xs text-muted" title={q.code}>{q.code}</span> },
            { header: "Subtes", cell: (q) => <Badge>{q.subtest}</Badge> },
            { header: "Submateri", cell: (q) => q.topic },
            { header: "Soal", cell: (q) => <p className="line-clamp-2 min-w-64" title={q.body}>{q.body}</p>, className: "w-full" },
            { header: "Status", cell: (q) => <Badge tone={q.status === "active" ? "teal" : "gold"}>{q.status === "active" ? "Aktif" : "Nonaktif"}</Badge> },
            { header: "Aksi", cell: (q) => {
              const label = q.status === "active" ? "Nonaktifkan" : "Aktifkan";
              return (
                <span className="flex gap-1.5">
                  <button type="button" className="btn btn-soft !min-h-10 !px-3" title="Lihat detail" aria-label={`Lihat detail ${q.code}`} onClick={() => setDetail(q.id)}>
                    <Eye aria-hidden className="size-4" />
                  </button>
                  <button type="button" className="btn btn-line !min-h-10 !px-3" title={label} aria-label={`${label} ${q.code}`} disabled={Boolean(busy)} onClick={() => toggle(q)}>
                    {busy === q.id ? <Spinner /> : q.status === "active" ? <CircleOff aria-hidden className="size-4" /> : <CircleCheck aria-hidden className="size-4" />}
                  </button>
                </span>
              );
            } },
          ]} />
        )}
        {list && <Pagination page={filter.page} pageSize={filter.pageSize} total={list.total} onPage={(page) => set({ page })} />}
      </section>

      <Modal open={dialog === "import"} title="Impor soal" onClose={() => setDialog(null)}>
        {dialog === "import" && (
          <form className="flex flex-col gap-3" onSubmit={(e) => { e.preventDefault(); upload(e.currentTarget, false); }}>
            <label className="flex flex-col gap-2 text-sm font-semibold">File soal (.json atau .csv, maks 5 MB)
              <input type="file" name="file" accept=".json,.csv" required className="input py-2" />
            </label>
            <div className="flex flex-wrap gap-2">
              <button type="button" className="btn btn-soft" disabled={Boolean(busy)} onClick={(e) => { const form = e.currentTarget.form!; if (form.reportValidity()) upload(form, true); }}>
                {busy === "check" ? <Spinner /> : <CircleCheck aria-hidden className="size-4" />}Periksa dulu
              </button>
              <button className="btn btn-primary" disabled={Boolean(busy)}>{busy === "import" ? <Spinner /> : <Upload aria-hidden className="size-4" />}Impor</button>
            </div>
            {error && <ErrorNote>{error}</ErrorNote>}
            {result && (
              <div role="status" className="text-sm">
                <p className="font-semibold">{result.dryRun ? "Hasil pemeriksaan (belum disimpan)" : "Hasil impor"}: {result.created} baru, {result.skipped} dilewati, {result.failed.length} gagal.</p>
                <ul className="max-h-48 overflow-y-auto text-danger">{result.failed.map((f) => <li key={f.row}>Baris {f.row} {f.code}: {f.reason}</li>)}</ul>
              </div>
            )}
          </form>
        )}
      </Modal>

      <Modal open={dialog === "stock"} title="Stok soal per submateri" onClose={() => setDialog(null)}>
        <p className="text-sm text-muted">Setiap try out mengambil soal sebanyak kuota dari tiap submateri. Bila soal aktif kurang dari kuota, peserta tidak bisa memulai try out.</p>
        <DataTable caption="Stok per submateri" rows={stock} rowKey={(s) => s.subtest + s.topic} columns={[
          { header: "Subtes", cell: (s) => s.subtest },
          { header: "Submateri", cell: (s) => s.topic },
          { header: "Aktif", cell: (s) => s.active, className: "tabular-nums" },
          { header: "Kuota per try out", cell: (s) => s.quota, className: "tabular-nums" },
          { header: "Keterangan", cell: (s) => <Badge tone={s.active < s.quota ? "danger" : "teal"}>{s.active < s.quota ? "Kurang" : "Cukup"}</Badge> },
        ]} />
      </Modal>

      <Modal open={!!detail} title="Detail soal" onClose={() => setDetail(null)}>
        {detail && <QuestionDetail key={detail} id={detail} />}
      </Modal>
    </div>
  );
}
