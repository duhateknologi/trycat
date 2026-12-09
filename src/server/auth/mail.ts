import nodemailer from "nodemailer";
import { resetPasswordEmail, verificationEmail } from "./email-template";

export function createMailer() {
  const port = Number(process.env.SMTP_PORT ?? 587);
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: port === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD },
  });
}

async function send(to: string, url: string, mail: { subject: string; html: string; text: string }) {
  // Test tidak pernah mengirim email sungguhan.
  if (!process.env.SMTP_HOST || process.env.NODE_ENV === "test") {
    if (process.env.NODE_ENV === "production") throw new Error("SMTP belum dikonfigurasi");
    console.info(`[dev] ${mail.subject} untuk ${to}: ${url}`);
    return;
  }
  await createMailer().sendMail({ from: process.env.MAIL_FROM, to, ...mail });
}

export const sendResetPassword = (to: string, name: string, url: string) => send(to, url, resetPasswordEmail(name, url));
export const sendVerification = (to: string, name: string, url: string) => send(to, url, verificationEmail(name, url));
