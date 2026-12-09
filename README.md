# Try CAT

Try out SKD CPNS. Next.js, Prisma, PostgreSQL, Better Auth. Spec ada di `specs/`.

## Menjalankan di lokal (Node 22+, PostgreSQL 16)

```bash
npm install
cp .env.example .env      # isi DATABASE_URL dan BETTER_AUTH_SECRET
npm run db:migrate
npm run dev               # http://localhost:3000
```

- Admin: daftar dulu, lalu `npm run make-admin -- email@anda.com`
- Uji Premium: `npm run grant-premium -- email@anda.com`
- Cron server (tiap menit): `npm run expire-exams`
- Pembayaran: isi `MIDTRANS_SERVER_KEY`; cron tiap 5 menit `npm run check-orders`; Notification URL `https://try-cat.web.id/api/webhooks/midtrans`
- Periksa: `npm run lint && npm run typecheck && npm test && npm run build`
- `npm test` memakai database pada `DATABASE_URL` dan menghapus data uji berakhiran `@test.local`.

## Sebelum produksi

- Isi SMTP, Turnstile, dan Google OAuth (redirect: `https://try-cat.web.id/api/auth/callback/google`).
- Nginx hanya menerima koneksi dari Cloudflare (rate limit mempercayai `cf-connecting-ip`).
- Tinjau teks `/syarat` dan `/privasi` yang masih draf.
- Perbarui Next.js setelah rilis keamanan 15 Desember 2026.
