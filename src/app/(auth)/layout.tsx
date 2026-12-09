import type { Metadata } from "next";
import { Brand } from "@/features/shell/brand";

export const metadata: Metadata = { robots: { index: false, follow: false } };
export const dynamic = "force-dynamic"; // nonce CSP butuh render per permintaan

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex min-h-dvh flex-col">
      <header className="hero-gradient rounded-b-[32px] px-6 pb-20 pt-5 text-white">
        <div className="mx-auto max-w-md"><Brand /></div>
      </header>
      <div className="card mx-auto -mt-12 w-[calc(100%-2.25rem)] max-w-md p-6">{children}</div>
    </main>
  );
}
