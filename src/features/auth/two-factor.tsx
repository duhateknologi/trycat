"use client";
import { twoFactorClient } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";
import { ArrowLeft, Check, Copy, KeyRound, ShieldCheck, ShieldOff } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { renderSVG } from "uqr";
import { Badge, ErrorNote } from "@/features/ui/feedback";
import { PasswordInput } from "@/features/ui/password-input";
import { Spinner } from "@/features/ui/spinner";

const client = createAuthClient({ plugins: [twoFactorClient()] });

function message(error: { status?: number; code?: string }) {
  if (error.code === "ACCOUNT_TEMPORARILY_LOCKED") return "Terlalu banyak kode salah. Coba lagi dalam 15 menit.";
  if (error.status === 429) return "Terlalu cepat. Tunggu beberapa detik lalu coba lagi.";
  if (error.code === "INVALID_TWO_FACTOR_COOKIE" || error.code === "TOO_MANY_ATTEMPTS_REQUEST_NEW_CODE") return "Waktu verifikasi habis. Masuk ulang dari awal.";
  if (error.code === "INVALID_PASSWORD") return "Kata sandi salah.";
  if (error.code === "INVALID_BACKUP_CODE") return "Kode cadangan salah atau sudah dipakai.";
  return "Kode salah. Pastikan jam di ponsel diatur otomatis.";
}

function CodeInput({ backup, value, onChange }: { backup?: boolean; value: string; onChange: (v: string) => void }) {
  return (
    <label className="flex flex-col gap-1.5 text-sm font-semibold">
      {backup ? "Kode cadangan" : "Kode 6 digit dari Google Authenticator"}
      <input
        className="input text-center font-mono text-lg tracking-widest"
        value={value}
        autoFocus
        autoComplete="one-time-code"
        inputMode={backup ? "text" : "numeric"}
        maxLength={backup ? 20 : 6}
        onChange={(e) => onChange(backup ? e.target.value.trim() : e.target.value.replace(/\D/g, ""))}
      />
    </label>
  );
}

/** Langkah kedua setelah email dan kata sandi benar. */
export function CodeForm({ onBack }: { onBack: () => void }) {
  const router = useRouter();
  const [backup, setBackup] = useState(false);
  const [code, setCode] = useState("");
  const [failure, setFailure] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setFailure("");
    const { error } = backup ? await client.twoFactor.verifyBackupCode({ code }) : await client.twoFactor.verifyTotp({ code });
    if (error) { setFailure(message(error)); setCode(""); setBusy(false); return; }
    router.replace("/dashboard");
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <h2 className="flex items-center gap-2 text-lg font-semibold"><ShieldCheck aria-hidden className="size-5 text-teal" />Verifikasi dua langkah</h2>
      {failure && <ErrorNote>{failure}</ErrorNote>}
      <CodeInput key={String(backup)} backup={backup} value={code} onChange={setCode} />
      <button className="btn btn-primary" disabled={busy || code.length < 6} aria-busy={busy}>{busy ? <Spinner /> : <Check aria-hidden className="size-4" />}Verifikasi</button>
      <button type="button" className="link cursor-pointer text-sm" onClick={() => { setBackup(!backup); setCode(""); setFailure(""); }}>
        {backup ? "Pakai kode dari aplikasi" : "Ponsel tidak ada? Pakai kode cadangan"}
      </button>
      <button type="button" className="btn btn-line" onClick={onBack}><ArrowLeft aria-hidden className="size-4" />Kembali</button>
    </form>
  );
}

type Setup = { uri: string; codes: string[] };

/** Pengaturan di halaman Akun. Admin tidak bisa menonaktifkan. */
export function TwoFactorSettings({ enabled, hasPassword, admin }: { enabled: boolean; hasPassword: boolean; admin: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [setup, setSetup] = useState<Setup | null>(null);
  const [backup, setBackup] = useState<string[] | null>(null);
  const [failure, setFailure] = useState("");
  const [busy, setBusy] = useState(false);

  const close = () => { setOpen(false); setPassword(""); setCode(""); setSetup(null); setFailure(""); };

  async function run(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setFailure("");
    if (setup) {
      const { error } = await client.twoFactor.verifyTotp({ code });
      if (error) setFailure(message(error));
      else { setBackup(setup.codes); close(); router.refresh(); }
    } else if (enabled) {
      const { error } = await client.twoFactor.disable({ password });
      if (error) setFailure(message(error));
      else { close(); setBackup(null); router.refresh(); }
    } else {
      const { data, error } = await client.twoFactor.enable({ password });
      const d = data as { totpURI?: string; backupCodes?: string[] } | null;
      if (error || !d?.totpURI) setFailure(error ? message(error) : "Gagal menyiapkan. Coba lagi.");
      else setSetup({ uri: d.totpURI, codes: d.backupCodes ?? [] });
    }
    setBusy(false);
  }

  const secret = setup ? new URL(setup.uri).searchParams.get("secret") : null;

  return (
    <section className="card flex flex-col gap-3 p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 font-bold"><ShieldCheck aria-hidden className="size-5 text-teal" />Verifikasi dua langkah</h2>
        <Badge tone={enabled ? "teal" : "gold"}>{enabled ? "Aktif" : "Nonaktif"}</Badge>
      </div>
      <p className="text-sm text-muted">Setelah kata sandi, Anda memasukkan kode dari Google Authenticator. Saat aktif, masuk lewat Google tidak tersedia.</p>

      {backup && (
        <div role="status" className="flex flex-col gap-3 rounded-2xl bg-gold-100 p-4 text-sm">
          <b>Simpan kode cadangan ini sekarang. Tidak akan ditampilkan lagi.</b>
          <ul className="grid grid-cols-2 gap-1 font-mono">{backup.map((c) => <li key={c}>{c}</li>)}</ul>
          <span className="flex flex-wrap gap-2">
            <button type="button" className="btn btn-line" onClick={() => navigator.clipboard.writeText(backup.join("\n"))}><Copy aria-hidden className="size-4" />Salin</button>
            <button type="button" className="btn btn-primary" onClick={() => setBackup(null)}><Check aria-hidden className="size-4" />Sudah saya simpan</button>
          </span>
        </div>
      )}

      {!hasPassword ? (
        <p className="text-sm">Akun Anda belum punya kata sandi. <Link href="/lupa-sandi" className="link">Buat kata sandi</Link> dulu.</p>
      ) : !open ? (
        enabled && admin ? <p className="text-sm text-muted">Wajib untuk admin.</p> : (
          <button type="button" className={`btn self-start ${enabled ? "btn-line" : "btn-primary"}`} onClick={() => setOpen(true)}>
            {enabled ? <ShieldOff aria-hidden className="size-4" /> : <ShieldCheck aria-hidden className="size-4" />}{enabled ? "Nonaktifkan" : "Aktifkan"}
          </button>
        )
      ) : (
        <form onSubmit={run} className="flex max-w-sm flex-col gap-3">
          {failure && <ErrorNote>{failure}</ErrorNote>}
          {setup ? (
            <>
              <p className="text-sm">1. Buka Google Authenticator, tekan +, lalu pindai kode QR ini.</p>
              {/* SVG dibuat di peramban dari URI TOTP; rahasia tidak dikirim ke layanan lain. */}
              <div role="img" aria-label="Kode QR verifikasi dua langkah" className="w-48 self-center [&>svg]:h-auto [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: renderSVG(setup.uri) }} />
              <p className="break-all text-xs text-muted">Tidak bisa memindai? Masukkan kunci ini: <b className="font-mono text-ink">{secret}</b></p>
              <p className="text-sm">2. Masukkan kode yang muncul.</p>
              <CodeInput value={code} onChange={setCode} />
            </>
          ) : (
            <div className="flex flex-col gap-1.5 text-sm font-semibold">
              <label htmlFor="confirm-password">Konfirmasi kata sandi</label>
              <PasswordInput id="confirm-password" autoFocus autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
            </div>
          )}
          <span className="flex gap-2">
            <button className="btn btn-primary" disabled={busy || (setup ? code.length < 6 : !password)} aria-busy={busy}>{busy ? <Spinner /> : <KeyRound aria-hidden className="size-4" />}{setup ? "Verifikasi" : "Lanjutkan"}</button>
            <button type="button" className="btn btn-line" onClick={close}>Batal</button>
          </span>
        </form>
      )}
    </section>
  );
}
