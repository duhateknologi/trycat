# Spec: Akun dan Autentikasi

> Status: Disetujui 2026-12-08
> Source PRD: PRD MVP: Try Out SKD CPNS v1.1 (FR-01)
> Last updated: 2026-12-08

## Goal / Actors
Tamu mendaftar dan masuk dengan email atau Google, serta mereset sandi. Aktor: tamu, peserta, admin.

## Data Model
Tabel bawaan Better Auth (`user`, `session`, `account`, `verification`). Tambahan pada `user`: `role` (`participant` default, `admin`; tidak bisa diisi dari klien), `termsAcceptedAt` (wajib). Nama 2–60, email maks 190 huruf kecil, sandi 8–128.

## API / Halaman
Better Auth di `/api/auth/*`. Halaman `/daftar`, `/masuk`, `/lupa-sandi`, `/reset-password`. `GET /api/v1/me` → `{user, premiumUntil}`.

## UI States
Tombol nonaktif saat mengirim; error per field; pesan login gagal yang generik; setelah kirim lupa sandi selalu tampil "Jika email terdaftar, tautan sudah dikirim". Setelah daftar (atau masuk sebelum verifikasi) tampil "Cek email Anda" dengan tombol kirim ulang. Layout mengikuti Design Reference pada spec 00.

## Business Rules
1. Sesi cookie `HttpOnly`, `Secure`, `SameSite=Lax`, berlaku 30 hari.
2. Token reset 60 menit, sekali pakai; reset mencabut semua sesi.
3. Daftar dengan email wajib verifikasi (tautan 24 jam) sebelum bisa masuk; klik tautan langsung membuat sesi. Kirim ulang dibatasi 3 per menit. Daftar ulang email terdaftar dijawab sama seperti sukses, tanpa email (anti-enumerasi). Turnstile di daftar dan lupa sandi. Email verifikasi dan reset berformat HTML dengan teks cadangan. Syarat dan privasi tampil sebagai popup (halaman tetap ada).
4. Google ditautkan ke akun email yang sama hanya jika email terverifikasi Google. Jika akun lama belum terverifikasi, sandi lamanya dihapus dan sesinya dicabut.
5. Admin dibuat lewat skrip `make-admin <email>`.
6. Persetujuan syarat wajib, termasuk pendaftar Google, sebelum bisa memulai ujian.

## Edge Cases
Email beda kapital sama; daftar ganda tidak membuat akun kedua; akun Google tanpa sandi mendapat pesan gagal yang sama; lupa sandi email tak dikenal tidak mengirim apa pun.

## Acceptance Criteria
1. Daftar valid membuat satu akun dan mengirim email verifikasi; sesi baru ada setelah tautan diklik.
2. Sandi salah dan email tak dikenal memberi respons identik.
3. `role` yang dikirim klien diabaikan.
4. Token reset tidak bisa dipakai dua kali.
5. Aturan 4 terbukti lewat test.
6. Rate limit: login 10/menit, daftar 5/menit, lupa sandi 3/menit per IP.

## Out of Scope
2FA peserta, hapus akun mandiri, ubah profil.

## Dependencies
SMTP, Google OAuth Client ID, kunci Turnstile.

## Verification — 2026-12-08
| # | Kriteria | Hasil | Bukti |
|---|---|---|---|
| 1 | Daftar + verifikasi email | Lulus | `tests/auth.test.ts`, uji browser |
| 2 | Sandi salah dan email tak dikenal identik | Lulus | test |
| 3 | `role` dari klien diabaikan | Lulus | test |
| 4 | Token reset sekali pakai | Lulus | test (termasuk sesi dicabut, berlaku ≤ 60 menit) |
| 5 | Aturan 4 (penautan Google) | Lulus | test; alur login Google penuh dengan server Google dipalsukan |
| 6 | Rate limit 10 / 5 / 3 per menit | Lulus | test |

12 test lulus. Belum diuji (butuh kredensial asli): login Google, pengiriman SMTP, Turnstile. Aturan 6 untuk mulai ujian diterapkan pada spec 03.
Desain: halaman akun mengikuti gaya mockup; dashboard masih tampilan sementara.
