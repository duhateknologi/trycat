"use client";
import { CalendarClock, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { formatDay, formatDayTime, formatRupiah } from "@/features/settings/format";
import { SectionCard } from "@/features/ui/card";
import { ErrorNote } from "@/features/ui/feedback";
import { ReasonDialog, type Pending } from "@/features/ui/reason-dialog";
import { DataTable } from "@/features/ui/table";
import { adminApi } from "./api";

type Key = "price" | "premium_end" | "free_tryouts";
type Scheduled = { id: string; value: string; effectiveFrom: string; reason: string };
type Overview = {
  settings: { key: Key; value: string; since: string | null; scheduled: Scheduled[] }[];
  history: { id: string; key: Key; value: string; effectiveFrom: string; createdAt: string; reason: string; cancelled: boolean }[];
};

const META: Record<Key, { title: string; hint: string; show: (v: string) => string; input: "number" | "date"; attrs: Record<string, string | number> }> = {
  price: { title: "Harga Premium", hint: "Rp1.000 sampai Rp500.000. Pesanan yang sudah dibuat tidak berubah.", show: (v) => formatRupiah(Number(v)), input: "number", attrs: { min: 1000, max: 500000, step: 1 } },
  premium_end: { title: "Tanggal akhir Premium", hint: "Berlaku sampai 23.59 WIB hari itu, paling jauh 31 Des 2028. Hanya untuk Premium yang diberikan sesudahnya; yang sudah aktif tidak berubah.", show: (v) => formatDay(v), input: "date", attrs: {} },
  free_tryouts: { title: "Try out gratis per akun", hint: "0 sampai 10, di luar bonus ajak teman. Akun yang sudah memakai lebih banyak mendapat sisa 0.", show: (v) => `${v} try out`, input: "number", attrs: { min: 0, max: 10, step: 1 } },
};

const label = (key: Key, value: string) => META[key].show(value);

function Card({ item, onAsk }: { item: Overview["settings"][number]; onAsk: (p: Pending) => void }) {
  const meta = META[item.key];
  const [value, setValue] = useState("");
  const [when, setWhen] = useState("");
  const [later, setLater] = useState(false);
  const [error, setError] = useState("");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!value) return setError("Isi nilai baru.");
    if (later && !when) return setError("Pilih tanggal dan jam berlaku.");
    // Input datetime-local tanpa zona: dianggap WIB.
    const effectiveFrom = later ? new Date(`${when}:00+07:00`).toISOString() : undefined;
    const to = item.key === "premium_end" ? `${value}T23:59:59+07:00` : value;
    onAsk({
      title: `Ubah ${meta.title.toLowerCase()}`,
      hint: `${label(item.key, item.value)} menjadi ${label(item.key, to)}, berlaku ${effectiveFrom ? formatDayTime(effectiveFrom) + " WIB" : "sekarang"}.`,
      run: async (reason) => {
        await adminApi("settings", { method: "POST", body: { key: item.key, value, effectiveFrom, reason } });
        setValue(""); setWhen(""); setLater(false);
      },
    });
  };

  return (
    <SectionCard title={meta.title}>
      <p className="text-3xl font-bold text-navy">{label(item.key, item.value)}</p>
      <p className="text-xs text-muted">{item.since ? `Berlaku sejak ${formatDayTime(item.since)}` : "Nilai bawaan (belum pernah diubah)"}</p>
      {item.scheduled.length > 0 && (
        <ul className="flex flex-col gap-2" aria-label="Perubahan terjadwal">
          {item.scheduled.map((s) => (
            <li key={s.id} className="flex items-center justify-between gap-3 rounded-xl bg-gold-100 px-3 py-2 text-sm">
              <span className="flex items-center gap-2"><CalendarClock size={16} aria-hidden />{label(item.key, s.value)} mulai {formatDayTime(s.effectiveFrom)}</span>
              <button type="button" className="btn btn-line" aria-label={`Batalkan perubahan ${label(item.key, s.value)}`}
                onClick={() => onAsk({ title: "Batalkan perubahan terjadwal", hint: `${label(item.key, s.value)} yang dijadwalkan ${formatDayTime(s.effectiveFrom)} tidak jadi berlaku.`, run: async (reason) => { await adminApi(`settings/${s.id}`, { method: "DELETE", body: { reason } }); } })}>
                <Trash2 size={16} aria-hidden />Batal
              </button>
            </li>
          ))}
        </ul>
      )}
      <form className="flex flex-col gap-3 border-t border-line pt-3" onSubmit={submit}>
        <label className="flex flex-col gap-1.5 text-sm font-semibold">
          Nilai baru
          <input className="input" type={meta.input} value={value} onChange={(e) => setValue(e.target.value)} {...meta.attrs} />
        </label>
        <p className="text-xs text-muted">{meta.hint}</p>
        <fieldset className="flex flex-wrap gap-4 text-sm">
          <legend className="sr-only">Waktu berlaku</legend>
          <label className="flex items-center gap-2"><input type="radio" checked={!later} onChange={() => setLater(false)} />Sekarang</label>
          <label className="flex items-center gap-2"><input type="radio" checked={later} onChange={() => setLater(true)} />Jadwalkan</label>
        </fieldset>
        {later && (
          <label className="flex flex-col gap-1.5 text-sm font-semibold">
            Berlaku mulai (WIB)
            <input className="input" type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} />
          </label>
        )}
        {error && <ErrorNote>{error}</ErrorNote>}
        <button className="btn btn-primary self-start">Simpan perubahan</button>
      </form>
    </SectionCard>
  );
}

export function SettingsAdmin() {
  const [data, setData] = useState<Overview | null>(null);
  const [error, setError] = useState("");
  const [pending, setPending] = useState<Pending | null>(null);

  const [version, setVersion] = useState(0);
  useEffect(() => {
    let live = true;
    adminApi<Overview>("settings")
      .then((next) => { if (live) { setData(next); setError(""); } })
      .catch((e: Error) => { if (live) setError(e.message); });
    return () => { live = false; };
  }, [version]);
  const reload = useCallback(() => setVersion((v) => v + 1), []);

  const ask = (p: Pending) => setPending({ ...p, run: async (reason) => { await p.run(reason); reload(); } });

  if (error) return <ErrorNote>{error}</ErrorNote>;
  if (!data) return <p className="text-muted" role="status">Memuat…</p>;
  return (
    <>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        {data.settings.map((s) => <Card key={s.key} item={s} onAsk={ask} />)}
      </div>
      <SectionCard title="Riwayat perubahan">
        <DataTable
          caption="Riwayat perubahan pengaturan" rows={data.history} rowKey={(r) => r.id}
          columns={[
            { header: "Pengaturan", cell: (r) => META[r.key].title },
            { header: "Nilai", cell: (r) => label(r.key, r.value) },
            { header: "Berlaku", cell: (r) => <span className="whitespace-nowrap">{formatDayTime(r.effectiveFrom)}</span> },
            { header: "Status", cell: (r) => (r.cancelled ? "Dibatalkan" : new Date(r.effectiveFrom) > new Date() ? "Terjadwal" : "Berlaku/pernah berlaku") },
            { header: "Alasan", cell: (r) => r.reason },
          ]}
        />
      </SectionCard>
      <ReasonDialog pending={pending} onClose={() => setPending(null)} />
    </>
  );
}
