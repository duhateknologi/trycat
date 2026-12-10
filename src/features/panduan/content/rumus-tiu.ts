import type { Guide } from "../types";

export const rumusTiu: Guide = {
  slug: "rumus-tiu-yang-sering-keluar",
  title: "Rumus TIU SKD CPNS yang Perlu Dikuasai",
  heading: "Rumus TIU SKD CPNS yang perlu Anda kuasai",
  description: "Ringkasan rumus TIU SKD CPNS: deret angka, persen, rata-rata, perbandingan, usaha bersama, kecepatan, dan silogisme, lengkap dengan contoh singkat.",
  group: "Per subtes",
  published: "2026-12-10",
  updated: "2026-12-10",
  related: ["tips-lulus-tiu", "contoh-soal-tiu", "materi-skd-cpns"],
  body: [
    { t: "p", text: "Soal numerik TIU mencakup berhitung, deret angka, perbandingan kuantitatif, dan soal cerita. Rumus berikut cukup dikuasai sekali agar tidak menghitung dari nol di ruang ujian. Setiap rumus disertai satu contoh singkat." },
    { t: "h2", text: "Deret angka" },
    { t: "ul", items: [
      "**Deret aritmetika:** selisih tetap b. Suku ke-n: Un = a + (n − 1) × b. Contoh: 4, 7, 10, 13, ... naik 3, suku ke-10 = 4 + 9 × 3 = 31.",
      "**Deret geometri:** rasio tetap r. Un = a × r^(n−1). Contoh: 3, 6, 12, 24, ... rasio 2.",
      "**Jumlah dua suku sebelumnya:** 8, 12, 20, 32, 52, ... suku berikutnya 32 + 52 = 84.",
      "**Pola selang-seling:** dua operasi bergantian, misalnya ×2 lalu +5. Periksa suku ganjil dan genap secara terpisah.",
      "**Selisih yang berpola:** bila selisih bukan tetap, periksa selisih dari selisihnya, misalnya +3, +5, +7, ...",
    ] },
    { t: "h2", text: "Persen dan perbandingan" },
    { t: "ul", items: [
      "a% dari b = (a/100) × b. Perhatikan: a% dari b selalu sama dengan b% dari a. Contoh: 30% dari 200 = 200% dari 30 = 60.",
      "Naik p%: nilai baru = nilai lama × (1 + p/100). Turun p%: × (1 − p/100).",
      "**Senilai:** semakin banyak, semakin banyak. Contoh: 3 buku seharga 45 ribu, maka 5 buku seharga 75 ribu.",
      "**Berbalik nilai:** semakin banyak pekerja, semakin sedikit hari. Jumlah pekerja × hari tetap.",
    ] },
    { t: "h2", text: "Rata-rata" },
    { t: "ul", items: [
      "Rata-rata = jumlah nilai : banyak data.",
      "**Rata-rata gabungan** = (n1 × r1 + n2 × r2) : (n1 + n2). Contoh: 20 siswa rata-rata 78 dan 15 siswa rata-rata 85, gabungannya (1.560 + 1.275) : 35 = 81.",
    ] },
    { t: "h2", text: "Usaha bersama, kecepatan, dan jarak" },
    { t: "ul", items: [
      "**Dua pekerja:** jika A selesai dalam a hari dan B dalam b hari, bekerja bersama selesai dalam (a × b) : (a + b) hari. Contoh: 6 hari dan 3 hari, bersama 18 : 9 = 2 hari.",
      "**Kecepatan:** jarak = kecepatan × waktu. Untuk kecepatan rata-rata pulang pergi dengan jarak sama, gunakan jarak total dibagi waktu total, bukan rata-rata dua kecepatan.",
    ] },
    { t: "h2", text: "Berhitung: bentuk akar dan pangkat" },
    { t: "ul", items: [
      "Hafal kuadrat 11 sampai 30 dan pangkat tiga 2 sampai 10. Contoh: √961 = 31, 3³ = 27.",
      "Selesaikan perkalian, pembagian, dan akar sebelum penjumlahan dan pengurangan.",
    ] },
    { t: "h2", text: "Silogisme dan logika" },
    { t: "table", head: ["Pola", "Bunyi", "Kesimpulan"], rows: [
      ["Modus ponens", "Jika p maka q; p benar", "q benar"],
      ["Modus tollens", "Jika p maka q; q salah", "p salah"],
      ["Silogisme", "Semua A adalah B; semua B adalah C", "Semua A adalah C"],
      ["Kekeliruan umum", "Jika p maka q; q benar", "Belum bisa disimpulkan p benar"],
    ] },
    { t: "h2", text: "Cara menggunakannya" },
    { t: "p", text: "Rumus hanya berguna bila lancar dipakai. Kerjakan [contoh soal TIU](/panduan/contoh-soal-tiu) sambil mengenali rumus yang dipakai, lalu baca [tips lulus TIU](/panduan/tips-lulus-tiu) untuk strategi waktunya. Setelah itu, ukur kemajuan lewat [try out gratis](/daftar)." },
  ],
};
