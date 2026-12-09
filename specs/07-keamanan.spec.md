# Spec: Keamanan

> Status: Disetujui 2026-12-08
> Source PRD: PRD MVP: Try Out SKD CPNS v1.1 (§7)
> Last updated: 2026-12-08

## Goal
Memenuhi OWASP ASVS 5.0 Level 2 untuk kontrol yang relevan. Ini pemeriksaan mandiri, bukan sertifikasi.

## Kontrol
- Otorisasi diperiksa di setiap handler dan service; `proxy.ts` tidak menjadi satu-satunya penjaga. Query selalu dibatasi userId dari sesi.
- Validasi Zod pada semua input; batas ukuran body; tanpa SQL mentah berbasis string.
- Header: CSP berbasis nonce di area aplikasi, HSTS, X-Content-Type-Options, Referrer-Policy, frame-ancestors 'none'.
- CSRF: cek Origin pada mutasi bersesi.
- Rate limit per IP dan akun; IP klien hanya dipercaya dari Cloudflare; Turnstile.
- Secret hanya di environment; tidak ada di repo atau bundel klien.
- Log: gagal login, webhook ditolak, aksi admin; tanpa sandi, token, atau data pribadi berlebih.
- Dependensi: lockfile, audit di CI, pantau advisori Next.js dan React.
- Server: SSH hanya key, firewall (80/443 dari Cloudflare, SSH terbatas), aplikasi non-root, PostgreSQL hanya localhost, update OS otomatis.
- Admin: sandi panjang dan akses `/admin` dibatasi Cloudflare Access.

## Respons Insiden
Tahan (Cloudflare, blokir) → amankan (matikan fitur, ganti secret, cabut sesi) → periksa log → bangun ulang dan restore → bila data pribadi bocor, beri tahu tertulis dalam 3 × 24 jam (UU PDP).

## Acceptance Criteria
1. Test otomatis akses silang antar-akun lulus untuk semua endpoint ber-id.
2. Tidak ada temuan high/critical dari audit dependensi saat rilis.
3. Header terpasang dan diverifikasi di produksi.
4. Pencarian secret pada repo dan bundel klien bersih.
5. Port PostgreSQL tidak terjangkau dari luar.
6. Checklist ASVS Level 2 diisi dengan status per butir.

## Out of Scope
Penetration test pihak ketiga, ASVS Level 3.
