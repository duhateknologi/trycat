import Link from "next/link";
import { Fragment } from "react";

/** Teks sederhana: **tebal** dan [label](/jalur-dalam-situs). Bukan Markdown penuh, sengaja. */
export function Inline({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\))/g);
  return (
    <>
      {parts.map((part, i) => {
        const bold = /^\*\*([^*]+)\*\*$/.exec(part);
        if (bold) return <strong key={i}>{bold[1]}</strong>;
        const link = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(part);
        if (link) {
          const [, label, href] = link;
          return href.startsWith("/")
            ? <Link key={i} href={href} className="link">{label}</Link>
            : <a key={i} href={href} className="link" rel="noopener noreferrer" target="_blank">{label}</a>;
        }
        return <Fragment key={i}>{part}</Fragment>;
      })}
    </>
  );
}
