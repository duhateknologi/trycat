export const legalDocs = {
  syarat: {
    title: "Syarat layanan",
    body: (
      <>
        {/* <p className="rounded-xl bg-gold-100 p-4 text-sm">Draf. Perlu ditinjau pemilik layanan sebelum rilis.</p> */}
        <p>
          Try CAT menyediakan latihan SKD CPNS. Soalnya adalah soal latihan,
          bukan soal asli, dan Try CAT bukan layanan resmi BKN. Tidak ada
          jaminan kelulusan.
        </p>
        <p>
          Satu akun untuk satu orang. Dilarang menyalin atau menyebarkan soal
          dan pembahasan.
        </p>
        <p>
          Hadiah Ajak Teman berupa tambahan try out, Premium, atau kode hadiah
          Premium, bukan uang. Kode hadiah tidak untuk diperjualbelikan.
          Dilarang mengirim spam atau mengaku sebagai layanan resmi BKN. Hadiah
          dapat dibatalkan bila ada kecurangan atau pembayaran teman
          dikembalikan.
        </p>
        <p>
          Harga dan masa berlaku Premium tertera di halaman Harga dan Premium
          pada saat pembelian. Kebijakan pengembalian dana belum ditetapkan.
        </p>
      </>
    ),
  },
  privasi: {
    title: "Kebijakan privasi",
    body: (
      <>
        {/* <p className="rounded-xl bg-gold-100 p-4 text-sm">Draf. Perlu ditinjau pemilik layanan sebelum rilis.</p> */}
        <p>
          Kami menyimpan nama, email, jawaban dan skor latihan, riwayat pesanan,
          serta data teknis sesi (alamat IP dan jenis peramban) untuk
          menjalankan dan mengamankan layanan.
        </p>
        <p>
          Aktivitas akun (misalnya masuk, keluar, ganti kata sandi, dan
          transaksi) dicatat beserta waktu, alamat IP, dan jenis peramban untuk
          keamanan. Catatan ini disimpan 12 bulan, lalu dihapus.
        </p>
        <p>
          Bila Anda membuka tautan ajakan, kode ajakan disimpan sebagai cookie
          selama 30 hari. Saat Anda mendaftar, kami mencatat siapa yang
          mengajak. Pengajak hanya melihat jumlah teman, bukan nama, email, atau
          skor Anda.
        </p>
        <p>
          Pembayaran diproses Midtrans. Perlindungan dari penyalahgunaan memakai
          Cloudflare. Masuk dengan Google bersifat opsional.
        </p>
        <p>
          Anda dapat meminta akses, perbaikan, atau penghapusan data. Bila
          terjadi kebocoran data pribadi, kami memberi tahu secara tertulis
          sesuai UU Pelindungan Data Pribadi.
        </p>
      </>
    ),
  },
} as const;

export type LegalDoc = keyof typeof legalDocs;
