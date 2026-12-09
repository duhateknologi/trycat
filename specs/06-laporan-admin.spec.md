# Spec: Lapor Soal dan Admin

> Status: Disetujui 2026-12-08
> Source PRD: PRD MVP: Try Out SKD CPNS v1.1 (FR-08, FR-09)
> Last updated: 2026-12-08

## Goal / Actors
Peserta melaporkan soal bermasalah; admin memeriksa laporan dan transaksi.

## Data Model
`QuestionReport`: userId, questionId, reason (kunci_salah, soal_tidak_jelas, salah_ketik, lainnya), note? maks 500, status (open/resolved/rejected). Unik (userId, questionId).

## API
POST /api/v1/questions/{id}/reports; GET dan PATCH /api/v1/admin/reports; GET /api/v1/admin/orders.

## UI States
Dialog lapor; terkirim; sudah pernah melapor; tabel admin dengan keadaan kosong.

## Business Rules
1. Hanya soal yang pernah diterima peserta yang bisa dilaporkan.
2. Tiga laporan open dari akun berbeda → soal `inactive` otomatis.
3. Admin hanya membaca transaksi.
4. Catatan ditampilkan sebagai teks biasa.

## Edge Cases
Laporan ganda 409; soal sudah nonaktif tetap menerima laporan; sesi berjalan tidak berubah.

## Acceptance Criteria
1. Laporan ketiga menonaktifkan soal.
2. Melaporkan soal yang tidak pernah diterima → 404.
3. Non-admin 403.

## Out of Scope
Refund, ubah data pengguna.

## Dependencies
02, 03, 04.
