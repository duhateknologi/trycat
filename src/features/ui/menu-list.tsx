import { ChevronRight, type LucideIcon } from "lucide-react";

/** Kartu menu berjudul: tiap baris punya ikon dalam kotak dan panah di kanan. */
export function MenuGroup({ title, className = "", children }: { title: string; className?: string; children: React.ReactNode }) {
  return (
    <section className={`flex flex-col gap-2 ${className}`}>
      <h2 className="px-1 text-xs font-bold uppercase tracking-wider text-muted">{title}</h2>
      <div className="card flex flex-col divide-y divide-line overflow-hidden">{children}</div>
    </section>
  );
}

export const menuRow = "group flex min-h-16 items-center gap-3.5 px-4 py-3 text-sm font-semibold transition-colors hover:bg-page focus-visible:-outline-offset-4";

export function MenuRowContent({ Icon, label, hint }: { Icon: LucideIcon; label: string; hint?: string }) {
  return (
    <>
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-navy-100 text-navy"><Icon aria-hidden className="size-5" /></span>
      <span className="min-w-0 flex-1">
        {label}
        {hint && <span className="block text-xs font-normal text-muted">{hint}</span>}
      </span>
      <ChevronRight aria-hidden className="size-4 shrink-0 text-muted transition-transform group-hover:translate-x-0.5" />
    </>
  );
}
