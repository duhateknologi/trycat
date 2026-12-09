# Spec: Bank Soal dan Impor

> Status: Disetujui 2026-12-08
> Source PRD: PRD MVP: Try Out SKD CPNS v1.1 (FR-09, §6)
> Last updated: 2026-12-08

## Goal / Actors
Admin mengimpor soal dan mengaktifkan atau menonaktifkannya.

## Data Model `Question`
| Field | Tipe | Aturan |
|---|---|---|
| code | string unik, maks 64 | kunci idempoten impor |
| subtest | TWK/TIU/TKP | wajib |
| topic | string | sesuai daftar kuota |
| body | teks, maks 3000 | wajib |
| figureSvg | teks, maks 20 KB | opsional |
| options | JSON, tepat 5 `{key a–e, text?, svg?, score}` | wajib |
| explanation | teks | wajib TWK/TIU |
| reference | string | wajib TWK |
| status | active/inactive | |

Kuota per ujian: TWK — Nasionalisme, Integritas, Bela Negara, Empat Konsensus Kebangsaan, Bahasa Indonesia @6. TIU — Silogisme 4, Penalaran induktif 3, Analitis 4, Berhitung 3, Deret angka 4, Perbandingan kuantitatif 3, Soal cerita 5, Figural serial 3, Figural analogi 3, Penalaran matriks 3. TKP — Pelayanan Publik 8, Jejaring Kerja 7, Sosial Budaya 8, Teknologi Informasi dan Komunikasi 7, Profesionalisme 8, Anti Radikalisme 7.

## API (admin)
| Method | Path | Isi |
|---|---|---|
| POST | /api/v1/admin/questions/import | file .json/.csv maks 5 MB, `dryRun?` → `{created, skipped, failed[]}` |
| GET | /api/v1/admin/questions | filter subtest, topic, status, search; 50 per halaman |
| PATCH | /api/v1/admin/questions/{id} | `{status}` |
| GET | /api/v1/admin/questions/stock | aktif vs kuota per submateri |

Skrip `import <file>` memakai service yang sama.

## UI States
Halaman admin: unggah file, hasil per baris, tabel soal, stok. Kosong, memuat, dan gagal ditampilkan.

## Business Rules
1. TWK/TIU: satu opsi 5, empat 0. TKP: 1–5 masing-masing sekali.
2. Soal tidak diedit; koreksi dengan nonaktifkan lalu impor `code` baru.
3. `code` yang sudah ada dilewati; baris gagal tidak membatalkan baris lain.
4. SVG: hanya `svg,g,path,circle,polygon,rect,line` dan atribut tampilan.
5. CSV tanpa SVG: `code,subtest,topic,body,a,b,c,d,e,scores,explanation,reference`.
6. TIU dibuat `scripts/generate-tiu` (porting `gen.js` prototipe) menjadi JSON.

## Edge Cases
`code` ganda dalam satu file gagal pada baris kedua; opsi kembar ditolak; file rusak 422 tanpa perubahan.

## Acceptance Criteria
1. Impor ulang file sama menghasilkan `created = 0`.
2. TKP bernilai kembar dan TWK tanpa rujukan gagal dengan alasan.
3. SVG berisi `<script>` atau `on*` gagal.
4. `dryRun` tidak menulis.
5. Non-admin mendapat 403.
6. Generator TIU: 1000 sampel tiap tipe, satu kunci benar dan tanpa opsi kembar.

## Out of Scope
Editor soal.

## Dependencies
01-auth. Target: TWK 200, TKP 200 (prototipe sekitar 100 untuk keduanya, TWK belum punya rujukan).

## Verification — 2026-12-08
Kriteria 1–6 lulus (`tests/audit-questions.test.ts`); halaman `/admin/soal` diuji di browser. Skrip: `npm run import-soal`, `npm run generate-tiu`.
Bug prototipe diperbaiki: kunci soal Berhitung salah bila hasilnya negatif (jawaban ditambah 1000).
Stok: TIU 600 (dibangkitkan), TKP 54 dari prototipe, TWK 0 (46 soal prototipe belum punya rujukan: `data/twk-isi-rujukan.csv`). Isi soal TWK dan TKP belum ditinjau ahli.

Pembaruan 2026-12-08: TWK 46 soal sudah berujukan (`data/twk.csv`), TKP menjadi 193 soal (`data/tkp.json`). Satu soal TWK berpremis salah ditulis ulang (Pasal 5 ayat (1)). Rujukan dan skor belum ditinjau ahli; sebagian nomor pasal/peraturan belum dicek ke naskah resmi.
