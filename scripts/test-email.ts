import "dotenv/config";
import { verificationEmail } from "../src/server/auth/email-template";
import { createMailer } from "../src/server/auth/mail";

async function main() {
  const to = process.argv[2];
  if (!to) throw new Error("Pakai: npm run test-email -- <alamat-tujuan>");
  if (!process.env.SMTP_HOST) throw new Error("SMTP_HOST kosong di .env");
  const mailer = createMailer();
  console.log(`Menghubungi ${process.env.SMTP_HOST}:${process.env.SMTP_PORT} ...`);
  await mailer.verify();
  console.log("Login SMTP berhasil.");
  const mail = verificationEmail("Peserta (contoh)", `${process.env.BETTER_AUTH_URL}/masuk`);
  const info = await mailer.sendMail({ from: process.env.MAIL_FROM, to, ...mail, subject: `[TES] ${mail.subject}` });
  console.log("Diterima server:", info.accepted, "| ditolak:", info.rejected, "|", info.response);
}

main().catch((e) => {
  console.error("GAGAL:", e.code ?? "", e.message);
  process.exitCode = 1;
});
