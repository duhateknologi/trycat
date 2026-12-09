"use client";
import { Check, Copy } from "lucide-react";
import { useState } from "react";

export function CopyButton({ value, label = "Salin", className = "btn btn-soft" }: { value: string; label?: string; className?: string }) {
  const [status, setStatus] = useState<"" | "copied" | "failed">("");
  const Icon = status === "copied" ? Check : Copy;
  return (
    <button type="button" className={className} onClick={async () => {
      try {
        await navigator.clipboard.writeText(value);
        setStatus("copied");
      } catch {
        setStatus("failed");
      }
    }}>
      <Icon aria-hidden className="size-4" />
      <span role="status">{status === "copied" ? "Tersalin" : status === "failed" ? "Gagal, salin manual" : label}</span>
    </button>
  );
}
