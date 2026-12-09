"use client";
import Script from "next/script";
import { useEffect, useRef, useState } from "react";

type Api = { render: (el: HTMLElement, o: object) => string; remove: (id: string) => void };
declare global { interface Window { turnstile?: Api } }

const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

/** Token sekali pakai: ubah `key` komponen untuk meminta token baru. */
export function Turnstile({ onToken, nonce }: { onToken: (t: string) => void; nonce?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!siteKey || !ready || !box.current || !window.turnstile) return;
    const id = window.turnstile.render(box.current, { sitekey: siteKey, callback: onToken });
    return () => window.turnstile?.remove(id);
  }, [ready, onToken]);

  if (!siteKey) return null;
  return (
    <>
      <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit" nonce={nonce} onReady={() => setReady(true)} />
      <div ref={box} />
    </>
  );
}
