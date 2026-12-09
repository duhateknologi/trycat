"use client";
import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";

/** Kolom kata sandi dengan tombol tampilkan/sembunyikan. */
export function PasswordInput({ className = "input", ...props }: React.ComponentProps<"input">) {
  const [show, setShow] = useState(false);
  const Icon = show ? EyeOff : Eye;
  return (
    <span className="relative flex">
      <input {...props} type={show ? "text" : "password"} autoCapitalize="none" spellCheck={false} className={`${className} w-full pr-12`} />
      <button
        type="button"
        className="absolute inset-y-0 right-0 grid w-12 cursor-pointer place-items-center rounded-r-xl text-muted hover:text-ink"
        aria-label={show ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
        aria-pressed={show}
        onClick={() => setShow(!show)}
      >
        <Icon aria-hidden className="size-5" />
      </button>
    </span>
  );
}
