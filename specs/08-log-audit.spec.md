# Spec: Log Audit Aktivitas Pengguna

> Status: Disetujui 2026-12-08 (bagian akun, login, dan admin sudah dibangun)
> Last updated: 2026-12-08

## Goal / Actors
Setiap aktivitas penting pengguna dapat ditelusuri: siapa, melakukan apa, kapan, dari mana, hasilnya. Dibaca admin saja.

## Data Model
`AuditLog` (hanya tambah; UPDATE dan DELETE ditolak trigger database, kecuali pembersihan retensi):

| Field | Isi |
|---|---|
| id | UUID |
| occurredAt | waktu server (UTC) |
| actorId | id pengguna; kosong untuk tamu/sistem. Tanpa foreign key agar log tetap ada bila akun dihapus |
| actorRole | participant, admin, guest, system |
| action | `domain.kejadian`, mis. `auth.login` |
| outcome | success, failure, denied |
| targetType, targetId | objek yang dikenai |
| ip | dari header Cloudflare |
| userAgent | maks 300 |
| requestId | untuk mengaitkan dengan log server |
| metadata | JSON kecil, hanya field yang diizinkan per aksi |

## Aktivitas yang dicatat
- Akun: daftar, kirim ulang verifikasi, email terverifikasi, login (berhasil/gagal, email atau Google), logout, minta reset, reset sandi, penautan Google, setuju syarat.
- Ujian dan drill: mulai, selesai, waktu habis.
- Pembayaran: buat pesanan, status berubah, webhook ditolak, Premium aktif.
- Konten: lapor soal, soal nonaktif otomatis.
- Admin: setiap aksi, termasuk membaca daftar transaksi dan log audit.
- Keamanan: akses ditolak (401/403) pada endpoint terlindung, kena rate limit.

Tidak dicatat: kunjungan halaman dan tiap klik jawaban (jawaban sudah tersimpan pada data ujian).

## API
GET /api/v1/admin/audit-logs (saringan: actorId, action, outcome, rentang tanggal; berhalaman). Tanpa endpoint ubah atau hapus.

## Business Rules
1. Tidak pernah mencatat sandi, token, cookie, kode OAuth, atau isi body mentah.
2. Email pada login gagal disimpan tersamar (`ha***@gmail.com`).
3. Kegagalan menulis log tidak menggagalkan aksi pengguna; kesalahannya masuk log server.
4. Retensi 12 bulan, lalu dihapus terjadwal.
5. Kebijakan privasi menyebut pencatatan ini dan masa simpannya.

## Edge Cases
IP tidak tersedia (lokal) → kosong. Pelaku belum dikenal → guest. Teks dari pengguna ditampilkan sebagai teks biasa.

## Acceptance Criteria
1. Daftar, verifikasi, login berhasil, login gagal, logout, dan reset sandi masing-masing menghasilkan satu baris yang benar.
2. Tidak ada sandi atau token di tabel setelah seluruh test.
3. UPDATE dan DELETE langsung pada tabel ditolak.
4. Non-admin mendapat 403.
5. Login tetap berhasil saat penulisan log gagal.

## Out of Scope
Ekspor ke SIEM, halaman grafik analitik.

## Dependencies
01; spec 03, 04, 06 menambahkan aksinya masing-masing saat dibangun.

## Verification — 2026-12-08
| # | Kriteria | Hasil |
|---|---|---|
| 1 | Aksi akun masing-masing satu baris | Lulus (test, termasuk login Google) |
| 2 | Tanpa sandi/token di log | Lulus |
| 3 | UPDATE/DELETE/TRUNCATE ditolak | Lulus |
| 4 | Non-admin ditolak | Lulus |
| 5 | Login tetap jalan saat log gagal | Lulus |

Belum: aksi ujian, drill, pembayaran, laporan soal (mengikuti modulnya); cron `npm run purge-audit` di server. Pemilik database masih bisa mematikan trigger; di produksi pisahkan akun migrasi dari akun aplikasi.

Pembaruan 2026-12-08: aksi ujian tercatat (`exam.start`, `exam.finish`, `exam.expired`) dan `admin.premium_granted`.
