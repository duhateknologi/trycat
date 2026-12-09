import { ArrowRight } from "lucide-react";
import Link from "next/link";

export function Card({ className = "", children }: { className?: string; children: React.ReactNode }) {
  return <section className={`card flex flex-col gap-3 p-5 ${className}`}>{children}</section>;
}

/** Kartu berjudul, dengan tautan opsional di kanan judul. */
export function SectionCard({ title, href, linkLabel = "Semua", className, children }: {
  title: string; href?: string; linkLabel?: string; className?: string; children: React.ReactNode;
}) {
  return (
    <Card className={className}>
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-bold">{title}</h2>
        {href && <Link className="link flex items-center gap-1 text-sm" href={href}>{linkLabel} <ArrowRight size={14} aria-hidden /></Link>}
      </div>
      {children}
    </Card>
  );
}

export function Stat({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="card p-4">
      <p className="text-xs text-muted">{label}</p>
      <p className="text-2xl font-bold tabular-nums text-navy">{value}</p>
    </div>
  );
}
