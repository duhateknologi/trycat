import type { Guide } from "../types";

export const strategi: Guide = {
  slug: "strategi-mengerjakan-skd",
  title: "Strategi Mengerjakan SKD CPNS: Atur 100 Menit",
  heading: "Strategi mengerjakan SKD CPNS: mengatur 100 menit untuk 110 soal",
  description: "Strategi mengerjakan SKD CPNS: pembagian waktu 100 menit untuk TWK, TIU, TKP, urutan pengerjaan, kapan melewati soal, dan cara memakai sisa waktu.",
  group: "Strategi belajar",
  published: "2026-12-10",
  updated: "2026-12-10",
  related: ["kesalahan-umum-peserta-skd", "rencana-belajar-skd-30-hari", "tips-lulus-tiu"],
  sources: [
    { label: "KepmenPANRB Nomor 674 Tahun 2026, Lampiran I bagian F (dicek 10 Desember 2026)", url: "https://data-jdih.menpan.go.id/dokumen/2026kepmenpanrb674.pdf" },
  ],
  body: [
    { t: "p", text: "SKD memberi Anda 100 menit untuk 110 soal, atau kurang dari satu menit per soal. Peserta yang tahu materi pun bisa gagal bila waktunya tidak diatur. Panduan ini menyusun kerangka pembagian waktu yang bisa Anda sesuaikan dengan kekuatan masing-masing." },
    { t: "h2", text: "Pembagian waktu yang masuk akal" },
    { t: "table", head: ["Subtes", "Soal", "Waktu acuan", "Per soal"], rows: [
      ["TWK", "30", "± 20 menit", "± 40 detik"],
      ["TIU", "35", "± 45 menit", "± 1 menit 15 detik"],
      ["TKP", "45", "± 30 menit", "± 40 detik"],
      ["Cadangan", "—", "± 5 menit", "untuk meninjau soal yang ditandai"],
    ] },
    { t: "p", text: "Angka ini hanya acuan. Peserta yang kuat di numerik bisa memberi TIU lebih sedikit, dan peserta yang lemah di TIU bisa memberi lebih banyak sambil mempercepat TWK dan TKP. Cari pola Anda sendiri dari hasil try out." },
    { t: "h2", text: "Urutan pengerjaan" },
    { t: "p", text: "Sistem CAT biasanya memungkinkan Anda berpindah antarsoal. Banyak peserta mengerjakan subtes yang paling yakin dahulu agar poin aman terkumpul, lalu menyisakan TIU yang memakan waktu. Pilih urutan dan pakai konsisten pada setiap try out agar menjadi kebiasaan, bukan keputusan yang dipikirkan saat ujian." },
    { t: "h2", text: "Aturan melewati soal" },
    { t: "ol", items: [
      "Bila dalam dua kali waktu rata-rata Anda belum menemukan arah jawaban, tandai dan lewati.",
      "Sebelum pindah, pilih satu jawaban sebagai tebakan. Tidak ada pengurangan nilai untuk jawaban salah (salah dan kosong sama-sama 0 pada TWK dan TIU).",
      "Kembali ke soal bertanda hanya setelah semua soal di subtes itu terisi.",
    ] },
    { t: "h2", text: "Mengatur TKP" },
    { t: "p", text: "TKP tidak membutuhkan hitungan, tetapi ketelitian membaca. Baca seluruh lima pilihan sebelum memilih, karena pilihan bernilai 5 dan 4 sering tampak mirip. Hindari terlalu lama pada satu soal: selisih satu poin dari satu soal lebih kecil daripada nilai 5 dari soal TIU yang menunggu." },
    { t: "h2", text: "Memakai sisa waktu" },
    { t: "ul", items: [
      "Tinjau soal bertanda, mulai dari yang terasa paling dekat dengan jawabannya.",
      "Jangan mengubah jawaban tanpa alasan konkret. Mengubah jawaban hanya karena ragu belum tentu menguntungkan; ubah bila Anda menemukan kesalahan yang jelas.",
      "Pastikan tidak ada soal kosong sebelum waktu habis.",
    ] },
    { t: "h2", text: "Latih seperti ujian sebenarnya" },
    { t: "p", text: "Kemampuan mengatur waktu adalah keterampilan yang dilatih. Kerjakan try out lengkap 110 soal dalam 100 menit, di tempat tenang, tanpa menjeda. Setelah selesai, catat di subtes mana waktu Anda habis. Anda bisa memulai dengan [try out gratis di Try CAT](/daftar), lalu baca [kesalahan umum peserta SKD](/panduan/kesalahan-umum-peserta-skd) untuk menghindari jebakan yang sama." },
  ],
};
