# Spec: Arsitektur dan Konvensi

> Status: Disetujui 2026-12-08
> Source PRD: PRD MVP: Try Out SKD CPNS v1.1 (§7, §8)
> Last updated: 2026-12-08

Berlaku untuk semua spec lain.

## Stack
Next.js 16.5.x (App Router, TypeScript), Tailwind, Zod, React Hook Form, Prisma, PostgreSQL 16, Better Auth. Domain produksi `try-cat.web.id`. Update ke rilis keamanan Next.js 15 Desember 2026 sebelum lanjut.

## Struktur
```
src/app/(marketing)/   halaman publik (SSG)
src/app/(app)/         dashboard, ujian, hasil (dinamis, noindex)
src/app/(admin)/       admin
src/app/api/v1/        Route Handlers
src/features/<fitur>/  komponen, schema Zod, tipe
src/server/<fitur>/    service dan repository (import "server-only")
prisma/                schema, migrasi, seed
scripts/               generator TIU, impor, tugas cron
```
Alur: Route Handler → service → repository → Prisma. Komponen tidak memanggil Prisma. Server Component memanggil service langsung. Mutasi dari klien lewat Route Handler agar bisa dipakai aplikasi mobile kelak.

## Kontrak API
- Envelope `{success, message, data, errors}`; `message` berupa kode.
- 401 belum masuk, 402 perlu Premium, 403 bukan admin, 404 bukan milik sendiri, 409 konflik status, 422 validasi, 429 rate limit.
- Waktu ISO 8601 dengan offset.

## Skill `nextjs-modular-seo`
Dipakai untuk scaffold, halaman publik, SEO, dan header keamanan. Dua penyesuaian:
1. Skill mengandaikan backend terpisah; di sini lapisan server mengikuti bagian Struktur.
2. `middleware.ts` pada skill menjadi `proxy.ts` di Next.js 16.

## Design Reference
Mockup "Try CAT - Mockup MVP" (https://claude.ai/artifact/BC6N6SreXfKNTWC9BsjWiT), memakai design system "Duha Teknologi Berkah": Inter; navy #22587a, teal #368f78, emas #c4a56a; kartu radius 16–28 px; tombol pil; bayangan lembut. HP: navigasi bawah (Beranda, Try out, Analisis, Akun). Layar lebar: menu samping. Layar "Beranda" lama pada mockup digantikan landing page.

## Landing page (`/`)
Pembuka, cara kerja, fitur, contoh soal dan pembahasan, Gratis vs Premium, tanya jawab, ajakan penutup, footer. Tanpa testimoni atau angka pengguna karangan, tanpa janji kelulusan. Kebijakan pengembalian dana belum ditetapkan.

## Halaman publik
Beranda (landing), harga, syarat layanan, kebijakan privasi. Wajib menyebut soal latihan (bukan soal asli) dan bukan layanan resmi BKN. Mobile first mulai 360 px.

## Deployment
VPS Linux region Jakarta, Nginx, satu proses Node (`output: 'standalone'`, systemd, user non-root), PostgreSQL lokal. Build di GitHub Actions atau laptop. Migrasi `prisma migrate deploy` sebelum restart. Cloudflare di depan. Backup `pg_dump` harian ke luar server.

## Acceptance Criteria
1. `build`, `lint`, `typecheck`, dan test lulus di CI.
2. Modul `server/` tidak ikut bundel klien.
3. Aplikasi hidup kembali otomatis setelah server reboot.
4. Restore backup pernah diuji sekali sebelum rilis.

## Verification — 2026-12-08
- 1: `build`, `lint`, `typecheck`, test lulus di lingkungan pengembangan; CI (`.github/workflows/ci.yml`) belum pernah dijalankan.
- 2: nilai secret dan URL database tidak ditemukan di bundel klien.
- 3, 4: belum, menunggu VPS.
- Catatan: migrasi awal ditulis manual karena engine Prisma tidak bisa diunduh di lingkungan pengembangan. Periksa dengan `npx prisma migrate dev` (tidak boleh meminta migrasi baru).
