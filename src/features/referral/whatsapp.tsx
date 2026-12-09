import { MessageCircle } from "lucide-react";

export function WhatsAppButton({ text, className = "btn btn-primary" }: { text: string; className?: string }) {
  return <a className={className} href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener noreferrer"><MessageCircle aria-hidden className="size-4" />WhatsApp</a>;
}
