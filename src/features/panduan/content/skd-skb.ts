import type { Guide } from "../types";

export const skdSkb: Guide = {
  slug: "perbedaan-skd-dan-skb",
  title: "Perbedaan SKD dan SKB pada Seleksi CPNS",
  heading: "Perbedaan SKD dan SKB dalam seleksi CPNS",
  description: "Perbedaan SKD dan SKB: tahapan seleksi CPNS, apa yang diuji, jumlah soal, dan mengapa lolos passing grade SKD belum berarti lolos SKB.",
  group: "Dasar SKD",
  published: "2026-12-10",
  updated: "2026-12-10",
  related: ["passing-grade-skd-cpns-2026", "materi-skd-cpns", "rencana-belajar-skd-30-hari"],
  sources: [
    { label: "KepmenPANRB Nomor 674 Tahun 2026, Lampiran I (dicek 10 Desember 2026)", url: "https://data-jdih.menpan.go.id/dokumen/2026kepmenpanrb674.pdf" },
    { label: "Peraturan Menteri PANRB Nomor 6 Tahun 2024 tentang Pengadaan PNS dan PPPK (BKN)", url: "https://www.bkn.go.id/wp-content/uploads/2024/08/2024permenpanrb-Pengadaan-CASN-.pdf" },
  ],
  body: [
    { t: "p", text: "Seleksi pengadaan PNS terdiri atas tiga tahap: seleksi administrasi, Seleksi Kompetensi Dasar (SKD), dan Seleksi Kompetensi Bidang (SKB). Banyak calon pelamar mencampuradukkan SKD dan SKB. Padahal keduanya mengukur hal berbeda dan memiliki fungsi berbeda dalam menentukan kelulusan." },
    { t: "h2", text: "Ringkasan perbedaannya" },
    { t: "table", head: ["", "SKD", "SKB"], rows: [
      ["Yang diukur", "Kompetensi dasar: wawasan kebangsaan, intelegensia umum, karakteristik pribadi", "Kompetensi bidang: pengetahuan dan keterampilan sesuai jabatan"],
      ["Materi", "TWK, TIU, TKP, sama untuk semua jabatan", "Berbeda tiap jabatan dan instansi"],
      ["Jumlah soal", "110 soal dalam 100 menit", "80 atau 100 soal, 90 menit untuk SKB berbasis CAT BKN"],
      ["Penilaian", "Ada nilai ambang batas per subtes", "Skor 5 per jawaban benar, 0 jika salah atau kosong"],
      ["Perannya", "Menyaring pelamar yang memenuhi batas dan memeringkatnya", "Menilai kecocokan pelamar dengan jabatan"],
    ] },
    { t: "h2", text: "Alur dari SKD ke SKB" },
    { t: "p", text: "Setelah SKD, pelamar yang memenuhi nilai ambang batas diperingkat berdasarkan nilai SKD. Hanya pelamar berperingkat terbaik, paling banyak **tiga kali jumlah kebutuhan jabatan**, yang berhak mengikuti SKB. Karena itu lolos ambang batas bukan jaminan lanjut: bila kebutuhan suatu jabatan lima orang, hanya sekitar lima belas pelamar dengan nilai SKD tertinggi yang maju." },
    { t: "p", text: "Cara menggabungkan nilai SKD dan SKB menjadi nilai akhir diatur dalam peraturan terpisah (Permenpan RB Nomor 18 Tahun 2026), sehingga baca ketentuan itu dan pengumuman instansi Anda untuk bobotnya." },
    { t: "h2", text: "Apa artinya bagi persiapan Anda" },
    { t: "ul", items: [
      "SKD adalah pintu masuk yang sama untuk semua jabatan, jadi persiapannya bisa dimulai sedini mungkin dan tidak bergantung pada formasi.",
      "Karena SKD menentukan peringkat, mengejar nilai jauh di atas ambang batas lebih menguntungkan daripada sekadar lolos batas.",
      "SKB baru bisa disiapkan matang setelah Anda tahu jabatan yang dilamar. Pelajari materi bidang sesuai kisi-kisi instansi.",
    ] },
    { t: "h2", text: "Pertanyaan yang sering muncul" },
    { t: "p", text: "**Apakah materi SKB sama untuk semua jabatan?** Tidak. SKB berbeda untuk setiap jabatan dan instansi karena mengukur kompetensi bidang. Karena itu kisi-kisinya diumumkan oleh instansi penyelenggara, dan Anda perlu memeriksanya setelah mengetahui jabatan yang Anda lamar." },
    { t: "p", text: "**Apakah nilai SKD yang tinggi menjamin lolos akhir?** Tidak. Nilai SKD menentukan apakah Anda berhak maju ke SKB, sedangkan kelulusan akhir bergantung pada penggabungan nilai dan peringkat sesuai ketentuan yang berlaku untuk seleksi tahun tersebut." },
    { t: "p", text: "**Mana yang sebaiknya dipelajari lebih dahulu?** SKD, karena tahap ini pasti dilalui semua pelamar dan hasilnya menentukan akses ke SKB. Setelah tahu jabatan dan kisi-kisi SKB, tambahkan waktu belajar untuk materi bidang." },
    { t: "note", text: "Try CAT berfokus pada SKD: soal TWK, TIU, dan TKP dengan skor per subtes. Kami tidak menyediakan soal SKB." },
    { t: "p", text: "Mulai dari [materi SKD](/panduan/materi-skd-cpns), pelajari [passing grade resmi](/panduan/passing-grade-skd-cpns-2026), lalu uji kemampuan Anda dengan [try out gratis](/daftar)." },
  ],
};
