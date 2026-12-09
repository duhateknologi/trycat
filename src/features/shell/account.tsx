"use client";
import { createAuthClient } from "better-auth/react";
import { Check, LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { LegalLink } from "@/features/legal/legal-link";
import { Spinner } from "@/features/ui/spinner";

const client = createAuthClient();

export function SignOutButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button type="button" className="btn btn-line" disabled={busy} aria-busy={busy} onClick={async () => {
      setBusy(true);
      const { error } = await client.signOut();
      if (error) setBusy(false); else router.replace("/masuk");
    }}>
      {busy ? <Spinner /> : <LogOut aria-hidden className="size-4" />}{busy ? "Keluar…" : "Keluar"}
    </button>
  );
}

export function TermsConsent() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <section className="card flex flex-col gap-3 border border-gold p-5">
      <div>Sebelum memulai ujian, setujui <LegalLink doc="syarat" className="link">syarat layanan</LegalLink> dan <LegalLink doc="privasi" className="link">kebijakan privasi</LegalLink>.</div>
      <button type="button" className="btn btn-primary" disabled={busy} onClick={async () => {
        setBusy(true);
        const res = await fetch("/api/v1/me/terms", { method: "POST" });
        if (res.ok) router.refresh(); else setBusy(false);
      }}>{busy ? <Spinner /> : <Check aria-hidden className="size-4" />}{busy ? "Menyimpan…" : "Saya setuju"}</button>
    </section>
  );
}
