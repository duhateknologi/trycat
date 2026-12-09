import { Gift } from "lucide-react";
import { WhatsAppButton } from "@/features/referral/whatsapp";
import { Badge } from "@/features/ui/feedback";
import { CopyButton } from "@/features/ui/copy-button";

export type GiftItem = { code: string; status: "tersedia" | "diklaim" | "dibatalkan" };

const labels = { tersedia: ["Tersedia", "teal"], diklaim: ["Sudah diklaim", "gold"], dibatalkan: ["Dibatalkan", "gold"] } as const;

export function GiftList({ gifts, baseUrl }: { gifts: GiftItem[]; baseUrl: string }) {
  if (!gifts.length) return <p className="flex items-center gap-2 text-sm text-muted"><Gift aria-hidden className="size-4 shrink-0" />Belum ada kode hadiah.</p>;
  return (
    <ul className="flex flex-col divide-y divide-line">
      {gifts.map(({ code, status }) => {
        const url = `${baseUrl}/hadiah/${code}`;
        const [label, tone] = labels[status];
        return (
          <li key={code} className="flex flex-col gap-3 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between">
            <p className="flex items-center gap-3">
              <b className={`font-mono tracking-wider ${status === "tersedia" ? "" : "text-muted line-through"}`}>{code}</b>
              <Badge tone={tone}>{label}</Badge>
            </p>
            {status === "tersedia" && (
              <span className="flex flex-col gap-2 sm:flex-row">
                <WhatsAppButton text={`Ini hadiah Premium Try CAT untukmu. Klaim di sini: ${url}`} />
                <CopyButton value={url} label="Salin tautan" />
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
}
