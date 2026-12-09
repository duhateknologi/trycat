import Link from "next/link";

export function Brand({ dark = false }: { dark?: boolean }) {
  return (
    <Link href="/" className={`inline-flex items-start gap-1.5 text-lg font-bold tracking-tight ${dark ? "text-navy" : "text-white"}`}>
      Try CAT<span aria-hidden className="mt-1.5 size-[7px] rounded-full bg-gold" />
    </Link>
  );
}
