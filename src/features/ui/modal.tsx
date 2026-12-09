"use client";

import { X } from "lucide-react";
import { useEffect, useRef } from "react";

/** Popup di tengah layar. Memakai <dialog>: Esc menutup dan fokus terkunci di dalamnya. */
export function Modal({ open, title, onClose, children }: { open: boolean; title: string; onClose: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (open) ref.current?.showModal();
    else ref.current?.close();
  }, [open]);
  return (
    <dialog ref={ref} className="legal-dialog !w-[min(42rem,calc(100%-2rem))]" aria-label={title} onClose={onClose} onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="flex max-h-[85dvh] flex-col">
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
          <h2 className="text-lg font-bold">{title}</h2>
          <button type="button" aria-label="Tutup" className="cursor-pointer rounded-full p-2 hover:bg-page" onClick={onClose}><X size={20} aria-hidden /></button>
        </div>
        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-5">{children}</div>
      </div>
    </dialog>
  );
}
