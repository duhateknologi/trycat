import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";

const inter = localFont({ src: "./fonts/inter-latin-variable.woff2", variable: "--font-inter", weight: "100 900" });
export const siteUrl = "https://try-cat.web.id";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "Try CAT — Try out SKD CPNS", template: "%s — Try CAT" },
  description: "Try out SKD CPNS 2026 gratis: 110 soal TWK, TIU, TKP dalam 100 menit, skor per subtes, ambang batas, dan latihan bagian terlemah.",
  openGraph: { siteName: "Try CAT", locale: "id_ID", type: "website", url: siteUrl },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={inter.variable}>
      <body className="font-sans">{children}</body>
    </html>
  );
}
