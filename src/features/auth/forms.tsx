"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { twoFactorClient } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";
import { KeyRound, LogIn, Mail, MailCheck, Send, UserPlus } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useId, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { FcGoogle } from "react-icons/fc";
import type { z } from "zod";
import { LegalLink } from "@/features/legal/legal-link";
import { PasswordInput } from "@/features/ui/password-input";
import { Spinner } from "@/features/ui/spinner";
import { CodeForm } from "./two-factor";
import { suggestEmail } from "./email-typo";
import { forgotSchema, loginSchema, registerSchema, resetSchema } from "./schema";
import { Turnstile } from "./turnstile";

const client = createAuthClient({ plugins: [twoFactorClient()] });
const needsCaptcha = Boolean(process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY);

function message(error: { status?: number; code?: string }) {
  if (error.status === 429) return "Terlalu banyak percobaan. Coba lagi dalam satu menit.";
  if (error.code?.startsWith("USER_ALREADY_EXISTS")) return "Email sudah terdaftar. Silakan masuk.";
  return "Permintaan gagal. Coba lagi.";
}

function Field({ label, error, type, ...props }: { label: string; error?: string } & React.ComponentProps<"input">) {
  const id = useId();
  const Input = type === "password" ? PasswordInput : "input";
  return (
    <div className="flex flex-col gap-1.5 text-sm font-semibold">
      <label htmlFor={id}>{label}</label>
      <Input {...props} id={id} type={type} aria-invalid={Boolean(error)} className="input" />
      {error && <span className="text-[13px] font-normal text-danger">{error}</span>}
    </div>
  );
}

const Alert = ({ children }: { children: React.ReactNode }) => (
  <p role="alert" className="rounded-xl bg-danger-100 px-4 py-3 text-sm text-danger">{children}</p>
);

/** Tombol dengan spinner selama proses; nonaktif agar tidak terkirim dua kali. */
function SubmitButton({ busy, busyText, disabled, icon, children }: { busy: boolean; busyText: string; disabled?: boolean; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <button className="btn btn-primary" disabled={busy || disabled} aria-busy={busy}>
      {busy ? <Spinner /> : icon}
      {busy ? busyText : children}
    </button>
  );
}

function GoogleButton({ enabled, onError }: { enabled: boolean; onError: (m: string) => void }) {
  const [busy, setBusy] = useState(false);
  // Tombol "kembali" dari Google memulihkan halaman dari cache: matikan spinner.
  useEffect(() => {
    const reset = () => setBusy(false);
    window.addEventListener("pageshow", reset);
    return () => window.removeEventListener("pageshow", reset);
  }, []);
  if (!enabled) return null;
  return (
    <button
      type="button"
      className="btn btn-line"
      disabled={busy}
      aria-busy={busy}
      onClick={async () => {
        setBusy(true);
        const { error } = await client.signIn.social({ provider: "google", callbackURL: "/dashboard", errorCallbackURL: "/masuk" });
        if (error) { setBusy(false); onError("Login Google belum bisa digunakan. Coba lagi atau pakai email."); }
      }}
    >
      {busy ? <Spinner className="size-5" /> : <FcGoogle aria-hidden className="size-5" />}
      {busy ? "Menghubungkan ke Google…" : "Lanjutkan dengan Google"}
    </button>
  );
}

function CheckEmail({ email, title = "Cek email Anda", onChange }: { email: string; title?: string; onChange?: () => void }) {
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [wait, setWait] = useState(60);
  useEffect(() => {
    if (!wait) return;
    const timer = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);
  return (
    <div className="flex flex-col items-center gap-4 text-center">
      <span className="grid size-16 place-items-center rounded-full bg-teal-100 text-teal-600"><MailCheck aria-hidden className="size-8" /></span>
      <div role="status">
        <h2 className="text-lg font-semibold">{title}</h2>
        <p className="mt-1 text-muted">Tautan verifikasi dikirim ke <b className="break-all text-ink">{email}</b>. Akun baru bisa dipakai setelah email diverifikasi.</p>
      </div>
      <p className="text-sm text-muted">Belum masuk? Tunggu beberapa menit dan cek folder Spam atau Promosi. Akun yang tidak diverifikasi dalam 7 hari dihapus.</p>
      <button type="button" className="btn btn-soft w-full" disabled={busy || wait > 0} aria-busy={busy} onClick={async () => {
        setBusy(true);
        setStatus("");
        const { error } = await client.sendVerificationEmail({ email, callbackURL: "/dashboard" });
        setStatus(error ? message(error) : "Tautan baru sudah dikirim.");
        setBusy(false);
        setWait(60);
      }}>{busy ? <Spinner /> : <Send aria-hidden className="size-4" />}{wait ? `Kirim ulang (${wait} dtk)` : "Kirim ulang"}</button>
      {status && <p role="status" className="text-sm text-muted">{status}</p>}
      {onChange && <button type="button" className="link cursor-pointer text-sm" onClick={onChange}>Salah alamat? Daftar ulang</button>}
      <Link href="/masuk" className="link text-sm">Ke halaman masuk</Link>
    </div>
  );
}

export function RegisterForm({ google, nonce, referralCode = "" }: { google: boolean; nonce?: string; referralCode?: string }) {
  const [failure, setFailure] = useState("");
  const [sentTo, setSentTo] = useState("");
  const [token, setToken] = useState("");
  const [attempt, setAttempt] = useState(0);
  const { register, handleSubmit, control, setValue, formState: { errors, isSubmitting } } = useForm<z.input<typeof registerSchema>, unknown, z.output<typeof registerSchema>>({ resolver: zodResolver(registerSchema), defaultValues: { referralCode } });

  const submit = handleSubmit(async (values) => {
    setFailure("");
    const { error } = await client.signUp.email({ ...values, callbackURL: "/dashboard" }, { headers: { "x-captcha-response": token } });
    if (error) { setFailure(message(error)); setToken(""); setAttempt((n) => n + 1); return; }
    setSentTo(values.email);
  });

  const typed = useWatch({ control, name: "email" });
  const suggestion = errors.email ? null : suggestEmail(typed ?? "");
  if (sentTo) return <CheckEmail email={sentTo} onChange={() => setSentTo("")} />;
  return (
    <form onSubmit={submit} method="post" noValidate className="flex flex-col gap-4">
      {failure && <Alert>{failure}</Alert>}
      <Field label="Nama" autoComplete="name" error={errors.name?.message} {...register("name")} />
      <Field label="Email" type="email" autoComplete="email" error={errors.email?.message} {...register("email")} />
      {suggestion && <p role="status" className="-mt-2 text-sm text-muted">Maksud Anda <button type="button" className="link cursor-pointer font-semibold" onClick={() => setValue("email", suggestion, { shouldValidate: true })}>{suggestion}</button>?</p>}
      <Field label="Kata sandi" type="password" autoComplete="new-password" error={errors.password?.message} {...register("password")} />
      <Field label="Kode ajakan (opsional)" autoComplete="off" autoCapitalize="characters" error={errors.referralCode?.message} {...register("referralCode")} />
      <div className="flex items-start gap-3 text-sm">
        <input type="checkbox" aria-label="Setujui syarat layanan dan kebijakan privasi" className="mt-0.5 size-5 accent-navy" {...register("acceptTerms")} />
        <span>Saya menyetujui <LegalLink doc="syarat" className="link">syarat layanan</LegalLink> dan <LegalLink doc="privasi" className="link">kebijakan privasi</LegalLink>.</span>
      </div>
      {errors.acceptTerms && <span className="text-[13px] text-danger">{errors.acceptTerms.message}</span>}
      <Turnstile key={attempt} nonce={nonce} onToken={setToken} />
      <SubmitButton busy={isSubmitting} busyText="Memproses…" disabled={needsCaptcha && !token} icon={<UserPlus aria-hidden className="size-4" />}>Daftar gratis</SubmitButton>
      <GoogleButton enabled={google} onError={setFailure} />
      <p className="text-center text-sm text-muted">Sudah punya akun? <Link href="/masuk" className="link">Masuk</Link></p>
    </form>
  );
}

export function LoginForm({ google, oauthError, passwordReset, staleLink }: { google: boolean; oauthError?: string; passwordReset?: boolean; staleLink?: boolean }) {
  const router = useRouter();
  const [failure, setFailure] = useState(
    !oauthError ? "" : oauthError === "unable_to_create_session" ? "Akun ini tidak bisa masuk lewat Google. Pakai email dan kata sandi." : `Login Google gagal (kode: ${oauthError}).`,
  );
  const [challenge, setChallenge] = useState(false);
  const [unverified, setUnverified] = useState("");
  const [redirecting, setRedirecting] = useState(false);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(loginSchema) });

  const submit = handleSubmit(async (values) => {
    setFailure("");
    // Tanpa callbackURL: akun ber-TOTP harus tetap di halaman ini untuk memasukkan kode.
    const { data, error } = await client.signIn.email(values);
    if (error?.code === "EMAIL_NOT_VERIFIED") { setUnverified(values.email); return; }
    if (error?.code === "FAILED_TO_CREATE_SESSION") { setFailure("Akun ini tidak bisa masuk. Hubungi admin."); return; }
    if (error) { setFailure(error.status === 429 ? message(error) : "Email atau kata sandi salah."); return; }
    if ((data as { twoFactorRedirect?: boolean }).twoFactorRedirect) { setChallenge(true); return; }
    setRedirecting(true);
    router.replace("/dashboard");
  });

  if (challenge) return <CodeForm onBack={() => setChallenge(false)} />;
  if (unverified) return <CheckEmail email={unverified} title="Email belum diverifikasi" />;
  return (
    <form onSubmit={submit} method="post" noValidate className="flex flex-col gap-4">
      {passwordReset && !failure && <p role="status" className="rounded-xl bg-teal-100 px-4 py-3 text-sm text-teal-600">Kata sandi berhasil diganti. Silakan masuk dengan kata sandi baru.</p>}
      {staleLink && !failure && <Alert>Tautan verifikasi sudah tidak berlaku, mungkin karena akun didaftarkan ulang. Masuk dengan email dan sandi Anda untuk meminta tautan baru, atau daftar ulang.</Alert>}
      {failure && <Alert>{failure}</Alert>}
      <Field label="Email" type="email" autoComplete="email" error={errors.email?.message} {...register("email")} />
      <Field label="Kata sandi" type="password" autoComplete="current-password" error={errors.password?.message} {...register("password")} />
      <Link href="/lupa-sandi" className="link self-end text-sm">Lupa kata sandi?</Link>
      <SubmitButton busy={isSubmitting || redirecting} busyText="Memproses…" icon={<LogIn aria-hidden className="size-4" />}>Masuk</SubmitButton>
      <GoogleButton enabled={google} onError={setFailure} />
      <p className="text-center text-sm text-muted">Belum punya akun? <Link href="/daftar" className="link">Daftar gratis</Link></p>
    </form>
  );
}

/** Layar setelah minta reset: sebut alamatnya, apa yang harus dilakukan, dan jalan keluarnya. */
function ResetSent({ email, onResend, onChange }: { email: string; onResend: () => Promise<string>; onChange: () => void }) {
  const [wait, setWait] = useState(60);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  useEffect(() => {
    if (!wait) return;
    const timer = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  return (
    <div className="flex flex-col items-center gap-4 text-center">
      <span className="grid size-16 place-items-center rounded-full bg-teal-100 text-teal-600"><MailCheck aria-hidden className="size-8" /></span>
      <div role="status">
        <h2 className="text-lg font-semibold">Cek email Anda</h2>
        <p className="mt-1 text-muted">Jika <b className="break-all text-ink">{email}</b> terdaftar, kami mengirim tautan untuk membuat kata sandi baru.</p>
      </div>
      <ol className="w-full list-decimal rounded-2xl bg-page py-3 pl-9 pr-4 text-left text-sm text-muted">
        <li>Buka email dari Try CAT.</li>
        <li>Klik tombol di email. Tautan berlaku 1 jam.</li>
        <li>Buat kata sandi baru, lalu masuk.</li>
      </ol>
      <p className="text-sm text-muted">Belum masuk? Tunggu beberapa menit dan cek folder Spam atau Promosi.</p>
      <button type="button" className="btn btn-soft w-full" disabled={busy || wait > 0} aria-busy={busy} onClick={async () => {
        setBusy(true);
        setStatus(await onResend());
        setBusy(false);
        setWait(60);
      }}>{busy ? <Spinner /> : <Send aria-hidden className="size-4" />}{wait ? `Kirim ulang (${wait} dtk)` : "Kirim ulang"}</button>
      {status && <p role="status" className="text-sm text-muted">{status}</p>}
      <button type="button" className="link cursor-pointer text-sm" onClick={onChange}>Salah alamat? Ganti email</button>
      <Link href="/masuk" className="btn btn-line w-full"><LogIn aria-hidden className="size-4" />Kembali ke halaman masuk</Link>
    </div>
  );
}

export function ForgotForm({ nonce }: { nonce?: string }) {
  const [sent, setSent] = useState("");
  const [failure, setFailure] = useState("");
  const [token, setToken] = useState("");
  const [attempt, setAttempt] = useState(0);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(forgotSchema) });

  const request = (email: string) =>
    client.requestPasswordReset({ email, redirectTo: "/reset-password" }, { headers: { "x-captcha-response": token } });

  const submit = handleSubmit(async ({ email }) => {
    setFailure("");
    const { error } = await request(email);
    // Token captcha hanya sekali pakai.
    setToken("");
    setAttempt((n) => n + 1);
    if (error) return setFailure(message(error));
    setSent(email);
  });

  if (sent) {
    return (
      <ResetSent
        email={sent}
        onChange={() => setSent("")}
        onResend={async () => {
          // Dengan captcha, kirim ulang harus lewat formulir agar mendapat token baru.
          if (needsCaptcha) { setSent(""); return ""; }
          const { error } = await request(sent);
          return error ? message(error) : "Tautan baru sudah dikirim. Pakai email yang paling baru.";
        }}
      />
    );
  }
  return (
    <form onSubmit={submit} method="post" noValidate className="flex flex-col gap-4">
      {failure && <Alert>{failure}</Alert>}
      <Field label="Email" type="email" autoComplete="email" error={errors.email?.message} {...register("email")} />
      <Turnstile key={attempt} nonce={nonce} onToken={setToken} />
      <SubmitButton busy={isSubmitting} busyText="Mengirim…" disabled={needsCaptcha && !token} icon={<Mail aria-hidden className="size-4" />}>Kirim tautan</SubmitButton>
      <Link href="/masuk" className="link text-center text-sm">Kembali ke halaman masuk</Link>
    </form>
  );
}

export function ResetForm() {
  const router = useRouter();
  const token = useSearchParams().get("token");
  const [failure, setFailure] = useState("");
  const [redirecting, setRedirecting] = useState(false);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(resetSchema) });

  const submit = handleSubmit(async ({ password }) => {
    const { error } = await client.resetPassword({ newPassword: password, token: token! });
    if (error) { setFailure("Tautan tidak berlaku atau sudah dipakai."); return; }
    setRedirecting(true);
    router.replace("/masuk?reset=1");
  });

  if (!token) return <p>Tautan tidak berlaku. <Link href="/lupa-sandi" className="link">Minta tautan baru</Link></p>;
  return (
    <form onSubmit={submit} method="post" noValidate className="flex flex-col gap-4">
      {failure && <Alert>{failure}</Alert>}
      <Field label="Kata sandi baru" type="password" autoComplete="new-password" error={errors.password?.message} {...register("password")} />
      <SubmitButton busy={isSubmitting || redirecting} busyText="Menyimpan…" icon={<KeyRound aria-hidden className="size-4" />}>Simpan kata sandi</SubmitButton>
    </form>
  );
}
