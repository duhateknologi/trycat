"use client";
import { Inbox } from "lucide-react";
import { EmptyState, ErrorNote } from "@/features/ui/feedback";
import { Spinner } from "@/features/ui/spinner";
import { DataTable, Pagination, type Column } from "@/features/ui/table";
import type { useAdminList } from "./api";

type Props<T> = {
  list: ReturnType<typeof useAdminList<T>>;
  caption: string;
  columns: Column<T>[];
  rowKey: (row: T) => string;
  filters: [string, string][];
  searchLabel?: string;
};

/** Kartu daftar admin: pencarian, saringan, tabel, halaman, dan keadaan memuat/kosong/gagal. */
export function ListCard<T>({ list, caption, columns, rowKey, filters, searchLabel }: Props<T>) {
  const { query, setQuery, data, error } = list;
  return (
    <section className="card flex flex-col gap-3 p-4">
      <div className="flex flex-col gap-2 sm:flex-row">
        {searchLabel && <input type="search" autoFocus aria-label={searchLabel} placeholder={searchLabel} className="input flex-1" value={query.search} onChange={(e) => setQuery({ ...query, search: e.target.value, page: 1 })} />}
        <select aria-label="Saring" className="input sm:w-52" value={query.filter} onChange={(e) => setQuery({ ...query, filter: e.target.value, page: 1 })}>
          {filters.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </div>
      {error && <ErrorNote>{error}</ErrorNote>}
      {!data ? !error && <p role="status" className="flex items-center justify-center gap-2 py-8 text-muted"><Spinner />Memuat…</p>
        : data.items.length === 0 ? <EmptyState Icon={Inbox} title="Tidak ada data" />
        : <DataTable caption={caption} columns={columns} rows={data.items} rowKey={rowKey} />}
      {data && <Pagination page={query.page} pageSize={10} total={data.total} onPage={(page) => setQuery({ ...query, page })} />}
    </section>
  );
}
