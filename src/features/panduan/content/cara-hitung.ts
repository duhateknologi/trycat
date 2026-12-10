import type { Guide } from "../types";

export const caraHitung: Guide = {
  slug: "cara-hitung-nilai-skd",
  title: "Cara Hitung Nilai SKD CPNS 2026",
  heading: "Cara menghitung nilai SKD CPNS: TWK, TIU, dan TKP",
  description: "Cara menghitung nilai SKD CPNS: TWK dan TIU 5 poin per benar, TKP skor 1 sampai 5. Lengkap dengan contoh hitungan dan target jumlah soal benar.",
  group: "Dasar SKD",
  published: "2026-12-10",
  updated: "2026-12-10",
  related: ["passing-grade-skd-cpns-2026", "strategi-mengerjakan-skd", "contoh-soal-tkp"],
  sources: [
    { label: "KepmenPANRB Nomor 674 Tahun 2026, Lampiran I bagian F (dicek 10 Desember 2026)", url: "https://data-jdih.menpan.go.id/dokumen/2026kepmenpanrb674.pdf" },
  ],
  body: [
    { t: "p", text: "SKD terdiri atas 110 soal yang dikerjakan dalam 100 menit. Nilai akhir adalah jumlah nilai tiga subtes. Memahami cara menghitungnya membantu Anda menentukan target latihan yang realistis dan tidak salah menafsirkan hasil try out." },
    { t: "h2", text: "Rumus dasar" },
    { t: "ul", items: [
      "**TWK:** 30 soal, setiap jawaban benar bernilai 5, salah atau kosong bernilai 0. Nilai maksimal 150.",
      "**TIU:** 35 soal, aturan sama dengan TWK. Nilai maksimal 175.",
      "**TKP:** 45 soal, setiap soal bernilai 1 sampai 5 menurut pilihan yang dijawab. Soal tidak dijawab bernilai 0. Nilai maksimal 225.",
      "**Total SKD:** nilai TWK + nilai TIU + nilai TKP, maksimal 550.",
    ] },
    { t: "note", text: "Tidak ada pengurangan nilai untuk jawaban salah. Karena itu, jangan pernah membiarkan soal kosong: tebakan yang salah tidak lebih buruk daripada soal yang tidak dijawab." },
    { t: "h2", text: "Contoh hitungan" },
    { t: "p", text: "Seorang peserta menjawab benar 22 soal TWK, 24 soal TIU, dan mendapat total skor 170 pada 45 soal TKP." },
    { t: "table", head: ["Subtes", "Perhitungan", "Nilai"], rows: [
      ["TWK", "22 × 5", "110"],
      ["TIU", "24 × 5", "120"],
      ["TKP", "jumlah skor 45 soal", "170"],
      ["Total", "110 + 120 + 170", "400"],
    ] },
    { t: "p", text: "Dibandingkan dengan ambang batas kebutuhan umum (TWK 65, TIU 80, TKP 166), peserta ini memenuhi ketiganya. TKP hanya melewati batas 4 poin, jadi masih rawan." },
    { t: "h2", text: "Berapa soal benar yang dibutuhkan" },
    { t: "table", head: ["Subtes", "Ambang batas", "Soal benar minimal"], rows: [
      ["TWK", "65", "13 dari 30"],
      ["TIU", "80", "16 dari 35"],
      ["TKP", "166", "rata-rata sekitar 3,7 per soal"],
    ] },
    { t: "h2", text: "Mengapa TKP terasa berbeda" },
    { t: "p", text: "Pada TKP hampir semua pilihan tampak masuk akal, tetapi masing-masing bernilai berbeda. Pilihan terbaik bernilai 5, yang terburuk 1. Jadi peserta yang selalu memilih pilihan terbaik bisa mencapai 225, dan peserta yang rata-rata memilih pilihan nomor tiga dari lima akan berada di sekitar 135. Selisih besar muncul dari kebiasaan memilih jawaban yang paling bijak, bukan sekadar jawaban yang aman." },
    { t: "p", text: "Strategi khusus TKP dibahas di [tips lulus TKP](/panduan/tips-lulus-tkp), dan Anda bisa mencoba [contoh soal TKP](/panduan/contoh-soal-tkp) beserta penjelasan skor tiap pilihan." },
    { t: "h2", text: "Cara memakai hitungan ini saat try out" },
    { t: "ol", items: [
      "Catat nilai tiap subtes, bukan hanya total.",
      "Bandingkan dengan ambang batas masing-masing subtes.",
      "Prioritaskan subtes yang paling jauh di bawah batas.",
      "Ulangi try out dan lihat apakah selisihnya menyempit.",
    ] },
    { t: "p", text: "Try CAT menampilkan skor per subtes dan ambang batas pada setiap hasil. Anda bisa [mencobanya gratis](/daftar). Ambang batas resmi dijelaskan di [passing grade SKD CPNS 2026](/panduan/passing-grade-skd-cpns-2026)." },
  ],
};
