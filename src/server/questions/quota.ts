export const QUOTA = {
  TWK: { Nasionalisme: 6, Integritas: 6, "Bela Negara": 6, "Empat Konsensus Kebangsaan": 6, "Bahasa Indonesia": 6 },
  TIU: {
    Silogisme: 4, "Penalaran induktif": 3, Analitis: 4, Berhitung: 3, "Deret angka": 4, "Perbandingan kuantitatif": 3,
    "Soal cerita": 5, "Figural serial": 3, "Figural analogi": 3, "Penalaran matriks": 3,
  },
  TKP: {
    "Pelayanan Publik": 8, "Jejaring Kerja": 7, "Sosial Budaya": 8, "Teknologi Informasi dan Komunikasi": 7,
    Profesionalisme: 8, "Anti Radikalisme": 7,
  },
} as const;

export type SubtestName = keyof typeof QUOTA;
