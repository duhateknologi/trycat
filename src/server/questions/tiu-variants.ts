// Bentuk soal TIU tambahan. Kunci jawaban dihitung program, bukan diketik manual.
export type Raw = { q: string; o: string[]; c: number; e: string; fig?: string };

const R = (a: number, b: number) => a + Math.floor(Math.random() * (b - a + 1));
const P = <T>(list: readonly T[]) => list[R(0, list.length - 1)];
const SH = <T>(list: readonly T[]) => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = R(0, i);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const ONE = <T>(list: (() => T)[]) => P(list)();
const id = (v: number) => v.toLocaleString("id-ID", { maximumFractionDigits: 2 });
const exact = (v: number) => v.toLocaleString("id-ID", { maximumFractionDigits: 4 });
const rp = (v: number) => `Rp${id(v)}`;

function mc(q: string, right: string, wrong: string[], e: string): Raw {
  const others = [...new Set(wrong)].filter((w) => w !== right).slice(0, 4);
  const o = SH([right, ...others]);
  return { q, o, c: o.indexOf(right), e };
}

/** Pilihan angka: pengecoh berjarak kelipatan `step` dari jawaban. */
function num(q: string, answer: number, e: string, step = 1, format: (v: number) => string = id): Raw {
  const set = new Set<number>();
  for (let guard = 0; set.size < 4 && guard < 200; guard++) {
    const v = Math.round((answer + P([-5, -4, -3, -2, -1, 1, 2, 3, 4, 5]) * step) * 100) / 100;
    if (v > 0 && format(v) !== format(answer)) set.add(v);
  }
  return mc(q, format(answer), [...set].map(format), e);
}

const NAMES = ["Anton", "Bella", "Cahyo", "Dina", "Erwin", "Fitri", "Galih", "Hana", "Irfan", "Juwita", "Krisna", "Laras", "Made", "Nadia", "Oki", "Putri", "Rizal", "Sari", "Taufik", "Wulan", "Yoga", "Zahra"];

// ---------------- silogisme: dicek terhadap semua kemungkinan dunia ----------------
type Quant = "all" | "no" | "some" | "somenot";
type Statement = { t: Quant; x: number; y: number };

const NOUNS = [
  ["pegawai kantor itu", "peserta pelatihan", "pemegang sertifikat"],
  ["warga dusun itu", "anggota koperasi", "petani cabai"],
  ["mahasiswa angkatan itu", "pengurus organisasi", "penerima beasiswa"],
  ["kendaraan dinas", "kendaraan listrik", "kendaraan yang baru diservis"],
  ["berkas di lemari itu", "berkas rahasia", "berkas yang sudah dipindai"],
  ["buku di perpustakaan itu", "buku referensi", "buku bersampul biru"],
  ["relawan posko", "tenaga kesehatan", "penduduk setempat"],
  ["produk UMKM binaan", "produk bersertifikat halal", "produk yang diekspor"],
  ["atlet pelatda", "perenang", "peraih medali"],
  ["pohon di taman kota", "pohon pelindung", "pohon berbunga"],
] as const;
const PHRASE: Record<Quant, (x: string, y: string) => string> = {
  all: (x, y) => `Semua ${x} adalah ${y}`,
  no: (x, y) => `Tidak ada ${x} yang merupakan ${y}`,
  some: (x, y) => `Sebagian ${x} adalah ${y}`,
  somenot: (x, y) => `Sebagian ${x} bukan ${y}`,
};
// Dunia = himpunan wilayah diagram Venn yang berisi; setiap himpunan tidak kosong.
const WORLDS = Array.from({ length: 255 }, (_, i) => Array.from({ length: 8 }, (_, r) => r).filter((r) => ((i + 1) >> r) & 1))
  .filter((w) => [0, 1, 2].every((s) => w.some((r) => (r >> s) & 1)));
const holds = (s: Statement, w: number[]) => {
  const inX = w.filter((r) => (r >> s.x) & 1);
  const hit = (r: number) => Boolean((r >> s.y) & 1);
  if (s.t === "all") return inX.every(hit);
  if (s.t === "no") return !inX.some(hit);
  if (s.t === "some") return inX.some(hit);
  return inX.some((r) => !hit(r));
};
const ALL_STATEMENTS: Statement[] = (["all", "no", "some", "somenot"] as const).flatMap((t) =>
  [[0, 1], [1, 0], [0, 2], [2, 0], [1, 2], [2, 1]].map(([x, y]) => ({ t, x, y })),
);

function silogisme(): Raw {
  const nouns = SH(P(NOUNS));
  const text = (s: Statement) => PHRASE[s.t](nouns[s.x], nouns[s.y]);
  for (;;) {
    const pick = (x: number, y: number): Statement => (R(0, 1) ? { t: P(["all", "no", "some", "somenot"] as const), x, y } : { t: P(["all", "no", "some", "somenot"] as const), x: y, y: x });
    const premises = [pick(0, 1), pick(1, 2)];
    const worlds = WORLDS.filter((w) => premises.every((p) => holds(p, w)));
    if (!worlds.length) continue;
    // Hanya simpulan yang menghubungkan A dan C, bukan pengulangan premis.
    const linking = ALL_STATEMENTS.filter((s) => s.x !== 1 && s.y !== 1);
    const valid = linking.filter((s) => worlds.every((w) => holds(s, w)));
    const invalid = linking.filter((s) => !worlds.every((w) => holds(s, w)));
    const stem = `Premis 1: ${text(premises[0])}.\nPremis 2: ${text(premises[1])}.`;
    if (valid.length) {
      // Simpulan universal lebih kuat daripada yang sebagian.
      const answer = valid.find((s) => s.t === "all" || s.t === "no") ?? valid[0];
      return mc(`${stem}\nSimpulan yang pasti benar adalah ...`, text(answer), [...SH(invalid).slice(0, 3).map(text), "Tidak dapat ditarik simpulan"], "Gambarkan ketiga kelompok dengan diagram Venn. Hanya pilihan ini yang benar pada semua gambaran yang memenuhi kedua premis.");
    }
    if (R(0, 3)) continue;
    return mc(`${stem}\nSimpulan yang tepat adalah ...`, "Tidak dapat ditarik simpulan", SH(invalid).slice(0, 4).map(text), "Hubungan kelompok pertama dan ketiga tidak ditentukan oleh kedua premis; setiap simpulan lain bisa salah.");
  }
}

function jikaMaka(): Raw {
  const [p, q, r] = P([
    ["hujan turun deras", "jalan tergenang", "angkutan terlambat"],
    ["anggaran disetujui", "proyek dimulai", "tenaga tambahan direkrut"],
    ["berkas lengkap", "permohonan diproses", "pemohon menerima nomor registrasi"],
    ["server dipelihara", "layanan daring dihentikan", "petugas membuka loket manual"],
    ["panen berhasil", "harga beras stabil", "daya beli warga terjaga"],
    ["lampu darurat menyala", "pasokan listrik utama terputus", "genset dinyalakan"],
    ["peserta lulus ujian", "ia mengikuti orientasi", "ia memperoleh kartu pegawai"],
  ] as const);
  const not = (s: string) => `tidak benar bahwa ${s}`;
  const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
  const chain = `Jika ${p}, maka ${q}. Jika ${q}, maka ${r}.`;
  return ONE([
    () => mc(`${chain} Ternyata ${p}. Simpulan yang pasti benar adalah ...`, cap(r), [cap(not(r)), cap(not(q)), `${cap(r)} hanya jika ${not(p)}`, cap(not(p))], "Silogisme hipotetis: dari p→q dan q→r diperoleh p→r."),
    () => mc(`${chain} Ternyata ${not(r)}. Simpulan yang pasti benar adalah ...`, cap(not(p)), [cap(p), cap(q), `${cap(q)} tetapi ${not(p)}`, `${cap(p)} dan ${not(q)}`], "Modus tollens berantai: bukan r berarti bukan q, sehingga bukan p."),
    () => mc(`${chain} Pernyataan yang setara dengan simpulan kedua premis adalah ...`, `Jika ${not(r)}, maka ${not(p)}`, [`Jika ${r}, maka ${p}`, `Jika ${not(p)}, maka ${not(r)}`, `${cap(p)} dan ${not(r)}`, `Jika ${q}, maka ${p}`], "Simpulannya p→r, dan kontraposisinya bukan r→bukan p."),
    () => mc(`Jika ${p}, maka ${q}. Ternyata ${q}. Simpulan yang tepat adalah ...`, "Belum dapat dipastikan penyebabnya", [cap(p), cap(not(p)), `${cap(q)} selalu berarti ${p}`, cap(not(q))], "Membenarkan akibat tidak membuktikan sebabnya."),
  ]);
}

// ---------------- penalaran induktif ----------------
function induktif(): Raw {
  const n = R(4, 6);
  return ONE([
    () => {
      const [unit, cause, effect] = P([
        ["kelurahan", "menerapkan jadwal angkut sampah tetap", "keluhan sampah menumpuk berkurang"],
        ["sekolah", "membuka kelas tambahan membaca", "nilai literasi siswanya naik"],
        ["puskesmas", "mengirim pengingat jadwal lewat pesan", "pasien yang mangkir berkurang"],
        ["kantor", "memindahkan arsip ke sistem digital", "waktu pencarian dokumen menjadi lebih singkat"],
        ["pasar", "memasang timbangan ukur ulang", "aduan takaran berkurang"],
        ["desa", "membentuk kelompok tani", "hasil panen meningkat"],
        ["perpustakaan", "buka sampai malam", "jumlah pengunjung bertambah"],
      ] as const);
      return mc(`Dari ${n} ${unit} yang ${cause}, seluruhnya melaporkan bahwa ${effect}. Simpulan induktif yang paling wajar adalah ...`, `Kemungkinan besar ${unit} lain yang serupa dan ${cause} juga akan mengalami hal itu`, [`Semua ${unit} di mana pun pasti mengalami hal yang sama`, `Hanya ${n} ${unit} itu yang dapat mengalaminya`, `Hal itu pasti disebabkan oleh faktor lain`, `${unit[0].toUpperCase() + unit.slice(1)} yang tidak melakukannya pasti memburuk`], "Generalisasi dari sampel bersifat kemungkinan dan berlaku pada kasus yang serupa.");
    },
    () => {
      const [x, y, third] = P([
        ["penjualan es krim", "kunjungan ke kolam renang", "cuaca panas"],
        ["jumlah payung terjual", "genangan di jalan", "musim hujan"],
        ["pemakaian listrik", "penjualan kipas angin", "suhu udara tinggi"],
        ["jumlah petugas pemadam dikerahkan", "nilai kerugian kebakaran", "besarnya kebakaran"],
        ["penjualan tiket kereta", "kepadatan jalan tol", "libur panjang"],
        ["ukuran sepatu anak", "kemampuan membaca anak", "usia anak"],
      ] as const);
      return mc(`Data setahun menunjukkan bahwa ketika ${x} naik, ${y} juga naik. Penjelasan yang paling masuk akal adalah ...`, `Keduanya sama-sama dipengaruhi ${third}`, [`${x[0].toUpperCase() + x.slice(1)} menyebabkan ${y}`, `${y[0].toUpperCase() + y.slice(1)} menyebabkan ${x}`, "Keduanya tidak pernah dapat berubah bersamaan", "Data tersebut pasti keliru"], "Korelasi belum berarti sebab-akibat; ada faktor ketiga yang memengaruhi keduanya.");
    },
    () => {
      const things = P(["lampu", "botol", "kemasan", "komponen", "lembar formulir"]);
      const sample = P([40, 50, 80, 100, 200]);
      const bad = P([2, 4, 5, 10]);
      const total = sample * P([10, 20, 25, 50]);
      return num(`Dari ${sample} ${things} yang diambil secara acak, ${bad} cacat. Perkiraan jumlah ${things} cacat dalam ${id(total)} ${things} dari produksi yang sama adalah ...`, (total / sample) * bad, `Proporsi cacat ${bad}/${sample} diterapkan pada ${id(total)}.`, total / sample);
    },
    () => {
      const x = P([
        ["Burung, kelelawar, dan capung dapat terbang. Ketiganya memiliki sayap.", "Sayap berperan dalam kemampuan terbang hewan tersebut", ["Semua yang bersayap pasti dapat terbang", "Hanya burung yang boleh disebut terbang", "Hewan tanpa sayap tidak dapat bergerak", "Capung termasuk burung"]],
        ["Besi, tembaga, dan aluminium memuai ketika dipanaskan.", "Logam umumnya memuai bila dipanaskan", ["Semua benda memuai dengan besar yang sama", "Hanya tiga logam itu yang memuai", "Logam akan menyusut bila dipanaskan lama", "Pemuaian hanya terjadi pada siang hari"]],
        ["Setiap kali tanaman uji tidak disiram selama seminggu, daunnya layu. Setelah disiram, segar kembali.", "Ketersediaan air memengaruhi kesegaran daun tanaman tersebut", ["Semua tanaman mati tanpa disiram sehari", "Daun layu selalu disebabkan hama", "Air tidak berhubungan dengan daun", "Tanaman hanya perlu disiram sekali seumur hidup"]],
        ["Tiga rapat yang dibagikan agendanya sehari sebelumnya selesai lebih cepat daripada rapat tanpa agenda.", "Agenda yang dibagikan lebih awal cenderung membantu rapat lebih efisien", ["Semua rapat beragenda pasti selesai dalam sejam", "Rapat tanpa agenda tidak pernah selesai", "Lama rapat hanya ditentukan jumlah peserta", "Agenda membuat rapat tidak diperlukan"]],
      ] as const);
      return mc(`${x[0]} Simpulan yang paling tepat adalah ...`, x[1], [...x[2]], "Simpulan induktif merangkum pola dari fakta tanpa melampaui bukti.");
    },
    () => {
      const start = R(12, 40) * 5;
      const rate = P([[2, 1], [3, 2], [3, 1]] as const);
      const base = start * rate[1] ** 4;
      const seq = [0, 1, 2, 3].map((i) => (base * rate[0] ** i) / rate[1] ** i);
      return num(`Jumlah pengguna sebuah layanan selama empat bulan: ${seq.slice(0, 4).map(id).join(", ")}. Jika laju pertumbuhannya tetap, jumlah pada bulan kelima adalah ...`, (seq[3] * rate[0]) / rate[1], `Setiap bulan dikalikan ${rate[0]}/${rate[1]}.`, start);
    },
  ]);
}

// ---------------- analitis: solusi dicari dari semua susunan ----------------
const permutations = <T>(list: T[]): T[][] => (list.length < 2 ? [list] : list.flatMap((v, i) => permutations([...list.slice(0, i), ...list.slice(i + 1)]).map((p) => [v, ...p])));
const ORDERS = permutations([0, 1, 2, 3, 4]);
type Clue = { text: string; ok: (pos: number[]) => boolean };

function analitis(): Raw {
  const names = SH(NAMES).slice(0, 5);
  const [setting, slot] = P([
    ["antre di loket", "urutan"],
    ["tampil dalam lomba pidato", "giliran"],
    ["duduk berderet dari kiri ke kanan", "kursi"],
    ["menempati lima ruang kerja berderet", "ruang"],
    ["menjaga loket bernomor 1 sampai 5 (satu orang per loket)", "loket"],
    ["finis dalam lomba lari", "peringkat"],
  ] as const);
  const secret = SH([0, 1, 2, 3, 4]); // secret[i] = posisi names[i]
  const candidates: Clue[] = [];
  for (let a = 0; a < 5; a++) {
    candidates.push({ text: `${names[a]} tidak berada di ${slot} 1 maupun 5`, ok: (p) => p[a] !== 0 && p[a] !== 4 });
    candidates.push({ text: `${names[a]} berada di ${slot} ${secret[a] + 1}`, ok: (p) => p[a] === secret[a] });
    for (let b = 0; b < 5; b++) {
      if (a === b) continue;
      candidates.push({ text: `${names[a]} berada tepat sebelum ${names[b]}`, ok: (p) => p[b] - p[a] === 1 });
      candidates.push({ text: `${names[a]} berada sebelum ${names[b]}`, ok: (p) => p[a] < p[b] });
      if (a < b) {
        candidates.push({ text: `${names[a]} dan ${names[b]} tidak berdekatan`, ok: (p) => Math.abs(p[a] - p[b]) > 1 });
        candidates.push({ text: `Di antara ${names[a]} dan ${names[b]} ada tepat satu orang`, ok: (p) => Math.abs(p[a] - p[b]) === 2 });
      }
    }
  }
  const clues: Clue[] = [];
  let left = ORDERS;
  let fixed = 0;
  for (const clue of SH(candidates.filter((c) => c.ok(secret)))) {
    const gives = clue.text.includes(`berada di ${slot} `) && !clue.text.includes("tidak");
    if (gives && fixed) continue; // paling banyak satu petunjuk posisi langsung
    const next = left.filter(clue.ok);
    if (next.length === left.length) continue;
    clues.push(clue);
    left = next;
    if (gives) fixed++;
    if (left.length === 1) break;
  }
  // Buang petunjuk yang ternyata tidak diperlukan.
  let needed = [...clues];
  for (const clue of clues) {
    const without = needed.filter((c) => c !== clue);
    if (ORDERS.filter((p) => without.every((c) => c.ok(p))).length === 1) needed = without;
  }
  const order = names.map((_, i) => names[secret.indexOf(i)]);
  const stem = `Lima orang (${SH(names).join(", ")}) ${setting}.\n${needed.map((c) => `- ${c.text}.`).join("\n")}`;
  const why = `Satu-satunya susunan yang memenuhi: ${order.join(", ")}.`;
  const at = R(0, 4);
  return mc(`${stem}\nSiapa yang berada di ${slot} ${at + 1}?`, order[at], order.filter((_, i) => i !== at), why);
}

// ---------------- berhitung ----------------
function berhitung(): Raw {
  return ONE([
    () => { const a = R(3, 18) * 8, b = R(2, 15) * 5, c = R(2, 12) * 20; return num(`37,5% × ${a} + 40% × ${b} − 0,05 × ${c} = ...`, 0.375 * a + 0.4 * b - 0.05 * c, "37,5% = 3/8; 40% = 2/5; 0,05 = 1/20.", 1); },
    () => { const a = R(11, 60), b = R(2, 9); return num(`(${a + b})² − (${a - b})² = ...`, 4 * a * b, "Identitas (a+b)² − (a−b)² = 4ab.", 4 * b); },
    () => { const a = R(21, 79); return num(`${a} × ${100 - a} + ${a}² = ...`, a * 100, `Keluarkan faktor ${a}: ${a} × (${100 - a} + ${a}).`, 100); },
    () => { const d = P([4, 5, 8, 20, 25]), n = R(1, d - 1), x = d * R(6, 40); return num(`${n}/${d} dari ${x} ditambah ${n}/${d} dari ${x * 2} adalah ...`, (n / d) * x * 3, `${n}/${d} × (${x} + ${x * 2}).`, x / d); },
    () => { const a = R(12, 30), b = R(3, 12), c = R(2, 9); return num(`${a * c} : ${c} × ${b} − ${b}² = ...`, a * b - b * b, "Kerjakan pembagian dan perkalian dari kiri, lalu pengurangan.", b); },
    () => { const x = R(4, 25), m = R(3, 9), k = R(5, 40); return num(`Jika ${m}x + ${k} = ${m * x + k}, nilai x² − x adalah ...`, x * x - x, `x = ${x}.`, x); },
    () => { const p = P([10, 20, 25, 50]), v = R(4, 30) * 40; return num(`Sebuah nilai dinaikkan ${p}% lalu diturunkan ${p}%. Jika nilai awalnya ${v}, nilai akhirnya adalah ...`, (v * (100 + p) * (100 - p)) / 10000, "Persentase kedua dihitung dari nilai yang sudah naik.", v / 40); },
    () => { const a = R(2, 6), n = R(2, 4); return num(`${a}^${n + 2} : ${a}^${n} + √${(a * 7) ** 2} = ...`, a * a + a * 7, "Pangkat sama basis dikurangkan.", a); },
  ]);
}

// ---------------- deret ----------------
function deret(): Raw {
  const a = R(2, 15), d = R(2, 9), k = R(2, 4);
  const build = (length: number, f: (i: number, s: number[]) => number) => {
    const s: number[] = [];
    for (let i = 0; i < length; i++) s.push(f(i, s));
    return s;
  };
  const [seq, rule, step] = ONE<[number[], string, number]>([
    () => [build(6, (i) => a * (k === 4 ? 2 : k) ** i), `Setiap suku dikalikan ${k === 4 ? 2 : k}.`, a],
    () => [build(6, (i) => (a + i) ** 2), "Kuadrat bilangan berurutan.", 3],
    () => [build(6, (i) => (a + i) ** 2 - 1), "Kuadrat bilangan berurutan dikurangi 1.", 3],
    () => [build(6, (i) => (i + 2) ** 3 + d), `Pangkat tiga berurutan ditambah ${d}.`, d],
    () => [build(6, (i) => (a + i) * (a + i + 1)), "Perkalian dua bilangan berurutan.", 2],
    () => [build(7, (i, s) => (i ? s[i - 1] + d * i : a)), `Selisih kelipatan ${d}: ${d}, ${d * 2}, ${d * 3}, ...`, d],
    () => [build(7, (i, s) => (i ? s[i - 1] * 2 + 1 : a)), "Dikali 2 lalu ditambah 1.", 4],
    () => [build(7, (i, s) => (i ? s[i - 1] * 3 - d : a + d)), `Dikali 3 lalu dikurangi ${d}.`, d],
    () => [build(9, (i) => (i % 3 === 0 ? a + (i / 3) * d : i % 3 === 1 ? 50 - Math.floor(i / 3) * k : 5 * (Math.floor(i / 3) + 1))), "Tiga deret berselang-seling.", k],
    () => [build(8, (i) => (i % 2 ? 3 * 2 ** ((i - 1) / 2) : 90 - (i / 2) * d)), "Dua deret berselang-seling: pengurangan tetap dan penggandaan.", 3],
    () => [build(7, (i, s) => (i < 3 ? a + i : s[i - 1] + s[i - 2] + s[i - 3])), "Setiap suku jumlah tiga suku sebelumnya.", a],
    () => { const primes = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37], at = R(0, 5); return [build(7, (i, s) => (i ? s[i - 1] + primes[at + i - 1] : a)), "Selisih berupa bilangan prima berurutan.", 2]; },
    () => [build(7, (i, s) => (i ? (i % 2 ? s[i - 1] + d : s[i - 1] - k) : a + 10)), `Bergantian ditambah ${d} dan dikurangi ${k}.`, d],
    () => [build(6, (i, s) => (i ? s[i - 1] * (i + 1) : a)), "Dikali 2, 3, 4, dan seterusnya.", a * 6],
  ]);
  const answer = seq[seq.length - 1];
  return num(`${seq.slice(0, -1).map(id).join(", ")}, ...`, answer, rule, step);
}

// ---------------- perbandingan kuantitatif ----------------
const COMPARE = ["x > y", "x < y", "x = y", "x = 2y", "Hubungan x dan y tidak dapat ditentukan"];
const relation = (x: number, y: number, e: string, q: string): Raw => ({
  q, o: [...COMPARE],
  c: Math.abs(x - y) < 1e-9 ? 2 : x > y ? 0 : 1,
  e: `${e} x = ${exact(x)}, y = ${exact(y)}.`,
});
// Jika kebetulan x = 2y, dua pilihan sama-sama benar: soal seperti itu dibuang.
const ambiguous = (q: Raw) => /x = ([-\d.,]+), y = ([-\d.,]+)\.$/.exec(q.e)?.slice(1).map((v) => Number(v.replace(/\./g, "").replace(",", "."))).reduce((x, y) => (x === 2 * y && x !== y ? 1 : 0)) === 1;
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);

function banding(): Raw {
  for (;;) {
    const q = compare();
    if (!ambiguous(q)) return q;
  }
}

function compare(): Raw {
  return ONE([
    () => { const b = R(5, 13), d = b + R(1, 4), a = R(1, b - 1), c = R(1, d - 1); return relation(a / b, c / d, "Samakan penyebut atau kalikan silang.", `x = ${a}/${b}\ny = ${c}/${d}`); },
    () => { const p = R(3, 18) * 5, v = R(3, 16) * 20, q = R(3, 18) * 5, w = R(3, 16) * 20; return relation((p * v) / 100, (q * w) / 100, "Hitung kedua persentase.", `x = ${p}% dari ${v}\ny = ${q}% dari ${w}`); },
    () => { const s = R(8, 24), w = R(2, s - 3); return relation(s * s, (s + w) * (s - w), "Persegi dengan keliling sama selalu lebih luas.", `x = luas persegi bersisi ${s} cm\ny = luas persegi panjang ${s + w} cm × ${s - w} cm`); },
    () => { const a = R(2, 9); return relation(2 ** a, a ** 2, "Bandingkan hasil pangkat.", `x = 2^${a}\ny = ${a}²`); },
    () => { const n = R(2, 12); return relation(-n, n, "Akar pangkat tiga mempertahankan tanda; kuadrat tidak.", `x = akar pangkat tiga dari −${n ** 3}\ny = √${n * n}`); },
    () => { const list = SH([4, 5, 6, 7, 8, 9, 10, 11, 12]).slice(0, 5).sort((m, n) => m - n); const mean = list.reduce((s, v) => s + v, 0) / 5; return relation(mean, list[2], "Rata-rata dibandingkan nilai tengah.", `Data: ${SH(list).join(", ")}\nx = rata-rata\ny = median`); },
    () => { const a = R(12, 60), b = R(12, 60); const l = (a * b) / gcd(a, b); return relation(gcd(a, b) * l, a * b, "FPB × KPK sama dengan hasil kali kedua bilangan.", `x = FPB(${a}, ${b}) × KPK(${a}, ${b})\ny = ${a} × ${b}`); },
    () => { const v = R(3, 12) * 10, t = R(2, 5), s = R(3, 12) * 30, u = R(2, 6); return relation(v * t, (s / u) * 3, "Jarak = kecepatan × waktu.", `x = jarak tempuh ${v} km/jam selama ${t} jam\ny = jarak tempuh 3 jam dengan kecepatan yang menempuh ${s} km dalam ${u} jam`); },
    () => { const n = R(5, 30), m = R(2, 6); return relation((n * (n + 1)) / 2, (n * n) / 2 + m, "Jumlah 1 sampai n = n(n+1)/2.", `x = 1 + 2 + ... + ${n}\ny = ${n}²/2 + ${m}`); },
  ]);
}

// ---------------- soal cerita ----------------
function cerita(): Raw {
  return ONE([
    () => { const buy = R(4, 40) * 5000, p = P([10, 20, 25, 40]); return num(`Pedagang membeli barang ${rp(buy)} dan menjualnya dengan untung ${p}%. Harga jualnya adalah ...`, buy * (1 + p / 100), "Harga jual = harga beli × (1 + persentase untung).", buy / 20, rp); },
    () => { const buy = R(4, 30) * 10000, p = P([10, 20, 25]); return num(`Sebuah barang dijual ${rp(buy * (1 + p / 100))} dan memberi untung ${p}%. Harga belinya adalah ...`, buy, "Harga beli = harga jual : (1 + persentase untung).", 5000, rp); },
    () => { const m = R(2, 30) * 1_000_000, r = P([6, 9, 12]), t = P([4, 6, 8, 9]); return num(`Tabungan ${rp(m)} berbunga tunggal ${r}% per tahun. Bunga selama ${t} bulan adalah ...`, (m * r * t) / 1200, "Bunga = modal × suku bunga × bulan/12.", m / 200, rp); },
    () => { const [x, y] = P([[3, 6], [4, 12], [6, 12], [10, 15], [12, 24], [20, 30], [15, 10]] as const); return num(`Keran A mengisi bak dalam ${x} menit dan keran B dalam ${y} menit. Jika dibuka bersama, bak penuh dalam ...`, (x * y) / (x + y), "Jumlahkan bagian bak yang terisi per menit.", 1, (v) => `${id(v)} menit`); },
    () => { const w = R(6, 20), days = R(6, 18), g = w * days, other = Array.from({ length: 40 }, (_, i) => i + 2).filter((v) => v !== w && g % v === 0), nw = other.length ? P(other) : w * 2; return num(`Sebuah pekerjaan selesai dalam ${days} hari oleh ${w} pekerja. Jika dikerjakan ${nw} pekerja dengan kemampuan sama, waktu yang diperlukan adalah ...`, g / nw, "Perbandingan berbalik nilai: pekerja × hari tetap.", 1, (v) => `${id(v)} hari`); },
    () => { const child = R(6, 15), f = P([3, 4, 5]), later = child * (f - 2); return num(`Seorang anak berusia ${child} tahun dan usia ayahnya ${f} kali usia anak itu. Berapa tahun lagi usia ayah menjadi dua kali usia anaknya?`, later, "Selesaikan f·a + n = 2(a + n).", 2, (v) => `${id(v)} tahun`); },
    () => { const n1 = R(2, 5) * 5, n2 = R(2, 5) * 5, m1 = R(65, 80), m2 = m1 + (n1 + n2) / 5; return num(`Rata-rata nilai ${n1} peserta kelas A adalah ${m1} dan ${n2} peserta kelas B adalah ${m2}. Rata-rata gabungannya adalah ...`, (n1 * m1 + n2 * m2) / (n1 + n2), "Rata-rata gabungan = jumlah seluruh nilai : jumlah peserta.", 0.5); },
    () => { const both = R(5, 12), onlyA = R(8, 20), onlyB = R(8, 20), none = R(3, 10); const total = both + onlyA + onlyB + none; return num(`Dari ${total} pegawai, ${onlyA + both} menguasai bahasa Inggris, ${onlyB + both} menguasai bahasa Arab, dan ${both} menguasai keduanya. Yang tidak menguasai keduanya berjumlah ...`, none, "Total − (A + B − keduanya).", 1, (v) => `${id(v)} orang`); },
    () => { const scale = P([25_000, 50_000, 100_000, 250_000]), cm = R(3, 16) * 2; return num(`Pada peta berskala 1 : ${id(scale)}, jarak dua kota ${cm} cm. Jarak sebenarnya adalah ...`, (cm * scale) / 100_000, "Kalikan dengan penyebut skala, lalu ubah cm ke km.", scale / 50_000, (v) => `${id(v)} km`); },
    () => { const red = R(3, 7), blue = R(3, 7), n = red + blue; const f = (a: number, b: number) => `${a / gcd(a, b)}/${b / gcd(a, b)}`; return mc(`Dalam kotak ada ${red} bola merah dan ${blue} bola biru. Dua bola diambil sekaligus secara acak. Peluang keduanya merah adalah ...`, f(red * (red - 1), n * (n - 1)), [f(red * red, n * n), f(red, n), f(red * blue, n * (n - 1)), f(blue * (blue - 1), n * (n - 1)), f(red - 1, n - 1), f(1, n), f(red * (red - 1), n * n), f(red + 1, n + 1), f(1, 2), f(1, 3), f(2, 3)], "Peluang = (r/n) × ((r−1)/(n−1))."); },
    () => { const n = R(5, 9), r = P([2, 3]); const comb = r === 2 ? (n * (n - 1)) / 2 : (n * (n - 1) * (n - 2)) / 6; return num(`Dari ${n} calon akan dipilih ${r} orang menjadi panitia tanpa jabatan khusus. Banyak susunan yang mungkin adalah ...`, comb, "Gunakan kombinasi karena urutan tidak diperhatikan.", r === 2 ? 3 : 5); },
    () => { const c1 = P([10, 20, 30]), c2 = c1 + P([20, 30, 40]), v1 = R(1, 4) * 2, v2 = R(1, 4) * 2; return num(`${v1} liter larutan gula ${c1}% dicampur dengan ${v2} liter larutan gula ${c2}%. Kadar gula campuran adalah ...`, (c1 * v1 + c2 * v2) / (v1 + v2), "Rata-rata berbobot menurut volume.", 2.5, (v) => `${id(v)}%`); },
    () => { const v1 = R(4, 6) * 10, v2 = v1 + P([10, 20]), lead = P([1, 2]); return num(`A berangkat dengan kecepatan ${v1} km/jam. ${lead} jam kemudian B menyusul lewat rute yang sama dengan kecepatan ${v2} km/jam. B menyusul A setelah B berjalan ...`, (v1 * lead) / (v2 - v1), "Jarak awal dibagi selisih kecepatan.", 0.5, (v) => `${id(v)} jam`); },
    () => { const food = R(10, 30), animals = R(2, 8) * 10, add = P([animals / 4, animals / 2, animals]); return num(`Persediaan pakan cukup untuk ${animals} ekor selama ${food} hari. Jika ditambah ${add} ekor, pakan habis dalam ...`, (animals * food) / (animals + add), "Jumlah ekor × hari tetap.", 1, (v) => `${id(v)} hari`); },
    () => { const k = R(3, 20) * 100_000, [a, b, c] = P([[2, 3, 5], [1, 3, 4], [3, 4, 5], [2, 5, 3]] as const); return num(`Keuntungan dibagi kepada A, B, dan C dengan perbandingan ${a} : ${b} : ${c}. Jika bagian B ${rp(b * k)}, total keuntungan adalah ...`, (a + b + c) * k, "Cari nilai satu bagian dari bagian B.", k, rp); },
  ]);
}

// ---------------- figural ----------------
const stroke = (fill = false) => `fill="${fill ? "currentColor" : "none"}" stroke="currentColor" stroke-width="2"`;
const polygon = (sides: number, x: number, y: number, r: number, fill = false, rot = 0) => {
  if (!sides) return `<circle cx="${x}" cy="${y}" r="${r}" ${stroke(fill)}/>`;
  const points = Array.from({ length: sides }, (_, i) => {
    const angle = -Math.PI / 2 + (i * 2 * Math.PI) / sides + (sides === 4 ? Math.PI / 4 : 0) + (rot * Math.PI) / 180;
    return `${+(x + r * Math.cos(angle)).toFixed(2)},${+(y + r * Math.sin(angle)).toFixed(2)}`;
  }).join(" ");
  return `<polygon points="${points}" ${stroke(fill)}/>`;
};
const dot = (x: number, y: number, r = 4) => `<circle cx="${x}" cy="${y}" r="${r}" fill="currentColor"/>`;
const box = (inner: string) => `<svg viewBox="0 0 60 60">${inner}</svg>`;
const inner = (svg: string) => svg.slice(svg.indexOf(">") + 1, -6);
const frame = (x: number, y: number) => `<rect x="${x + 1}" y="${y + 1}" width="58" height="58" fill="none" stroke="currentColor" stroke-width="1"/>`;
const at = (svg: string, x: number, y = 0) => `${frame(x, y)}<g transform="translate(${x} ${y})">${inner(svg)}</g>`;
const unknown = (x: number, y = 0) => `${frame(x, y)}<g transform="translate(${x} ${y})" fill="none" stroke="currentColor" stroke-width="3"><path d="M23 23a7 7 0 1 1 10 6q-3 2 -3 7"/><circle cx="30" cy="44" r="1"/></g>`;
const wide = (body: string, w: number, h = 60) => `<svg viewBox="0 0 ${w} ${h}">${body}</svg>`;
const CORNERS = [[13, 13], [47, 13], [47, 47], [13, 47]] as const;
const corner = (i: number, r = 5) => dot(CORNERS[i % 4][0], CORNERS[i % 4][1], r);

function figure(right: string, pool: () => string, fig: string, q: string, e: string): Raw {
  const set = new Set([right]);
  for (let guard = 0; set.size < 5 && guard < 600; guard++) set.add(pool());
  if (set.size < 5) throw new Error("pengecoh figural kurang");
  const o = SH([...set]);
  return { q, o, c: o.indexOf(right), e, fig };
}
const row = (cells: string[]) => wide(cells.map((c, i) => at(c, i * 68)).join("") + unknown(cells.length * 68), cells.length * 68 + 60);

function serial(): Raw {
  return ONE([
    () => { // titik berpindah sudut, sisi bertambah
      const start = R(0, 3), dir = P([1, 3]), first = P([3, 4]), fill = Boolean(R(0, 1));
      const cell = (s: number, c: number) => box(polygon(s, 30, 30, 13, fill) + corner(c));
      const f = (i: number) => cell(first + i, start + i * dir);
      return figure(f(3), () => cell(P([first + 1, first + 2, first + 3, first + 4]), R(0, 3)), row([f(0), f(1), f(2)]), "Gambar mana yang melanjutkan pola?", `Jumlah sisi bertambah satu dan titik berpindah ${dir === 1 ? "searah" : "berlawanan"} jarum jam.`);
    },
    () => { // isi bergantian, jumlah bertambah
      const s = P([0, 3, 4, 5]), phase = R(0, 1), sizes = P([[1, 2, 3, 4], [4, 3, 2, 1]] as const);
      const spots = [[18, 18], [42, 18], [18, 42], [42, 42]];
      const cell = (n: number, fill: boolean, k = s) => box(spots.slice(0, n).map(([x, y]) => polygon(k, x, y, 9, fill)).join(""));
      const f = (i: number) => cell(sizes[i], (i + phase) % 2 === 0);
      return figure(f(3), () => cell(R(1, 4), Boolean(R(0, 1)), P([s, s, 6])), row([f(0), f(1), f(2)]), "Gambar mana yang melanjutkan pola?", `Jumlah bangun ${sizes[0] < sizes[1] ? "bertambah" : "berkurang"} satu dan isinya berselang-seling.`);
    },
    () => { // garis jarum berputar
      const step = P([45, 90, 135]), start = R(0, 7) * 45, other = P([90, 180]);
      const hand = (a: number, b: number) => box(`<g transform="rotate(${a} 30 30)"><line x1="30" y1="30" x2="30" y2="8" stroke="currentColor" stroke-width="4"/></g><g transform="rotate(${b} 30 30)"><line x1="30" y1="30" x2="30" y2="16" stroke="currentColor" stroke-width="2"/>${dot(30, 16, 4.5)}</g>${dot(30, 30, 3)}`);
      const f = (i: number) => hand((start + i * step) % 360, (start + other + i * 45) % 360);
      return figure(f(3), () => hand(R(0, 7) * 45, R(0, 7) * 45), row([f(0), f(1), f(2)]), "Gambar mana yang melanjutkan pola?", `Garis panjang berputar ${step}° dan garis pendek 45° setiap langkah.`);
    },
  ]);
}

function analogi(): Raw {
  const colon = (x: number) => `${dot(x, 23, 2.5)}${dot(x, 37, 2.5)}`;
  const equals = (x: number) => `<path d="M${x - 6} 25h12M${x - 6} 35h12" stroke="currentColor" stroke-width="3" fill="none"/>`;
  const layout = (a: string, b: string, c: string) => wide(at(a, 0) + colon(70) + at(b, 80) + equals(150) + at(c, 160) + colon(230) + unknown(240), 300);
  const [s1, s2] = SH([0, 3, 4, 5, 6]);
  return ONE([
    () => { // jumlah sisi +1 dan isi dibalik
      const cell = (s: number, fill: boolean) => box(polygon(s, 30, 30, 20, fill));
      const [m, n] = SH([3, 4, 5]), fill = Boolean(R(0, 1));
      return figure(cell(n + 1, !fill), () => cell(P([n - 1, n, n + 1, n + 2, 0].filter((v) => v === 0 || v > 2)), Boolean(R(0, 1))), layout(cell(m, fill), cell(m + 1, !fill), cell(n, fill)), "Lengkapi hubungan gambar berikut.", "Jumlah sisi bertambah satu dan warna isi berbalik.");
    },
    () => { // titik pindah ke sudut berikutnya
      const turn = P([1, 2, 3]), p = R(0, 3), q = (p + R(1, 3)) % 4;
      const cell = (s: number, c: number, fill = false) => box(polygon(s, 30, 30, 13, fill) + corner(c));
      return figure(cell(s2, q + turn), () => cell(P([s2, s2, s1]), R(0, 3), Boolean(R(0, 1))), layout(cell(s1, p), cell(s1, p + turn), cell(s2, q)), "Lengkapi hubungan gambar berikut.", `Titik berpindah ${turn} sudut searah jarum jam, bangun tengah tetap.`);
    },
    () => { // satu menjadi tiga
      const cell = (s: number, n: number, fill = false) => box(Array.from({ length: n }, (_, i) => polygon(s, 30 - (n - 1) * 9 + i * 18, 30, 8, fill)).join(""));
      const fill = Boolean(R(0, 1)), k = P([2, 3]);
      return figure(cell(s2, k, fill), () => cell(P([s1, s2]), R(1, 3), Boolean(R(0, 1))), layout(cell(s1, 1, fill), cell(s1, k, fill), cell(s2, 1, fill)), "Lengkapi hubungan gambar berikut.", `Bangun digandakan menjadi ${k}.`);
    },
  ]);
}

function matriks(): Raw {
  const grid = (cell: (r: number, c: number) => string) => wide([0, 1, 2].map((r) => [0, 1, 2].map((c) => (r === 2 && c === 2 ? unknown(c * 64, r * 64) : at(cell(r, c), c * 64, r * 64))).join("")).join(""), 188, 188);
  const q = "Gambar mana yang melengkapi matriks?";
  return ONE([
    () => { // baris = bentuk, kolom = isi/ukuran
      const shapes = SH([0, 3, 4, 5, 6]).slice(0, 3), sizes = SH([8, 14, 21]);
      const cell = (s: number, r: number, fill: boolean) => box(polygon(s, 30, 30, r, fill));
      const fill = Boolean(R(0, 1));
      return figure(cell(shapes[2], sizes[2], fill), () => cell(P(shapes), P(sizes), Boolean(R(0, 1))), grid((r, c) => cell(shapes[r], sizes[c], fill)), q, "Bentuk ditentukan baris dan ukuran ditentukan kolom.");
    },
    () => { // kolom ketiga = jumlah titik kolom 1 + 2
      const rows = [0, 1, 2].map(() => [R(1, 3), R(1, 3)]);
      const spots = [[18, 15], [42, 15], [18, 30], [42, 30], [18, 45], [42, 45]];
      const cell = (n: number) => box(spots.slice(0, n).map(([x, y]) => dot(x, y, 5)).join(""));
      const [a, b] = rows[2];
      return figure(cell(a + b), () => cell(R(1, 6)), grid((r, c) => cell(c === 2 ? rows[r][0] + rows[r][1] : rows[r][c])), q, "Jumlah titik kolom ketiga sama dengan kolom pertama ditambah kolom kedua.");
    },
    () => { // titik sudut berputar sepanjang baris, bentuk per baris
      const shapes = SH([0, 3, 4, 5]).slice(0, 3), starts = [R(0, 3), R(0, 3), R(0, 3)], dir = P([1, 3]);
      const cell = (s: number, c: number) => box(polygon(s, 30, 30, 13) + corner(c));
      return figure(cell(shapes[2], starts[2] + 2 * dir), () => cell(P(shapes), R(0, 3)), grid((r, c) => cell(shapes[r], starts[r] + c * dir)), q, `Dalam setiap baris titik berpindah satu sudut ${dir === 1 ? "searah" : "berlawanan"} jarum jam.`);
    },
  ]);
}

// Urutan sama dengan kuota TIU.
export const VARIANTS: (() => Raw)[] = [
  () => (R(0, 2) ? silogisme() : jikaMaka()),
  induktif, analitis, berhitung, deret, banding, cerita, serial, analogi, matriks,
];
