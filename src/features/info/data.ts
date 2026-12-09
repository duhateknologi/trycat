/** Ringkasan disusun sendiri dari KepmenPANRB No. 674 Tahun 2026; periksa lampiran asli bila ada perubahan. */
export const SYLLABUS = [
  { subtest: "TWK", name: "Tes Wawasan Kebangsaan", items: [
    ["Nasionalisme", "Cinta tanah air, menghargai keberagaman, dan menjaga persatuan."],
    ["Integritas", "Keselarasan pikiran, ucapan, dan tindakan yang jujur serta bertanggung jawab."],
    ["Bela Negara", "Nilai dasar dan kemampuan awal membela negara sesuai peran masing-masing."],
    ["Empat Konsensus Kebangsaan", "Pancasila, UUD 1945, NKRI, dan Bhinneka Tunggal Ika."],
    ["Bahasa Indonesia", "Memahami, memakai, dan menilai informasi dalam bahasa Indonesia."],
  ] },
  { subtest: "TIU", name: "Tes Intelegensia Umum", items: [
    ["Silogisme", "Menarik simpulan yang pasti benar dari premis."],
    ["Penalaran induktif", "Menemukan pola atau prinsip umum dari fakta terpisah."],
    ["Analitis", "Mengurai informasi dan menyusun keputusan sesuai syarat."],
    ["Berhitung", "Operasi hitung dasar."],
    ["Deret angka", "Mengenali pola barisan bilangan."],
    ["Perbandingan kuantitatif", "Menyimpulkan hubungan antardata kuantitatif."],
    ["Soal cerita", "Analisis kuantitatif dari informasi dalam cerita."],
    ["Figural serial", "Mengenali pola urutan gambar."],
    ["Figural analogi", "Menerapkan hubungan dua gambar ke pasangan lain."],
    ["Penalaran matriks", "Memahami pola dari baris dan kolom gambar."],
  ] },
  { subtest: "TKP", name: "Tes Karakteristik Pribadi", items: [
    ["Pelayanan Publik", "Melayani dengan ramah, efisien, dan terus memperbaiki mutu."],
    ["Jejaring Kerja", "Membangun dan menjaga kerja sama di dalam dan luar organisasi."],
    ["Sosial Budaya", "Bergaul baik dengan orang dari beragam latar belakang."],
    ["Teknologi Informasi dan Komunikasi", "Beradaptasi dengan teknologi dan memakainya secara bijak."],
    ["Profesionalisme", "Menguasai bidang kerja, bertanggung jawab, dan berkomitmen."],
    ["Anti Radikalisme", "Menolak kekerasan dan pemaksaan keyakinan."],
  ] },
] as const;

export const QUESTION_COUNT = { TWK: 30, TIU: 35, TKP: 45 } as const;

/** Jadwal menurut Surat Kepala BKN 7758/B-KS.04.01/SD/K/2026 (24 November 2026), dikutip dari pemberitaan. Dapat berubah. */
export const SCHEDULE = [
  { label: "Pendaftaran di SSCASN", from: "2026-11-27", to: "2026-12-21" },
  { label: "Seleksi administrasi", from: "2026-11-27", to: "2027-01-04" },
  { label: "Pengumuman hasil administrasi", from: "2027-01-05", to: "2027-01-08" },
  { label: "Masa sanggah", from: "2027-01-09", to: "2027-01-11" },
  { label: "Pelaksanaan SKD", from: "2027-02-02", to: "2027-02-21" },
  { label: "Pengumuman hasil SKD", from: "2027-03-01", to: "2027-03-07" },
  { label: "SKB dengan CAT", from: "2027-03-30", to: "2027-04-06" },
  { label: "Pengumuman hasil akhir", from: "2027-04-15", to: "2027-04-20" },
] as const;
