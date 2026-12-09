"use client";
import { useCallback, useEffect, useState } from "react";

const MESSAGES: Record<string, string> = {
  already_premium: "Peserta sudah Premium.",
  already_verified: "Email sudah terverifikasi.",
  cannot_block_self: "Anda tidak bisa memblokir akun sendiri.",
  not_paid: "Hanya pesanan lunas yang bisa ditandai refund.",
  gateway_error: "Midtrans tidak bisa dihubungi. Coba lagi.",
  reason_required: "Alasan minimal 5 karakter.",
  not_found: "Data tidak ditemukan.",
  invalid_value: "Nilai tidak valid.",
  out_of_range: "Nilai di luar batas yang diizinkan.",
  end_in_past: "Tanggal akhir harus di masa depan.",
  effective_in_past: "Waktu berlaku sudah lewat.",
  effective_too_far: "Waktu berlaku paling jauh 365 hari dari sekarang.",
  conflict: "Sudah ada perubahan dengan waktu berlaku yang sama.",
  already_effective: "Perubahan ini sudah berlaku dan tidak bisa dibatalkan.",
  already_cancelled: "Perubahan ini sudah dibatalkan.",
};

export async function adminApi<T>(path: string, init?: { method: string; body: unknown }): Promise<T> {
  const res = await fetch(`/api/v1/admin/${path}`, init && { method: init.method, headers: { "content-type": "application/json" }, body: JSON.stringify(init.body) });
  const json = await res.json().catch(() => null);
  if (!json?.success) throw new Error(MESSAGES[json?.message] ?? "Permintaan gagal. Coba lagi.");
  return json.data as T;
}

/** Daftar berhalaman dengan pencarian dan saringan. */
export function useAdminList<T>(resource: string, initialFilter = "") {
  const [query, setQuery] = useState({ search: "", filter: initialFilter, page: 1 });
  const [data, setData] = useState<{ items: T[]; total: number } | null>(null);
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let live = true;
    const timer = setTimeout(async () => {
      try {
        const next = await adminApi<{ items: T[]; total: number }>(`${resource}?${new URLSearchParams({ ...query, page: String(query.page) })}`);
        if (live) { setData(next); setError(""); }
      } catch (e) {
        if (live) setError((e as Error).message);
      }
    }, 250);
    return () => { live = false; clearTimeout(timer); };
  }, [resource, query, version]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);
  return { query, setQuery, data, error, reload };
}
