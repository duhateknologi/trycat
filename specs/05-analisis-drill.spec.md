# Spec: Analisis, Drill, dan Pembahasan

> Status: Disetujui 2026-12-08
> Source PRD: PRD MVP: Try Out SKD CPNS v1.1 (FR-05–07)
> Last updated: 2026-12-08

## Goal / Actors
Peserta Premium melihat submateri terlemah dan melatihnya.

## Dashboard
Hitung mundur hari menuju SKD (tanggal dari env `SKD_DATE`, berlabel perkiraan; disembunyikan bila kosong atau sudah lewat), grafik skor try out selesai, riwayat. Tersedia juga untuk akun gratis.

## Data Model
`DrillSession`: userId, topic, startedAt, expiresAt (+10 menit), finishedAt?. `DrillAnswer`: sessionId, number 1–10, questionId, optionOrder, selectedKey?, score?.
`ReviewItem`: userId, questionId, correctStreak; unik (userId, questionId).

## API (Premium, selain itu 402)
GET /api/v1/analytics; POST /api/v1/drills `{topic}`; PUT /api/v1/drills/{id}/answers/{number}; POST /api/v1/drills/{id}/finish.

## UI States
Belum ada try out selesai (ajakan mulai); daftar submateri; tiga terlemah dengan tombol drill; drill berjalan; hasil drill dengan pembahasan; terkunci untuk gratis.

## Business Rules
1. Akurasi = nilai diperoleh / nilai maksimum, dari semua try out selesai; kosong dihitung 0.
2. Rata-rata waktu dari soal yang pernah dibuka.
3. Terlemah = tiga akurasi terendah; seri → waktu rata-rata lebih lama.
4. "Salah" = nilai di bawah 5 (termasuk TKP). Soal salah masuk ReviewItem, muncul lebih dulu pada drill, keluar setelah benar dua kali berturut-turut.
5. Drill 10 soal; sisanya diisi soal yang paling jarang muncul.
6. Pembahasan: TWK/TIU penjelasan; TKP nilai tiap pilihan.

## Edge Cases
Stok submateri < 10 → pakai yang ada; Premium habis → 402; soal nonaktif tidak dipakai drill baru.

## Acceptance Criteria
1. Angka analisis cocok dengan data uji hitungan manual.
2. Soal salah muncul di drill berikutnya dan hilang setelah dua kali benar.
3. Gratis mendapat 402 di semua endpoint.
4. Kunci drill tidak dikirim sebelum finish.

## Out of Scope
Rencana belajar harian (FR-10).

## Dependencies
03, 04.

## Verification (2026-12-08)
1. Angka analisis cocok hitungan manual: lulus (tests/drill.test.ts).
2. Soal salah muncul lagi dan keluar setelah dua kali benar: lulus (tes).
3. Gratis mendapat 402: diuji pada service analisis dan mulai drill; endpoint lain memakai pemeriksaan yang sama.
4. Kunci tidak dikirim sebelum finish: lulus (tes).

Total 38 tes, lint, typecheck, dan build lulus; alur dicek di browser pada lebar 390 dan 1440 px (lingkungan pengembangan, bukan komputer pengguna).

Catatan: daftar soal ulang terisi mulai dari try out yang selesai setelah fitur ini dipasang. Submateri berstok kurang dari 10 (TWK) memakai soal yang ada.
