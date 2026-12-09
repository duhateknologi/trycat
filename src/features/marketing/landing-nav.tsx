"use client";
import { LogIn, Menu, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Brand } from "@/features/shell/brand";
import { SessionCta } from "@/features/shell/session-cta";

const items = [
  ["materi", "Materi SKD"],
  ["cara-kerja", "Cara kerja"],
  ["contoh", "Contoh soal"],
  ["harga", "Harga"],
  ["tanya-jawab", "Tanya jawab"],
] as const;

/** Menu beranda: menempel di atas, semua tautan menggulir ke bagian di halaman yang sama. */
export function LandingNav() {
  const [solid, setSolid] = useState(false);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState("");

  useEffect(() => {
    const onScroll = () => setSolid(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const seen = new Set<string>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) seen.add(e.target.id);
          else seen.delete(e.target.id);
        }
        setActive(items.map(([id]) => id).find((id) => seen.has(id)) ?? "");
      },
      { rootMargin: "-30% 0px -60% 0px" },
    );
    for (const [id] of items) { const el = document.getElementById(id); if (el) io.observe(el); }
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const bar = solid || open;
  return (
    <div className="sticky top-0 z-50 -mb-16 h-16">
      <nav
        aria-label="Menu utama"
        className={`transition-colors duration-200 ${bar ? "bg-navy-700/95 shadow-md backdrop-blur" : "bg-transparent"}`}
      >
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-6 px-6 text-white">
          <Brand />
          <div className="flex items-center gap-7 font-medium">
            <ul className="hidden items-center gap-7 md:flex">
              {items.map(([id, label]) => (
                <li key={id}>
                  <a
                    href={`#${id}`}
                    aria-current={active === id ? "true" : undefined}
                    className={`border-b-2 py-1 transition-colors ${active === id ? "border-gold" : "border-transparent hover:border-white/50"}`}
                  >
                    {label}
                  </a>
                </li>
              ))}
            </ul>
            <SessionCta className="flex min-h-11 items-center rounded-full bg-white/15 px-5">
              <Link href="/masuk" className="flex min-h-11 items-center rounded-full bg-white/15 px-5"><LogIn aria-hidden className="mr-2 size-4" />Masuk</Link>
            </SessionCta>
            <button
              type="button"
              className="grid size-11 place-items-center rounded-full bg-white/15 md:hidden"
              aria-label={open ? "Tutup menu" : "Buka menu"}
              aria-expanded={open}
              aria-controls="menu-seluler"
              onClick={() => setOpen((v) => !v)}
            >
              {open ? <X aria-hidden className="size-5" /> : <Menu aria-hidden className="size-5" />}
            </button>
          </div>
        </div>
        {open && (
          <ul id="menu-seluler" className="mx-auto flex max-w-5xl flex-col gap-1 px-6 pb-4 text-white md:hidden">
            {items.map(([id, label]) => (
              <li key={id}>
                <a
                  href={`#${id}`}
                  onClick={() => setOpen(false)}
                  aria-current={active === id ? "true" : undefined}
                  className={`flex min-h-12 items-center rounded-xl px-3 font-medium ${active === id ? "bg-white/15" : "hover:bg-white/10"}`}
                >
                  {label}
                </a>
              </li>
            ))}
          </ul>
        )}
      </nav>
    </div>
  );
}
