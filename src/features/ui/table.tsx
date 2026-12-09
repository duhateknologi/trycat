import { ChevronLeft, ChevronRight } from "lucide-react";

export type Column<T> = { header: string; cell: (row: T) => React.ReactNode; className?: string };

/** Tabel generik; di layar sempit digeser menyamping. */
export function DataTable<T>({ caption, columns, rows, rowKey }: { caption: string; columns: Column<T>[]; rows: T[]; rowKey: (row: T) => string }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b-2 border-line text-xs uppercase tracking-wide text-muted">
            {columns.map((c) => <th key={c.header} scope="col" className={`px-3 py-2.5 font-semibold ${c.className ?? ""}`}>{c.header}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={rowKey(row)} className="border-b border-line align-middle hover:bg-page">
              {columns.map((c) => <td key={c.header} className={`px-3 py-2.5 ${c.className ?? ""}`}>{c.cell(row)}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Pagination({ page, pageSize, total, onPage }: { page: number; pageSize: number; total: number; onPage: (page: number) => void }) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
      <span className="text-muted">{total} data · halaman {page} dari {pages}</span>
      <span className="flex gap-2">
        <button type="button" className="btn btn-line" disabled={page <= 1} onClick={() => onPage(page - 1)}><ChevronLeft size={16} aria-hidden /> Sebelumnya</button>
        <button type="button" className="btn btn-line" disabled={page >= pages} onClick={() => onPage(page + 1)}>Berikutnya <ChevronRight size={16} aria-hidden /></button>
      </span>
    </div>
  );
}
