const NAVY = "#22587a";
const GOLD = "#c4a56a";
const INK = "#0f1f2b";
const MUTED = "#5b6b78";
const FONT = "font-family:Inter,'Segoe UI',Helvetica,Arial,sans-serif";

const escape = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export type EmailContent = {
  subject: string;
  preview: string;
  heading: string;
  name: string;
  message: string;
  action: string;
  url: string;
  note: string;
};

/** Tata letak tabel dan gaya inline agar tampil konsisten di klien email. */
export function renderEmail(c: EmailContent) {
  const name = escape(c.name);
  const url = escape(c.url);
  const html = `<!doctype html>
<html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escape(c.subject)}</title></head>
<body style="margin:0;padding:0;background:#f2f6f7;${FONT};color:${INK}">
<div style="display:none;max-height:0;overflow:hidden">${escape(c.preview)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f2f6f7"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px">
<tr><td style="background:${NAVY};border-radius:20px 20px 0 0;padding:24px 32px;${FONT};font-size:20px;font-weight:700;color:#ffffff">Try CAT <span style="color:${GOLD}">&#9679;</span></td></tr>
<tr><td style="background:#ffffff;padding:32px;border-radius:0 0 20px 20px;${FONT}">
<h1 style="margin:0 0 16px;font-size:22px;line-height:30px;color:${NAVY}">${escape(c.heading)}</h1>
<p style="margin:0 0 8px;font-size:15px;line-height:24px">Halo ${name},</p>
<p style="margin:0 0 24px;font-size:15px;line-height:24px">${escape(c.message)}</p>
<table role="presentation" cellpadding="0" cellspacing="0"><tr><td style="background:${NAVY};border-radius:999px">
<a href="${url}" style="display:inline-block;padding:14px 32px;${FONT};font-size:15px;font-weight:600;color:#ffffff;text-decoration:none">${escape(c.action)}</a>
</td></tr></table>
<p style="margin:24px 0 0;font-size:13px;line-height:20px;color:${MUTED}">${escape(c.note)}</p>
<div style="margin:24px 0 0;padding-top:16px;border-top:1px solid #e6ecef;font-size:12px;line-height:18px;color:${MUTED}">Tombol tidak berfungsi? Salin tautan ini ke peramban:<br><a href="${url}" style="color:#2b7462;word-break:break-all">${url}</a></div>
</td></tr>
<tr><td align="center" style="padding:20px 16px;${FONT};font-size:12px;line-height:18px;color:${MUTED}">Try CAT &middot; try-cat.web.id<br>Latihan SKD CPNS. Bukan layanan resmi BKN.</td></tr>
</table></td></tr></table></body></html>`;
  const text = `Halo ${c.name},\n\n${c.message}\n\n${c.action}: ${c.url}\n\n${c.note}\n\nTry CAT - try-cat.web.id`;
  return { subject: c.subject, html, text };
}

export const verificationEmail = (name: string, url: string) =>
  renderEmail({
    subject: "Verifikasi email Anda - Try CAT",
    preview: "Satu langkah lagi untuk mulai latihan.",
    heading: "Verifikasi email Anda",
    name,
    message: "Terima kasih sudah mendaftar. Tekan tombol di bawah untuk mengaktifkan akun dan mulai latihan.",
    action: "Verifikasi email",
    url,
    note: "Tautan berlaku 24 jam. Jika Anda tidak merasa mendaftar, abaikan email ini dan jangan tekan tombolnya.",
  });

export const resetPasswordEmail = (name: string, url: string) =>
  renderEmail({
    subject: "Atur ulang kata sandi - Try CAT",
    preview: "Tautan untuk membuat kata sandi baru.",
    heading: "Atur ulang kata sandi",
    name,
    message: "Kami menerima permintaan untuk mengganti kata sandi akun Anda.",
    action: "Buat kata sandi baru",
    url,
    note: "Tautan berlaku 60 menit dan hanya bisa dipakai sekali. Abaikan email ini jika Anda tidak memintanya.",
  });
