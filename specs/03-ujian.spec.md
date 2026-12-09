# Spec: Mesin Ujian dan Penilaian

> Status: Disetujui 2026-12-08
> Source PRD: PRD MVP: Try Out SKD CPNS v1.1 (FR-02, FR-03)
> Last updated: 2026-12-08

## Goal / Actors
Peserta mengerjakan 110 soal dalam 100 menit, waktu dihitung server, lalu melihat skor.

## Design Reference
Prototipe "Simulasi SKD CPNS": grid nomor, "Simpan dan Lanjutkan", "Lewati", konfirmasi selesai, halaman skor. Beda: pembahasan khusus Premium. Tampilan mengikuti mockup (spec 00); layar lebar menampilkan daftar nomor di samping (dijawab, ragu-ragu, belum). Tanda ragu-ragu tidak memengaruhi skor.

## Data Model
`ExamSession`: id, userId, status (in_progress/finished), startedAt, expiresAt, finishedAt?, finishReason? (submitted/expired), scoreTwk?, scoreTiu?, scoreTkp?, scoreTotal?, passed?. Satu sesi aktif per user (unique index parsial).
`ExamAnswer`: sessionId, number 1–110, questionId, optionOrder, selectedKey?, flagged (default false, tanda ragu-ragu), timeSpentSeconds, answeredAt?, score?. Unik (sessionId, number).

## API
| Method | Path | Sukses | Error |
|---|---|---|---|
| POST | /api/v1/exams | 201 sesi + soal | 402, 409 session_in_progress, 503 insufficient_questions |
| GET | /api/v1/exams | riwayat | |
| GET | /api/v1/exams/{id} | soal, jawaban, remainingSeconds | 404 |
| PUT | /api/v1/exams/{id}/answers/{number} `{selectedKey, flagged, timeSpentSeconds}` | answeredCount, remainingSeconds | 409 session_closed, 422 |
| POST | /api/v1/exams/{id}/finish | hasil | 404 |
| GET | /api/v1/exams/{id}/result | skor, ambang, passed | 409 |
| GET | /api/v1/exams/{id}/review | kunci, nilai opsi, pembahasan | 402, 409 |

Saat ujian berjalan hanya dikirim: number, subtest, topic, body, figureSvg, options `{key,text,svg}`.

## UI States
Memuat; soal; sisa waktu < 10 menit berwarna peringatan; gagal simpan (jawaban tetap terpilih, tombol coba lagi); konfirmasi selesai dengan jumlah belum dijawab; waktu habis → halaman hasil.

## Business Rules
1. Urutan TWK 1–30, TIU 31–65, TKP 66–110 sesuai kuota.
2. Soal paling jarang muncul pada user dipilih dulu; acak di antara yang setara; opsi diacak kecuali Perbandingan kuantitatif.
3. `expiresAt = startedAt + 100 menit`; toleransi simpan 5 detik.
4. Sesi kedaluwarsa ditutup saat diakses dan oleh cron tiap menit.
5. Skor = nilai opsi dipilih; lulus TWK ≥ 65, TIU ≥ 80, TKP ≥ 166.
6. Gratis: 1 sesi seumur akun. Premium: tanpa batas.
7. timeSpentSeconds dijumlahkan, maks 6000.

## Edge Cases
Mulai ganda → satu sesi; finish dua kali → hasil sama; dua perangkat → simpan terakhir berlaku; stok kurang → 503 tanpa memakai jatah gratis; Premium habis saat ujian → tetap bisa selesai.

## Acceptance Criteria
1. 110 soal unik dengan komposisi tepat.
2. Respons ujian berjalan tidak memuat nilai, pembahasan, atau rujukan.
3. Lewat 100 menit 5 detik → 409 dan sesi expired berskor.
4. Jawaban sempurna = 150/175/225 (550).
5. TKP 165 tidak lulus, 166 lulus (subtes lain pas ambang).
6. Gratis: sesi kedua dan review 402. Sesi orang lain 404.
7. Sesi bisa dilanjutkan di perangkat lain.
8. 200 peserta serentak: simpan jawaban P95 < 1 detik.

## Out of Scope
Ranking, jeda ujian.

## Dependencies
01, 02; `Entitlement` dari 04.

## Verification — 2026-12-08
| # | Kriteria | Hasil |
|---|---|---|
| 1 | 110 soal unik, komposisi tepat | Lulus (`tests/exam.test.ts`) |
| 2 | Tanpa nilai/pembahasan/rujukan saat ujian | Lulus |
| 3 | Lewat waktu → 409, expired berskor | Lulus |
| 4 | Jawaban sempurna 550 | Lulus |
| 5 | TKP 165/166 | Lulus |
| 6 | Batas gratis 402, sesi orang lain 404 | Lulus |
| 7 | Lanjut di perangkat lain | Lulus (muat ulang di browser; dua perangkat fisik belum dicoba) |
| 8 | 200 peserta serentak | Belum diuji beban |

Huruf opsi yang dikirim ke peserta adalah posisi tampil, bukan kunci asli. Cron: `npm run expire-exams` tiap menit. Uji Premium: `npm run grant-premium -- email`.
Tampilan belum dicocokkan rinci dengan mockup; halaman hasil belum memuat analisis (spec 05).
