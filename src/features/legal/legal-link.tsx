"use client";
import { X } from "lucide-react";
import { useId, useRef } from "react";
import { legalDocs, type LegalDoc } from "./content";

/** Tautan ke dokumen yang dibuka sebagai popup. Tanpa JavaScript tetap menuju halamannya. */
export function LegalLink({ doc, className, children }: { doc: LegalDoc; className?: string; children: React.ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const { title, body } = legalDocs[doc];
  const close = () => dialog.current?.close();

  return (
    <>
      <a href={`/${doc}`} className={className} aria-haspopup="dialog" onClick={(e) => { e.preventDefault(); dialog.current?.showModal(); }}>
        {children}
      </a>
      <dialog ref={dialog} aria-labelledby={titleId} className="legal-dialog" onClick={(e) => { if (e.target === dialog.current) close(); }}>
        <div className="flex max-h-[80dvh] flex-col text-left text-ink">
          <div className="flex items-center justify-between gap-4 border-b border-line px-6 py-3">
            <h2 id={titleId} className="text-lg font-bold text-navy">{title}</h2>
            <button type="button" onClick={close} aria-label="Tutup" className="grid size-11 place-items-center rounded-full bg-navy-100 text-navy"><X aria-hidden className="size-5" /></button>
          </div>
          <div className="flex flex-col gap-4 overflow-y-auto px-6 py-5 text-[15px] leading-relaxed">{body}</div>
          <div className="border-t border-line px-6 py-4"><button type="button" onClick={close} className="btn btn-primary w-full">Mengerti</button></div>
        </div>
      </dialog>
    </>
  );
}
