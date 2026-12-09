# Spec: Pembayaran QRIS dan Premium

> Status: Disetujui 2026-12-08
> Source PRD: PRD MVP: Try Out SKD CPNS v1.1 (FR-04, §4)
> Last updated: 2026-12-08

## Goal / Actors
Peserta membayar Rp17.000 lewat QRIS (Midtrans Core API) dan Premium aktif otomatis. Aktor: peserta, Midtrans.

## Data Model
`Order`: id, orderId unik, userId, amount (17000), status (pending/paid/expired/failed), qrUrl, expiresAt, midtransTransactionId?, paidAt?.
`Entitlement`: userId, orderId unik, startsAt, endsAt (2027-08-17 23:59:59+07:00).

## API
| Method | Path | Isi |
|---|---|---|
| POST | /api/v1/orders | buat atau kembalikan order pending → QR; 409 already_premium; 410 sales_closed |
| GET | /api/v1/orders/{id} | status; 404 bukan milik sendiri |
| POST | /api/webhooks/midtrans | notifikasi; 403 tanda tangan salah |

## UI States
QR dengan hitung mundur; menunggu (cek status tiap 5 detik); berhasil; kedaluwarsa dengan tombol buat ulang; gagal menghubungi Midtrans dengan coba lagi.

## Business Rules
1. Harga dan nominal hanya dari server. Order berlaku 15 menit.
2. Verifikasi `SHA512(order_id + status_code + gross_amount + server_key)`.
3. Setelah tanda tangan valid, cek ulang lewat GET Status API; aktifkan hanya bila `settlement` dan nominal cocok.
4. Aktivasi idempoten (orderId unik pada Entitlement), dalam satu transaksi database.
5. Server key hanya di environment server.

## Edge Cases
Webhook ganda atau tidak berurutan (status paid tidak diturunkan oleh pending/expire); webhook tidak datang → pengecekan status juga bertanya ke Midtrans, plus cron untuk order pending; order tak dikenal → 200 dan dicatat; bayar dua order → dicatat untuk refund manual.

## Acceptance Criteria
1. Tanda tangan salah → 403 tanpa perubahan.
2. Webhook settlement dua kali → satu Entitlement.
3. Nominal tidak cocok → tidak aktif.
4. Klien tidak bisa mengubah harga.
5. Alur penuh lulus di Midtrans Sandbox.

## Out of Scope
Metode lain, refund otomatis, kupon, perpanjangan.

## Dependencies
Merchant Midtrans dengan QRIS aktif; 01-auth.

## Verification — 2026-12-08
| # | Kriteria | Hasil |
|---|---|---|
| 1 | Tanda tangan salah 403 | Lulus (`tests/payment.test.ts`) |
| 2 | Settlement dua kali, satu Premium | Lulus |
| 3 | Nominal tidak cocok tidak aktif | Lulus |
| 4 | Klien tidak bisa mengubah harga | Lulus (body tidak dibaca) |
| 5 | Alur penuh di Sandbox | Belum: perlu Server Key dan dijalankan pemilik. Test memakai Midtrans tiruan |

Beda dari rancangan: `Entitlement.source` berisi orderId dan `expiresAt` menggantikan endsAt. QR disajikan lewat `GET /api/v1/orders/{id}/qr`. Client Key tidak dipakai. Cron: `npm run check-orders` tiap 5 menit.
Belum: kebijakan refund; pemberitahuan pembayaran ganda hanya di log audit (`payment.duplicate`).
